import { getDb } from '../database/db.js';
import { cleanEntityName, normalizeNameKey } from '../utils/nameNormalizer.js';

function toIntVnd(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) {
    const err = new Error('Số tiền không hợp lệ');
    err.status = 400;
    throw err;
  }
  return Math.round(num);
}

export function findByIdForUser(walletId, userId) {
  const db = getDb();
  return db
    .prepare(
      'SELECT * FROM wallets WHERE id = ? AND userId = ? AND isDeleted = 0'
    )
    .get(walletId, userId);
}

export function findById(walletId) {
  return getDb()
    .prepare('SELECT * FROM wallets WHERE id = ? AND isDeleted = 0')
    .get(walletId);
}

export function findByIdIncludeDeleted(walletId, userId) {
  return getDb()
    .prepare('SELECT * FROM wallets WHERE id = ? AND userId = ?')
    .get(walletId, userId);
}

export function findActiveByIdForUser(walletId, userId) {
  const db = getDb();
  return db
    .prepare(
      `SELECT * FROM wallets
       WHERE id = ? AND userId = ? AND isDeleted = 0 AND COALESCE(status, 'active') = 'active'`
    )
    .get(walletId, userId);
}

export function assertWalletActive(wallet, actionLabel = 'thực hiện giao dịch mới') {
  if (!wallet) {
    const err = new Error('Không tìm thấy ví');
    err.status = 404;
    throw err;
  }
  if (wallet.status === 'inactive') {
    const err = new Error(
      `Ví "${wallet.name}" đã ngừng sử dụng, không thể ${actionLabel}. Vui lòng khôi phục ví hoặc chọn ví khác.`
    );
    err.status = 400;
    throw err;
  }
  return wallet;
}

export function listByUser(userId, status = 'active') {
  const db = getDb();
  if (status === 'all') {
    return db
      .prepare(
        'SELECT * FROM wallets WHERE userId = ? AND isDeleted = 0 ORDER BY id DESC'
      )
      .all(userId);
  }
  if (status === 'inactive') {
    return db
      .prepare(
        `SELECT * FROM wallets
         WHERE userId = ? AND isDeleted = 0 AND status = 'inactive'
         ORDER BY id DESC`
      )
      .all(userId);
  }
  return db
    .prepare(
      `SELECT * FROM wallets
       WHERE userId = ? AND isDeleted = 0 AND COALESCE(status, 'active') = 'active'
       ORDER BY id DESC`
    )
    .all(userId);
}

export function findByNormalizedName(userId, normalizedName, excludeId = null) {
  if (!normalizedName) return null;
  const db = getDb();
  if (excludeId != null) {
    return db
      .prepare(
        'SELECT * FROM wallets WHERE userId = ? AND normalizedName = ? AND isDeleted = 0 AND id != ? LIMIT 1'
      )
      .get(userId, normalizedName, Number(excludeId));
  }
  return db
    .prepare(
      'SELECT * FROM wallets WHERE userId = ? AND normalizedName = ? AND isDeleted = 0 LIMIT 1'
    )
    .get(userId, normalizedName);
}

