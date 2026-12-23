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

const ACCOUNT_SELECT = `
  SELECT sa.*,
         w.name AS walletName,
         w.balance AS walletBalance,
         w.status AS walletStatus,
         w.type AS walletType,
         w.color AS walletColor
  FROM savings_accounts sa
  LEFT JOIN wallets w ON w.id = sa.walletId
`;

const TRANSFER_SELECT = `
  SELECT st.*,
         w.name AS walletName,
         sa.name AS savingsName,
         sa.isDeleted AS savingsIsDeleted
  FROM savings_transfers st
  JOIN wallets w ON w.id = st.walletId
  JOIN savings_accounts sa ON sa.id = st.savingsId
`;

export function listAccounts(userId) {
  return getDb()
    .prepare(
      `${ACCOUNT_SELECT}
       WHERE sa.userId = ? AND sa.isDeleted = 0
       ORDER BY sa.id DESC`
    )
    .all(userId);
}

export function findAccountForUser(id, userId) {
  return getDb()
    .prepare(
      `${ACCOUNT_SELECT}
       WHERE sa.id = ? AND sa.userId = ? AND sa.isDeleted = 0`
    )
    .get(id, userId);
}

export function findAccountByIdempotencyKey(userId, idempotencyKey) {
  if (!idempotencyKey) return null;
  return getDb()
    .prepare(
      `${ACCOUNT_SELECT}
       WHERE sa.userId = ? AND sa.idempotencyKey = ? AND sa.isDeleted = 0`
    )
    .get(userId, idempotencyKey);
}

export function findAccountByNormalizedName(userId, normalizedName, excludeId = null) {
  if (!normalizedName) return null;
  const db = getDb();
  if (excludeId != null) {
    return db
      .prepare(
        `${ACCOUNT_SELECT}
         WHERE sa.userId = ? AND sa.normalizedName = ? AND sa.isDeleted = 0 AND sa.id != ?
         LIMIT 1`
      )
      .get(userId, normalizedName, Number(excludeId));
  }
  return db
    .prepare(
      `${ACCOUNT_SELECT}
       WHERE sa.userId = ? AND sa.normalizedName = ? AND sa.isDeleted = 0
       LIMIT 1`
    )
    .get(userId, normalizedName);
}

export function createAccount({
  userId,
  walletId,
  name,
  balance = 0,
  idempotencyKey = null,
}) {
  const db = getDb();
  const safeBalance = toIntVnd(balance);
  if (safeBalance < 0) {
    const err = new Error('Số dư ban đầu của quỹ tiết kiệm không được âm');
    err.status = 400;
    throw err;
  }
  const cleanName = cleanEntityName(name);
  const normName = normalizeNameKey(cleanName);
  const now = new Date().toISOString();
  const r = db
    .prepare(
      `INSERT INTO savings_accounts (userId, walletId, name, normalizedName, balance, idempotencyKey, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(userId, walletId, cleanName, normName, safeBalance, idempotencyKey || null, now, now);
  return findAccountForUser(r.lastInsertRowid, userId);
}

export function updateAccount(id, userId, { name }) {
  const db = getDb();
  if (name === undefined) return findAccountForUser(id, userId);
  const cleanName = cleanEntityName(name);
  const normName = normalizeNameKey(cleanName);
  const now = new Date().toISOString();
  db.prepare(
    `UPDATE savings_accounts
     SET name = ?, normalizedName = ?, updatedAt = ?
     WHERE id = ? AND userId = ? AND isDeleted = 0`
  ).run(cleanName, normName, now, id, userId);
  return findAccountForUser(id, userId);
}

export function softDeleteAccount(id, userId) {
  const now = new Date().toISOString();
  const r = getDb()
    .prepare(
      `UPDATE savings_accounts
       SET isDeleted = 1, updatedAt = ?
       WHERE id = ? AND userId = ? AND isDeleted = 0`
    )
    .run(now, id, userId);
  return r.changes > 0;
}

export function adjustSavingsBalance(id, delta, userId) {
  const db = getDb();
  const safeDelta = toIntVnd(delta);
  const now = new Date().toISOString();

  if (safeDelta < 0) {
    const r = db
      .prepare(
        `UPDATE savings_accounts
         SET balance = balance + ?, updatedAt = ?
         WHERE id = ? AND userId = ? AND isDeleted = 0 AND (balance + ?) >= 0`
      )
      .run(safeDelta, now, id, userId, safeDelta);

    if (r.changes === 0) {
      const existing = findAccountForUser(id, userId);
      if (!existing) {
        const err = new Error('Không tìm thấy quỹ tiết kiệm');
        err.status = 404;
        throw err;
      }
      const err = new Error(
        `Quỹ "${existing.name}" chỉ còn ${Number(existing.balance).toLocaleString('vi-VN')}đ, không đủ để rút ${Math.abs(safeDelta).toLocaleString('vi-VN')}đ.`
      );
      err.status = 400;
      throw err;
    }
    return findAccountForUser(id, userId);
  }

  const r = db
    .prepare(
      `UPDATE savings_accounts
       SET balance = balance + ?, updatedAt = ?
       WHERE id = ? AND userId = ? AND isDeleted = 0`
    )
    .run(safeDelta, now, id, userId);

  if (r.changes === 0) {
    const err = new Error('Không tìm thấy quỹ tiết kiệm');
    err.status = 404;
    throw err;
  }
  return findAccountForUser(id, userId);
}

export function insertTransfer({
  userId,
  walletId,
  savingsId,
  direction,
  amount,
  note,
  date,
  idempotencyKey = null,
}) {
  const db = getDb();
  const safeAmount = toIntVnd(amount);
  const d = date ? new Date(date).toISOString() : new Date().toISOString();
  const r = db
    .prepare(
      `INSERT INTO savings_transfers (userId, walletId, savingsId, direction, amount, note, date, idempotencyKey)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      userId,
      walletId,
      savingsId,
      direction,
      safeAmount,
      note ?? null,
      d,
      idempotencyKey || null
    );
  return findTransferByIdForUser(r.lastInsertRowid, userId);
}

