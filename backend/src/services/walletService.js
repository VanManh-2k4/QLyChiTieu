import { getDb } from '../database/db.js';
import * as walletRepository from '../repositories/walletRepository.js';
import { toSqlDate } from '../utils/date.js';
import { logActivity } from './historyService.js';
import {
  DUPLICATE_NAME_MESSAGE,
  cleanEntityName,
  normalizeNameKey,
} from '../utils/nameNormalizer.js';

function assertNotFutureDate(txDate) {
  if (!(txDate instanceof Date) || Number.isNaN(txDate.getTime())) {
    const err = new Error('Ngày giao dịch không hợp lệ');
    err.status = 400;
    throw err;
  }
  if (txDate.getTime() > Date.now() + 60000) {
    const err = new Error('Không thể chọn ngày trong tương lai');
    err.status = 400;
    throw err;
  }
}

function assertIntegerNonNegative(value, label = 'Số dư') {
  const num = Number(value);
  if (!Number.isInteger(num) || num < 0) {
    const err = new Error(`${label} phải là số nguyên không âm (VNĐ)`);
    err.status = 400;
    throw err;
  }
  return num;
}

function assertIntegerPositive(value, label = 'Số tiền') {
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) {
    const err = new Error(`${label} phải là số nguyên lớn hơn 0 (VNĐ)`);
    err.status = 400;
    throw err;
  }
  return num;
}

export function list(userId, status = 'active') {
  const allowed = new Set(['active', 'inactive', 'all']);
  const normalized = allowed.has(status) ? status : 'active';
  return walletRepository.listByUser(userId, normalized);
}

export function detail(userId, walletId) {
  const wallet = walletRepository.findByIdForUser(walletId, userId);
  if (!wallet) {
    const err = new Error('Không tìm thấy ví');
    err.status = 404;
    throw err;
  }
  const linked = walletRepository.getLinkedCounts(walletId, userId);
  const stats = walletRepository.getWalletStats(walletId, userId);
  return {
    ...wallet,
    linked,
    stats,
  };
}

export function create(userId, data) {
  const initialBalance =
    data.initialBalance !== undefined
      ? assertIntegerNonNegative(data.initialBalance, 'Số dư ban đầu')
      : 0;
  const name = cleanEntityName(data.name);
  if (!name) {
    const err = new Error('Tên ví không được để trống');
    err.status = 400;
    err.field = 'name';
    throw err;
  }
  const normName = normalizeNameKey(name);

  const db = getDb();
  const run = db.transaction(() => {
    const dup = walletRepository.findByNormalizedName(userId, normName);
    if (dup) {
      const err = new Error(DUPLICATE_NAME_MESSAGE);
      err.status = 409;
      err.code = 'DUPLICATE_NAME';
      err.field = 'name';
      throw err;
    }

    return walletRepository.create({
      userId,
      name,
      type: data.type || 'cash',
      initialBalance,
      description: data.description ? String(data.description).trim() : '',
      color: data.color || 'indigo',
      icon: data.icon || 'wallet',
    });
  });

  const created = run.immediate();
  logActivity({
    userId,
    actionType: 'create',
    entityType: 'wallet',
    entityId: created.id,
    title: `Tạo ví ${created.name}`,
    details:
      initialBalance > 0
        ? `Số dư ban đầu: ${initialBalance.toLocaleString('vi-VN')}đ (không tính là thu nhập)`
        : 'Số dư ban đầu: 0đ',
    amount: initialBalance > 0 ? initialBalance : null,
  });
  return created;
}

export function update(userId, walletId, data) {
  if (data.initialBalance !== undefined) {
    const err = new Error('Không được phép chỉnh sửa số dư ban đầu của ví sau khi đã tạo');
    err.status = 400;
    throw err;
  }

  const db = getDb();
  const run = db.transaction(() => {
    const existing = walletRepository.findByIdForUser(walletId, userId);
    if (!existing) {
      const err = new Error('Không tìm thấy ví');
      err.status = 404;
      throw err;
    }

    const patch = {};
    if (data.name !== undefined) {
      const trimmed = cleanEntityName(data.name);
      if (!trimmed) {
        const err = new Error('Tên ví không được để trống');
        err.status = 400;
        err.field = 'name';
        throw err;
      }
      const dup = walletRepository.findByNormalizedName(
        userId,
        normalizeNameKey(trimmed),
        walletId
      );
      if (dup) {
        const err = new Error(DUPLICATE_NAME_MESSAGE);
        err.status = 409;
        err.code = 'DUPLICATE_NAME';
        err.field = 'name';
        throw err;
      }
      patch.name = trimmed;
    }
    if (data.type !== undefined) patch.type = data.type;
    if (data.description !== undefined) {
      patch.description = data.description ? String(data.description).trim() : '';
    }
    if (data.color !== undefined) patch.color = data.color;
    if (data.icon !== undefined) patch.icon = data.icon;

    const updated = walletRepository.update(walletId, userId, patch);
    return { existing, updated };
  });

  const { updated } = run.immediate();
  logActivity({
    userId,
    actionType: 'update',
    entityType: 'wallet',
    entityId: updated.id,
    title: `Sửa ví ${updated.name}`,
    details: null,
  });
  return updated;
}