export function create({
  userId,
  name,
  type = 'cash',
  initialBalance = 0,
  description = '',
  color = 'indigo',
  icon = 'wallet',
}) {
  const db = getDb();
  const safeInitial = toIntVnd(initialBalance);
  if (safeInitial < 0) {
    const err = new Error('Số dư ban đầu không được âm');
    err.status = 400;
    throw err;
  }
  const cleanName = cleanEntityName(name);
  const normName = normalizeNameKey(cleanName);
  const now = new Date().toISOString();
  const r = db
    .prepare(
      `INSERT INTO wallets (userId, name, normalizedName, type, balance, initialBalance, description, color, icon, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      userId,
      cleanName,
      normName,
      type,
      safeInitial,
      safeInitial,
      description || null,
      color,
      icon,
      now,
      now
    );
  return db.prepare('SELECT * FROM wallets WHERE id = ?').get(r.lastInsertRowid);
}

export function update(
  walletId,
  userId,
  { name, type, balance, initialBalance, description, color, icon }
) {
  const db = getDb();
  const fields = [];
  const vals = [];
  if (name !== undefined) {
    const cleanName = cleanEntityName(name);
    fields.push('name = ?');
    vals.push(cleanName);
    fields.push('normalizedName = ?');
    vals.push(normalizeNameKey(cleanName));
  }
  if (type !== undefined) {
    fields.push('type = ?');
    vals.push(type);
  }
  if (balance !== undefined) {
    const safeBalance = toIntVnd(balance);
    if (safeBalance < 0) {
      const err = new Error('Số dư ví không được âm');
      err.status = 400;
      throw err;
    }
    fields.push('balance = ?');
    vals.push(safeBalance);
  }
  if (initialBalance !== undefined) {
    const safeInitial = toIntVnd(initialBalance);
    if (safeInitial < 0) {
      const err = new Error('Số dư ban đầu không được âm');
      err.status = 400;
      throw err;
    }
    fields.push('initialBalance = ?');
    vals.push(safeInitial);
  }
  if (description !== undefined) {
    fields.push('description = ?');
    vals.push(description || null);
  }
  if (color !== undefined) {
    fields.push('color = ?');
    vals.push(color);
  }
  if (icon !== undefined) {
    fields.push('icon = ?');
    vals.push(icon);
  }
  if (!fields.length) return findByIdForUser(walletId, userId);
  fields.push('updatedAt = ?');
  vals.push(new Date().toISOString());
  vals.push(walletId, userId);
  db.prepare(
    `UPDATE wallets SET ${fields.join(', ')} WHERE id = ? AND userId = ? AND isDeleted = 0`
  ).run(...vals);
  return findByIdForUser(walletId, userId);
}

export function softDelete(walletId, userId) {
  const db = getDb();
  db.prepare(
    'UPDATE wallets SET isDeleted = 1, updatedAt = ? WHERE id = ? AND userId = ?'
  ).run(new Date().toISOString(), walletId, userId);
}

export function setStatus(walletId, userId, status) {
  const db = getDb();
  db.prepare(
    'UPDATE wallets SET status = ?, updatedAt = ? WHERE id = ? AND userId = ? AND isDeleted = 0'
  ).run(status, new Date().toISOString(), walletId, userId);
  return findByIdForUser(walletId, userId);
}

export function adjustBalance(walletId, delta, userId = null) {
  const db = getDb();
  const safeDelta = toIntVnd(delta);

  if (safeDelta < 0) {
    const sql =
      userId != null
        ? `UPDATE wallets
           SET balance = balance + ?, updatedAt = ?
           WHERE id = ? AND userId = ? AND isDeleted = 0 AND (balance + ?) >= 0`
        : `UPDATE wallets
           SET balance = balance + ?, updatedAt = ?
           WHERE id = ? AND isDeleted = 0 AND (balance + ?) >= 0`;
    const params =
      userId != null
        ? [safeDelta, new Date().toISOString(), walletId, userId, safeDelta]
        : [safeDelta, new Date().toISOString(), walletId, safeDelta];
    const r = db.prepare(sql).run(...params);
    if (r.changes === 0) {
      const existing =
        userId != null ? findByIdForUser(walletId, userId) : findById(walletId);
      if (!existing) {
        const err = new Error('Không tìm thấy ví');
        err.status = 404;
        throw err;
      }
      const err = new Error(
        `Ví "${existing.name}" chỉ có ${Number(existing.balance).toLocaleString('vi-VN')}đ, không đủ để trừ ${Math.abs(safeDelta).toLocaleString('vi-VN')}đ.`
      );
      err.status = 400;
      throw err;
    }
    return userId != null ? findByIdForUser(walletId, userId) : findById(walletId);
  }

  const sql =
    userId != null
      ? `UPDATE wallets SET balance = balance + ?, updatedAt = ? WHERE id = ? AND userId = ? AND isDeleted = 0`
      : `UPDATE wallets SET balance = balance + ?, updatedAt = ? WHERE id = ? AND isDeleted = 0`;
  const params =
    userId != null
      ? [safeDelta, new Date().toISOString(), walletId, userId]
      : [safeDelta, new Date().toISOString(), walletId];
  const r = db.prepare(sql).run(...params);
  if (r.changes === 0) {
    const err = new Error('Không tìm thấy ví');
    err.status = 404;
    throw err;
  }
  return userId != null ? findByIdForUser(walletId, userId) : findById(walletId);
}

export function sumBalanceByUser(userId) {
  const row = getDb()
    .prepare(
      'SELECT COALESCE(SUM(balance), 0) AS total FROM wallets WHERE userId = ? AND isDeleted = 0'
    )
    .get(userId);
  return Math.round(Number(row.total || 0));
}

export function countWallets() {
  return getDb().prepare('SELECT COUNT(*) AS c FROM wallets WHERE isDeleted = 0').get().c;
}

export function getLinkedCounts(walletId, userId) {
  const db = getDb();
  const transactions = db
    .prepare('SELECT COUNT(*) AS c FROM transactions WHERE walletId = ? AND userId = ?')
    .get(walletId, userId).c;
  const budgets = db
    .prepare('SELECT COUNT(*) AS c FROM budgets WHERE walletId = ? AND userId = ?')
    .get(walletId, userId).c;
  const savingsAccounts = db
    .prepare(
      'SELECT COUNT(*) AS c FROM savings_accounts WHERE walletId = ? AND userId = ? AND isDeleted = 0'
    )
    .get(walletId, userId).c;
  const savingsTransfers = db
    .prepare('SELECT COUNT(*) AS c FROM savings_transfers WHERE walletId = ? AND userId = ?')
    .get(walletId, userId).c;
  const goals = db
    .prepare(
      'SELECT COUNT(*) AS c FROM saving_goals WHERE walletId = ? AND userId = ? AND COALESCE(isDeleted, 0) = 0'
    )
    .get(walletId, userId).c;
  const savingTransactions = db
    .prepare('SELECT COUNT(*) AS c FROM saving_transactions WHERE walletId = ? AND userId = ?')
    .get(walletId, userId).c;
  const transfersOut = db
    .prepare(
      'SELECT COUNT(*) AS c FROM wallet_transfers WHERE fromWalletId = ? AND userId = ?'
    )
    .get(walletId, userId).c;
  const transfersIn = db
    .prepare(
      'SELECT COUNT(*) AS c FROM wallet_transfers WHERE toWalletId = ? AND userId = ?'
    )
    .get(walletId, userId).c;
  return {
    transactions,
    budgets,
    savingsAccounts,
    savingsTransfers,
    goals,
    savingTransactions,
    transfersOut,
    transfersIn,
    total:
      transactions +
      budgets +
      savingsAccounts +
      savingsTransfers +
      goals +
      savingTransactions +
      transfersOut +
      transfersIn,
  };
}

export function getWalletStats(walletId, userId) {
  const db = getDb();
  const txRow = db
    .prepare(
      `SELECT
         COALESCE(SUM(CASE WHEN t.type = 'income' THEN t.amount ELSE 0 END), 0) AS totalIncome,
         COALESCE(SUM(CASE WHEN t.type = 'expense' THEN t.amount ELSE 0 END), 0) AS totalExpense
       FROM transactions t
       WHERE t.walletId = ? AND t.userId = ?`
    )
    .get(walletId, userId);

  const transferOut = db
    .prepare(
      `SELECT COALESCE(SUM(amount), 0) AS total
       FROM wallet_transfers
       WHERE fromWalletId = ? AND userId = ? AND isReverted = 0`
    )
    .get(walletId, userId).total;

  const transferIn = db
    .prepare(
      `SELECT COALESCE(SUM(amount), 0) AS total
       FROM wallet_transfers
       WHERE toWalletId = ? AND userId = ? AND isReverted = 0`
    )
    .get(walletId, userId).total;

  const recentTransactions = db
    .prepare(
      `SELECT t.*, c.name AS categoryName
       FROM transactions t
       JOIN categories c ON c.id = t.categoryId
       WHERE t.walletId = ? AND t.userId = ?
       ORDER BY t.date DESC, t.id DESC
       LIMIT 10`
    )
    .all(walletId, userId);

  const recentTransfers = db
    .prepare(
      `SELECT wt.*,
              fw.name AS fromWalletName,
              tw.name AS toWalletName
       FROM wallet_transfers wt
       LEFT JOIN wallets fw ON fw.id = wt.fromWalletId
       LEFT JOIN wallets tw ON tw.id = wt.toWalletId
       WHERE wt.userId = ? AND (wt.fromWalletId = ? OR wt.toWalletId = ?)
       ORDER BY wt.date DESC, wt.id DESC
       LIMIT 10`
    )
    .all(userId, walletId, walletId);

  const savingsRow = db
    .prepare(
      `SELECT
         COALESCE(SUM(CASE WHEN direction = 'deposit' THEN amount ELSE 0 END), 0) AS depositTotal,
         COALESCE(SUM(CASE WHEN direction = 'withdraw' THEN amount ELSE 0 END), 0) AS withdrawTotal
       FROM savings_transfers
       WHERE walletId = ? AND userId = ?`
    )
    .get(walletId, userId);

  const goalRow = db
    .prepare(
      `SELECT
         COALESCE(SUM(CASE WHEN type = 'deposit' THEN amount ELSE 0 END), 0) AS depositTotal,
         COALESCE(SUM(CASE WHEN type = 'withdraw' THEN amount ELSE 0 END), 0) AS withdrawTotal
       FROM saving_transactions
       WHERE walletId = ? AND userId = ?`
    )
    .get(walletId, userId);

  return {
    totalIncome: Math.round(Number(txRow.totalIncome || 0)),
    totalExpense: Math.round(Number(txRow.totalExpense || 0)),
    totalTransferIn: Math.round(Number(transferIn || 0)),
    totalTransferOut: Math.round(Number(transferOut || 0)),
    totalSavingsDeposit: Math.round(Number(savingsRow?.depositTotal || 0)),
    totalSavingsWithdraw: Math.round(Number(savingsRow?.withdrawTotal || 0)),
    totalGoalDeposit: Math.round(Number(goalRow?.depositTotal || 0)),
    totalGoalWithdraw: Math.round(Number(goalRow?.withdrawTotal || 0)),
    recentTransactions,
    recentTransfers,
  };
}

// --- Wallet-to-wallet transfers ---

export function insertTransfer({
  userId,
  fromWalletId,
  toWalletId,
  amount,
  note,
  date,
  idempotencyKey,
}) {
  const db = getDb();
  const safeAmount = toIntVnd(amount);
  const d = date ? new Date(date).toISOString() : new Date().toISOString();
  const now = new Date().toISOString();
  const r = db
    .prepare(
      `INSERT INTO wallet_transfers
         (userId, fromWalletId, toWalletId, amount, note, date, idempotencyKey, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      userId,
      fromWalletId,
      toWalletId,
      safeAmount,
      note || null,
      d,
      idempotencyKey || null,
      now,
      now
    );
  return findTransferByIdForUser(r.lastInsertRowid, userId);
}

export function findTransferByIdForUser(id, userId) {
  return getDb()
    .prepare(
      `SELECT wt.*,
              fw.name AS fromWalletName,
              tw.name AS toWalletName
       FROM wallet_transfers wt
       LEFT JOIN wallets fw ON fw.id = wt.fromWalletId
       LEFT JOIN wallets tw ON tw.id = wt.toWalletId
       WHERE wt.id = ? AND wt.userId = ?`
    )
    .get(id, userId);
}

export function findTransferByIdempotencyKey(userId, idempotencyKey) {
  if (!idempotencyKey) return null;
  return getDb()
    .prepare(
      `SELECT wt.*,
              fw.name AS fromWalletName,
              tw.name AS toWalletName
       FROM wallet_transfers wt
       LEFT JOIN wallets fw ON fw.id = wt.fromWalletId
       LEFT JOIN wallets tw ON tw.id = wt.toWalletId
       WHERE wt.userId = ? AND wt.idempotencyKey = ?`
    )
    .get(userId, idempotencyKey);
}

export function listTransfersForUser(
  userId,
  { walletId, dateFrom, dateTo, includeReverted = true } = {},
  { page = 1, limit = 20 } = {}
) {
  const db = getDb();
  const offset = (page - 1) * limit;
  const where = ['wt.userId = ?'];
  const params = [userId];

  if (walletId) {
    where.push('(wt.fromWalletId = ? OR wt.toWalletId = ?)');
    params.push(walletId, walletId);
  }
  if (dateFrom) {
    where.push('date(wt.date) >= date(?)');
    params.push(dateFrom);
  }
  if (dateTo) {
    where.push('date(wt.date) <= date(?)');
    params.push(dateTo);
  }
  if (!includeReverted) {
    where.push('wt.isReverted = 0');
  }

  const whereSql = where.join(' AND ');
  const rows = db
    .prepare(
      `SELECT wt.*,
              fw.name AS fromWalletName,
              tw.name AS toWalletName
       FROM wallet_transfers wt
       LEFT JOIN wallets fw ON fw.id = wt.fromWalletId
       LEFT JOIN wallets tw ON tw.id = wt.toWalletId
       WHERE ${whereSql}
       ORDER BY wt.date DESC, wt.id DESC
       LIMIT ? OFFSET ?`
    )
    .all(...params, limit, offset);

  const total = db
    .prepare(`SELECT COUNT(*) AS c FROM wallet_transfers wt WHERE ${whereSql}`)
    .get(...params).c;

  return { rows, total, page, limit };
}

export function updateTransfer(
  id,
  userId,
  { fromWalletId, toWalletId, amount, note, date }
) {
  const db = getDb();
  const safeAmount = toIntVnd(amount);
  const d = date ? new Date(date).toISOString() : new Date().toISOString();
  db.prepare(
    `UPDATE wallet_transfers
     SET fromWalletId = ?, toWalletId = ?, amount = ?, note = ?, date = ?, updatedAt = ?
     WHERE id = ? AND userId = ?`
  ).run(
    fromWalletId,
    toWalletId,
    safeAmount,
    note || null,
    d,
    new Date().toISOString(),
    id,
    userId
  );
  return findTransferByIdForUser(id, userId);
}

export function markTransferReverted(id, userId) {
  const db = getDb();
  const now = new Date().toISOString();
  db.prepare(
    `UPDATE wallet_transfers
     SET isReverted = 1, revertedAt = ?, updatedAt = ?
     WHERE id = ? AND userId = ? AND isReverted = 0`
  ).run(now, now, id, userId);
  return findTransferByIdForUser(id, userId);
}

export function deleteTransfer(id, userId) {
  const db = getDb();
  const r = db
    .prepare('DELETE FROM wallet_transfers WHERE id = ? AND userId = ?')
    .run(id, userId);
  return r.changes > 0;
}