export function findTransferByIdForUser(id, userId) {
  return getDb()
    .prepare(`${TRANSFER_SELECT} WHERE st.id = ? AND st.userId = ?`)
    .get(id, userId);
}

export function findTransferByIdempotencyKey(userId, idempotencyKey) {
  if (!idempotencyKey) return null;
  return getDb()
    .prepare(`${TRANSFER_SELECT} WHERE st.userId = ? AND st.idempotencyKey = ?`)
    .get(userId, idempotencyKey);
}

export function listTransfers(
  userId,
  { savingsId, walletId, direction, dateFrom, dateTo, page = 1, limit = 20 } = {}
) {
  const db = getDb();
  const offset = (page - 1) * limit;
  const where = ['st.userId = ?'];
  const params = [userId];

  if (savingsId) {
    where.push('st.savingsId = ?');
    params.push(Number(savingsId));
  }
  if (walletId) {
    where.push('st.walletId = ?');
    params.push(Number(walletId));
  }
  if (direction) {
    where.push('st.direction = ?');
    params.push(direction);
  }
  if (dateFrom) {
    where.push('date(st.date) >= date(?)');
    params.push(dateFrom);
  }
  if (dateTo) {
    where.push('date(st.date) <= date(?)');
    params.push(dateTo);
  }

  const whereSql = where.join(' AND ');
  const rows = db
    .prepare(
      `${TRANSFER_SELECT}
       WHERE ${whereSql}
       ORDER BY st.date DESC, st.id DESC
       LIMIT ? OFFSET ?`
    )
    .all(...params, limit, offset);

  const total = db
    .prepare(`SELECT COUNT(*) AS c FROM savings_transfers st WHERE ${whereSql}`)
    .get(...params).c;

  return { rows, total, page, limit };
}

export function findLastTransferForSavings(savingsId, userId) {
  return getDb()
    .prepare(
      `SELECT * FROM savings_transfers WHERE savingsId = ? AND userId = ? ORDER BY date DESC, id DESC LIMIT 1`
    )
    .get(savingsId, userId);
}

export function sumSavingsBalanceByUser(userId) {
  const row = getDb()
    .prepare(
      `SELECT COALESCE(SUM(balance), 0) AS total FROM savings_accounts WHERE userId = ? AND isDeleted = 0`
    )
    .get(userId);
  return Math.round(Number(row.total || 0));
}

export function countActiveByWallet(walletId, userId) {
  return getDb()
    .prepare(
      `SELECT COUNT(*) AS c FROM savings_accounts WHERE walletId = ? AND userId = ? AND isDeleted = 0`
    )
    .get(walletId, userId).c;
}

export function sumActiveBalanceByWallet(walletId, userId) {
  const row = getDb()
    .prepare(
      `SELECT COALESCE(SUM(balance), 0) AS total FROM savings_accounts WHERE walletId = ? AND userId = ? AND isDeleted = 0`
    )
    .get(walletId, userId);
  return Math.round(Number(row.total || 0));
}

export function sumTransfersByDirectionInRange(userId, { dateFrom, dateTo } = {}) {
  const db = getDb();
  let sql = `
    SELECT st.direction, COALESCE(SUM(st.amount), 0) AS total
    FROM savings_transfers st
    WHERE st.userId = ?
  `;
  const params = [userId];
  if (dateFrom) {
    sql += ' AND date(st.date) >= date(?)';
    params.push(dateFrom);
  }
  if (dateTo) {
    sql += ' AND date(st.date) <= date(?)';
    params.push(dateTo);
  }
  sql += ' GROUP BY st.direction';
  return db.prepare(sql).all(...params);
}

export function listTransfersInRange(
  userId,
  { dateFrom, dateTo } = {},
  { page = 1, limit = 20 } = {}
) {
  return listTransfers(userId, { dateFrom, dateTo, page, limit });
}