export function remove(userId, walletId) {
  const db = getDb();
  const run = db.transaction(() => {
    const w = walletRepository.findByIdForUser(walletId, userId);
    if (!w) {
      const err = new Error('Không tìm thấy ví');
      err.status = 404;
      throw err;
    }

    const bal = Math.round(Number(w.balance || 0));
    if (bal > 0) {
      const err = new Error(
        `Ví "${w.name}" vẫn còn số dư ${bal.toLocaleString('vi-VN')}đ. Vui lòng chuyển hết số dư trước khi xóa ví.`
      );
      err.status = 400;
      throw err;
    }

    if (w.status === 'inactive') {
      const activeFunds = db
        .prepare(
          `SELECT COUNT(*) AS count, COALESCE(SUM(balance), 0) AS totalBalance
           FROM savings_accounts
           WHERE walletId = ? AND userId = ? AND isDeleted = 0`
        )
        .get(walletId, userId);
      if (Number(activeFunds?.count || 0) > 0) {
        const totalBal = Math.round(Number(activeFunds.totalBalance || 0));
        const err = new Error(
          totalBal > 0
            ? `Ví "${w.name}" đang liên kết với ${activeFunds.count} quỹ tiết kiệm còn số dư ${totalBal.toLocaleString('vi-VN')}đ. Vui lòng rút tiền và xóa quỹ tiết kiệm trước khi xóa ví.`
            : `Ví "${w.name}" đang liên kết với ${activeFunds.count} quỹ tiết kiệm. Vui lòng xóa các quỹ tiết kiệm liên kết trước khi xóa hoàn toàn ví.`
        );
        err.status = 409;
        throw err;
      }

      const activeGoals = db
        .prepare(
          `SELECT COUNT(*) AS count, COALESCE(SUM(currentAmount), 0) AS totalAmount
           FROM saving_goals
           WHERE walletId = ? AND userId = ? AND COALESCE(isDeleted, 0) = 0`
        )
        .get(walletId, userId);
      if (Number(activeGoals?.count || 0) > 0) {
        const totalAmt = Math.round(Number(activeGoals.totalAmount || 0));
        const err = new Error(
          totalAmt > 0
            ? `Ví "${w.name}" đang liên kết với ${activeGoals.count} mục tiêu tiết kiệm còn ${totalAmt.toLocaleString('vi-VN')}đ. Vui lòng đổi ví liên kết hoặc rút tiền và xóa mục tiêu trước khi xóa ví.`
            : `Ví "${w.name}" đang liên kết với ${activeGoals.count} mục tiêu tiết kiệm. Vui lòng đổi ví liên kết hoặc xóa các mục tiêu này trước khi xóa hoàn toàn ví.`
        );
        err.status = 409;
        throw err;
      }

      walletRepository.softDelete(walletId, userId);
      return w;
    }

    const linked = walletRepository.getLinkedCounts(walletId, userId);
    if (linked.total > 0) {
      const parts = [];
      if (linked.transactions > 0) parts.push(`${linked.transactions} giao dịch`);
      if (linked.budgets > 0) parts.push(`${linked.budgets} ngân sách`);
      if (linked.savingsAccounts > 0)
        parts.push(`${linked.savingsAccounts} quỹ tiết kiệm`);
      if (linked.savingsTransfers > 0)
        parts.push(`${linked.savingsTransfers} giao dịch quỹ tiết kiệm`);
      if (linked.goals > 0) parts.push(`${linked.goals} mục tiêu tiết kiệm`);
      if (linked.savingTransactions > 0)
        parts.push(`${linked.savingTransactions} giao dịch mục tiêu`);
      const transferCount = linked.transfersOut + linked.transfersIn;
      if (transferCount > 0) parts.push(`${transferCount} lượt chuyển tiền giữa ví`);

      const err = new Error(
        `Không thể xóa ví "${w.name}" vì đang có dữ liệu liên kết (${parts.join(', ')}). Vui lòng tạm ngừng sử dụng ví trước khi xóa hoàn toàn.`
      );
      err.status = 409;
      err.linked = linked;
      throw err;
    }

    walletRepository.softDelete(walletId, userId);
    return w;
  });

  const w = run.immediate();
  logActivity({
    userId,
    actionType: 'delete',
    entityType: 'wallet',
    entityId: walletId,
    title: `Xóa hoàn toàn ví ${w.name}`,
    details:
      w.status === 'inactive'
        ? 'Xóa hoàn toàn ví đã tạm ngừng (lịch sử giao dịch cũ vẫn được bảo toàn)'
        : null,
  });
}

export function deactivate(userId, walletId) {
  const db = getDb();
  const run = db.transaction(() => {
    const w = walletRepository.findByIdForUser(walletId, userId);
    if (!w) {
      const err = new Error('Không tìm thấy ví');
      err.status = 404;
      throw err;
    }
    if (w.status === 'inactive') {
      const err = new Error(`Ví "${w.name}" đã ở trạng thái ngừng sử dụng`);
      err.status = 400;
      throw err;
    }
    const bal = Math.round(Number(w.balance || 0));
    if (bal > 0) {
      const err = new Error(
        `Ví "${w.name}" vẫn còn số dư ${bal.toLocaleString('vi-VN')}đ. Vui lòng chuyển hết sang ví khác trước khi ngừng sử dụng.`
      );
      err.status = 400;
      throw err;
    }
    const linkedSavingsBalance = Math.round(
      Number(
        db
          .prepare(
            `SELECT COALESCE(SUM(balance), 0) AS total
             FROM savings_accounts
             WHERE walletId = ? AND userId = ? AND isDeleted = 0 AND balance > 0`
          )
          .get(walletId, userId)?.total || 0
      )
    );
    if (linkedSavingsBalance > 0) {
      const err = new Error(
        `Ví "${w.name}" đang liên kết với quỹ tiết kiệm còn số dư ${linkedSavingsBalance.toLocaleString('vi-VN')}đ. Vui lòng rút hết tiền từ quỹ liên kết trước khi ngừng sử dụng ví.`
      );
      err.status = 400;
      throw err;
    }
    const linkedGoalsBalance = Math.round(
      Number(
        db
          .prepare(
            `SELECT COALESCE(SUM(currentAmount), 0) AS total
             FROM saving_goals
             WHERE walletId = ? AND userId = ? AND COALESCE(isDeleted, 0) = 0 AND currentAmount > 0`
          )
          .get(walletId, userId)?.total || 0
      )
    );
    if (linkedGoalsBalance > 0) {
      const err = new Error(
        `Ví "${w.name}" đang liên kết với mục tiêu tiết kiệm còn số dư ${linkedGoalsBalance.toLocaleString('vi-VN')}đ. Vui lòng rút hết tiền từ mục tiêu liên kết trước khi ngừng sử dụng ví.`
      );
      err.status = 400;
      throw err;
    }
    return walletRepository.setStatus(walletId, userId, 'inactive');
  });

  const updated = run();
  logActivity({
    userId,
    actionType: 'deactivate',
    entityType: 'wallet',
    entityId: walletId,
    title: `Ngừng sử dụng ví ${updated.name}`,
    details: 'Chuyển trạng thái sang inactive, bảo toàn toàn bộ lịch sử và dữ liệu liên kết.',
  });
  return updated;
}

export function restore(userId, walletId) {
  const db = getDb();
  const run = db.transaction(() => {
    const w = walletRepository.findByIdForUser(walletId, userId);
    if (!w) {
      const err = new Error('Không tìm thấy ví');
      err.status = 404;
      throw err;
    }
    if ((w.status || 'active') === 'active') {
      const err = new Error(`Ví "${w.name}" đang hoạt động`);
      err.status = 400;
      throw err;
    }
    return walletRepository.setStatus(walletId, userId, 'active');
  });

  const updated = run();
  logActivity({
    userId,
    actionType: 'restore',
    entityType: 'wallet',
    entityId: walletId,
    title: `Khôi phục ví ${updated.name}`,
    details: 'Chuyển trạng thái ví về Đang hoạt động.',
  });
  return updated;
}

// --- Wallet-to-wallet transfers ---

export function listTransfers(userId, query = {}) {
  const {
    walletId,
    dateFrom,
    dateTo,
    includeReverted = true,
    page = 1,
    limit = 20,
  } = query;
  return walletRepository.listTransfersForUser(
    userId,
    {
      walletId: walletId ? Number(walletId) : undefined,
      dateFrom: toSqlDate(dateFrom),
      dateTo: toSqlDate(dateTo),
      includeReverted,
    },
    { page: Number(page), limit: Number(limit) }
  );
}

export function getTransfer(userId, transferId) {
  const row = walletRepository.findTransferByIdForUser(transferId, userId);
  if (!row) {
    const err = new Error('Không tìm thấy giao dịch chuyển tiền');
    err.status = 404;
    throw err;
  }
  return row;
}

export function createTransfer(userId, body, headerIdempotencyKey = null) {
  const fromWalletId = Number(body.fromWalletId);
  const toWalletId = Number(body.toWalletId);
  const amount = assertIntegerPositive(body.amount, 'Số tiền chuyển');
  if (fromWalletId === toWalletId) {
    const err = new Error('Ví nguồn và ví đích không được trùng nhau');
    err.status = 400;
    throw err;
  }
  const txDate = body.date ? new Date(body.date) : new Date();
  assertNotFutureDate(txDate);
  const idempotencyKey =
    (body.idempotencyKey && String(body.idempotencyKey).trim()) ||
    (headerIdempotencyKey && String(headerIdempotencyKey).trim()) ||
    null;

  const db = getDb();
  const run = db.transaction(() => {
    if (idempotencyKey) {
      const dup = walletRepository.findTransferByIdempotencyKey(userId, idempotencyKey);
      if (dup) {
        return { transfer: dup, duplicated: true };
      }
    }

    const fromWallet = walletRepository.findByIdForUser(fromWalletId, userId);
    walletRepository.assertWalletActive(fromWallet, 'chuyển tiền đi');
    const toWallet = walletRepository.findByIdForUser(toWalletId, userId);
    walletRepository.assertWalletActive(toWallet, 'nhận tiền chuyển vào');

    // Atomic conditional debit ensures balance never goes negative
    walletRepository.adjustBalance(fromWalletId, -amount, userId);
    walletRepository.adjustBalance(toWalletId, amount, userId);

    const created = walletRepository.insertTransfer({
      userId,
      fromWalletId,
      toWalletId,
      amount,
      note: body.note ? String(body.note).trim() : null,
      date: txDate.toISOString(),
      idempotencyKey,
    });
    return { transfer: created, duplicated: false, fromWallet, toWallet };
  });

  const { transfer, duplicated, fromWallet, toWallet } = run();
  if (!duplicated) {
    logActivity({
      userId,
      actionType: 'transfer',
      entityType: 'wallet',
      entityId: transfer.id,
      title: `Chuyển tiền giữa ví`,
      details: `Từ "${fromWallet.name}" sang "${toWallet.name}"${transfer.note ? ` | ${transfer.note}` : ''}`,
      amount,
      occurredAt: transfer.date,
    });
  }
  return transfer;
}

export function updateTransfer(userId, transferId, body) {
  const nextFromId = Number(body.fromWalletId);
  const nextToId = Number(body.toWalletId);
  const nextAmount = assertIntegerPositive(body.amount, 'Số tiền chuyển');
  if (nextFromId === nextToId) {
    const err = new Error('Ví nguồn và ví đích không được trùng nhau');
    err.status = 400;
    throw err;
  }
  const txDate = body.date ? new Date(body.date) : new Date();
  assertNotFutureDate(txDate);

  const db = getDb();
  const run = db.transaction(() => {
    const existing = walletRepository.findTransferByIdForUser(transferId, userId);
    if (!existing) {
      const err = new Error('Không tìm thấy giao dịch chuyển tiền');
      err.status = 404;
      throw err;
    }
    if (existing.isReverted) {
      const err = new Error('Không thể sửa giao dịch chuyển tiền đã hoàn tác');
      err.status = 400;
      throw err;
    }

    const oldFrom = walletRepository.findByIdForUser(existing.fromWalletId, userId);
    const oldTo = walletRepository.findByIdForUser(existing.toWalletId, userId);
    if (!oldFrom || !oldTo) {
      const err = new Error('Một trong các ví của giao dịch cũ không còn hoạt động');
      err.status = 400;
      throw err;
    }
    walletRepository.assertWalletActive(oldFrom, 'chỉnh sửa giao dịch chuyển tiền');
    walletRepository.assertWalletActive(oldTo, 'chỉnh sửa giao dịch chuyển tiền');

    const nextFrom = walletRepository.findByIdForUser(nextFromId, userId);
    walletRepository.assertWalletActive(nextFrom, 'chuyển tiền đi');
    const nextTo = walletRepository.findByIdForUser(nextToId, userId);
    walletRepository.assertWalletActive(nextTo, 'nhận tiền chuyển vào');

    // 1. Revert old transfer (debit old destination, credit old source)
    walletRepository.adjustBalance(existing.toWalletId, -Math.round(Number(existing.amount)), userId);
    walletRepository.adjustBalance(existing.fromWalletId, Math.round(Number(existing.amount)), userId);

    // 2. Apply new transfer (debit new source, credit new destination)
    walletRepository.adjustBalance(nextFromId, -nextAmount, userId);
    walletRepository.adjustBalance(nextToId, nextAmount, userId);

    const updated = walletRepository.updateTransfer(transferId, userId, {
      fromWalletId: nextFromId,
      toWalletId: nextToId,
      amount: nextAmount,
      note: body.note ? String(body.note).trim() : null,
      date: txDate.toISOString(),
    });
    return { updated, nextFrom, nextTo };
  });

  const { updated, nextFrom, nextTo } = run();
  logActivity({
    userId,
    actionType: 'update',
    entityType: 'wallet',
    entityId: updated.id,
    title: 'Sửa chuyển tiền giữa ví',
    details: `Từ "${nextFrom.name}" sang "${nextTo.name}"${updated.note ? ` | ${updated.note}` : ''}`,
    amount: nextAmount,
    occurredAt: updated.date,
  });
  return updated;
}

export function revertTransfer(userId, transferId) {
  const db = getDb();
  const run = db.transaction(() => {
    const existing = walletRepository.findTransferByIdForUser(transferId, userId);
    if (!existing) {
      const err = new Error('Không tìm thấy giao dịch chuyển tiền');
      err.status = 404;
      throw err;
    }
    if (existing.isReverted) {
      const err = new Error('Giao dịch chuyển tiền này đã được hoàn tác trước đó');
      err.status = 400;
      throw err;
    }

    // Reverse: debit destination wallet (must remain >= 0), credit source wallet
    walletRepository.adjustBalance(existing.toWalletId, -Math.round(Number(existing.amount)), userId);
    walletRepository.adjustBalance(existing.fromWalletId, Math.round(Number(existing.amount)), userId);

    return walletRepository.markTransferReverted(transferId, userId);
  });

  const reverted = run();
  logActivity({
    userId,
    actionType: 'revert',
    entityType: 'wallet',
    entityId: reverted.id,
    title: 'Hoàn tác chuyển tiền giữa ví',
    details: `Hoàn từ "${reverted.toWalletName}" về "${reverted.fromWalletName}"`,
    amount: reverted.amount,
  });
  return reverted;
}

export function deleteTransfer(userId, transferId) {
  const db = getDb();
  const run = db.transaction(() => {
    const existing = walletRepository.findTransferByIdForUser(transferId, userId);
    if (!existing) {
      const err = new Error('Không tìm thấy giao dịch chuyển tiền');
      err.status = 404;
      throw err;
    }
    if (!existing.isReverted) {
      walletRepository.adjustBalance(
        existing.toWalletId,
        -Math.round(Number(existing.amount)),
        userId
      );
      walletRepository.adjustBalance(
        existing.fromWalletId,
        Math.round(Number(existing.amount)),
        userId
      );
    }
    walletRepository.deleteTransfer(transferId, userId);
    return existing;
  });

  const deleted = run();
  logActivity({
    userId,
    actionType: 'delete',
    entityType: 'wallet',
    entityId: transferId,
    title: 'Xóa chuyển tiền giữa ví',
    details: `Từ "${deleted.fromWalletName}" sang "${deleted.toWalletName}"`,
    amount: deleted.amount,
  });
  return { success: true };
}
