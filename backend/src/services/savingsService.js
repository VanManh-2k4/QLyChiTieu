import { getDb } from '../database/db.js';
import * as walletRepository from '../repositories/walletRepository.js';
import * as savingsRepository from '../repositories/savingsRepository.js';
import { toSqlDate } from '../utils/date.js';
import {
  DUPLICATE_NAME_MESSAGE,
  cleanEntityName,
  normalizeNameKey,
} from '../utils/nameNormalizer.js';
import { logActivity } from './historyService.js';

function assertNotFutureDate(txDate) {
  if (!(txDate instanceof Date) || Number.isNaN(txDate.getTime())) {
    const err = new Error('Ngày giao dịch không hợp lệ');
    err.status = 400;
    throw err;
  }
  if (txDate.getTime() > Date.now() + 60000) {
    const err = new Error('Không thể chọn ngày giao dịch trong tương lai');
    err.status = 400;
    throw err;
  }
}

function assertIntegerNonNegative(value, label = 'Số dư ban đầu') {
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

export function listAccounts(userId) {
  return savingsRepository.listAccounts(userId);
}

export function createAccount(userId, data, headerIdempotencyKey = null) {
  const name = cleanEntityName(data?.name);
  if (!name) {
    const err = new Error('Tên quỹ tiết kiệm không được để trống');
    err.status = 400;
    throw err;
  }
  const normalizedName = normalizeNameKey(name);

  const walletId = Number(data?.walletId);
  if (!Number.isInteger(walletId) || walletId <= 0) {
    const err = new Error('Vui lòng chọn ví liên kết hợp lệ cho quỹ tiết kiệm');
    err.status = 400;
    throw err;
  }

  const openingBalance =
    data?.balance !== undefined ? assertIntegerNonNegative(data.balance, 'Số dư ban đầu') : 0;

  const idempotencyKey =
    (data?.idempotencyKey && String(data.idempotencyKey).trim()) ||
    (headerIdempotencyKey && String(headerIdempotencyKey).trim()) ||
    null;

  const db = getDb();
  const run = db.transaction(() => {
    if (idempotencyKey) {
      const dup = savingsRepository.findAccountByIdempotencyKey(userId, idempotencyKey);
      if (dup) {
        return { account: dup, duplicated: true };
      }
    }

    const dupName = savingsRepository.findAccountByNormalizedName(userId, normalizedName);
    if (dupName) {
      const err = new Error(DUPLICATE_NAME_MESSAGE);
      err.status = 409;
      err.code = 'DUPLICATE_NAME';
      err.field = 'name';
      throw err;
    }

    const wallet = walletRepository.findByIdForUser(walletId, userId);
    walletRepository.assertWalletActive(wallet, 'tạo quỹ tiết kiệm');

    if (openingBalance > 0) {
      // Atomic conditional debit prevents negative balance & concurrent overdraft
      walletRepository.adjustBalance(walletId, -openingBalance, userId);
    }

    const created = savingsRepository.createAccount({
      userId,
      walletId,
      name,
      balance: openingBalance,
      idempotencyKey,
    });

    if (openingBalance > 0) {
      savingsRepository.insertTransfer({
        userId,
        walletId,
        savingsId: created.id,
        direction: 'deposit',
        amount: openingBalance,
        note: 'Số dư ban đầu khi tạo quỹ tiết kiệm',
        date: created.createdAt || new Date().toISOString(),
        idempotencyKey: idempotencyKey ? `${idempotencyKey}:init` : null,
      });
    }

    logActivity({
      userId,
      actionType: 'create',
      entityType: 'savings_account',
      entityId: created.id,
      title: `Tạo quỹ tiết kiệm ${created.name}`,
      details:
        openingBalance > 0
          ? `Ví liên kết: ${wallet.name} | Chuyển số dư đầu ${openingBalance.toLocaleString('vi-VN')}đ (chuyển nội bộ)`
          : `Ví liên kết: ${wallet.name} | Số dư ban đầu: 0đ`,
      amount: openingBalance > 0 ? openingBalance : null,
    });

    const freshAccount = savingsRepository.findAccountForUser(created.id, userId);
    return { account: freshAccount, duplicated: false };
  });

  const { account } = run.immediate();
  return account;
}

export function updateAccount(userId, id, data) {
  if (data?.balance !== undefined) {
    const err = new Error(
      'Không được phép chỉnh sửa trực tiếp số dư quỹ tiết kiệm. Vui lòng dùng chức năng Nạp tiền hoặc Rút tiền.'
    );
    err.status = 400;
    throw err;
  }
  if (data?.walletId !== undefined) {
    const err = new Error('Không được phép thay đổi ví liên kết của quỹ tiết kiệm sau khi đã tạo.');
    err.status = 400;
    throw err;
  }

  const name = cleanEntityName(data?.name);
  if (!name) {
    const err = new Error('Tên quỹ tiết kiệm không được để trống');
    err.status = 400;
    throw err;
  }
  const normalizedName = normalizeNameKey(name);

  const db = getDb();
  const run = db.transaction(() => {
    const existing = savingsRepository.findAccountForUser(id, userId);
    if (!existing) {
      const err = new Error('Không tìm thấy quỹ tiết kiệm');
      err.status = 404;
      throw err;
    }

    const dupName = savingsRepository.findAccountByNormalizedName(userId, normalizedName, id);
    if (dupName) {
      const err = new Error(DUPLICATE_NAME_MESSAGE);
      err.status = 409;
      err.code = 'DUPLICATE_NAME';
      err.field = 'name';
      throw err;
    }

    const updated = savingsRepository.updateAccount(id, userId, { name });
    logActivity({
      userId,
      actionType: 'update',
      entityType: 'savings_account',
      entityId: updated.id,
      title: `Sửa quỹ tiết kiệm ${updated.name}`,
      details: existing.name !== updated.name ? `Đổi tên từ "${existing.name}" sang "${updated.name}"` : null,
      amount: updated.balance,
    });
    return updated;
  });

  return run.immediate();
}

export function removeAccount(userId, id, { confirmRefund = false } = {}) {
  const db = getDb();
  const run = db.transaction(() => {
    const existing = savingsRepository.findAccountForUser(id, userId);
    if (!existing) {
      const err = new Error('Không tìm thấy quỹ tiết kiệm');
      err.status = 404;
      throw err;
    }

    const remainingBalance = Math.round(Number(existing.balance || 0));
    let linkedWallet = existing.walletId
      ? walletRepository.findByIdForUser(existing.walletId, userId)
      : null;

    if (!linkedWallet) {
      const last = savingsRepository.findLastTransferForSavings(id, userId);
      if (last) {
        linkedWallet = walletRepository.findByIdForUser(last.walletId, userId);
      }
    }

    if (remainingBalance > 0) {
      if (!linkedWallet) {
        const err = new Error(
          'Không tìm thấy ví liên kết để hoàn tiền. Không thể xóa quỹ tiết kiệm còn số dư.'
        );
        err.status = 400;
        throw err;
      }

      if (!confirmRefund) {
        const err = new Error(
          `Quỹ "${existing.name}" hiện còn ${remainingBalance.toLocaleString('vi-VN')}đ. Vui lòng xác nhận để hoàn toàn bộ tiền về ví "${linkedWallet.name}" trước khi xóa.`
        );
        err.status = 400;
        err.code = 'REFUND_CONFIRMATION_REQUIRED';
        err.requiresConfirmation = true;
        err.balance = remainingBalance;
        err.walletId = linkedWallet.id;
        err.walletName = linkedWallet.name;
        throw err;
      }

      walletRepository.assertWalletActive(
        linkedWallet,
        'nhận hoàn tiền khi xóa quỹ tiết kiệm'
      );

      // Atomic conditional debit from fund + credit to linked wallet
      savingsRepository.adjustSavingsBalance(id, -remainingBalance, userId);
      walletRepository.adjustBalance(linkedWallet.id, remainingBalance, userId);

      savingsRepository.insertTransfer({
        userId,
        walletId: linkedWallet.id,
        savingsId: id,
        direction: 'withdraw',
        amount: remainingBalance,
        note: 'Hoàn tiền khi xóa quỹ tiết kiệm',
      });

      logActivity({
        userId,
        actionType: 'create',
        entityType: 'savings_transfer',
        entityId: id,
        title: `Hoàn tiền quỹ ${existing.name} về ví ${linkedWallet.name}`,
        details: `Hoàn toàn bộ ${remainingBalance.toLocaleString('vi-VN')}đ khi xóa quỹ tiết kiệm`,
        amount: remainingBalance,
      });
    }

    const deleted = savingsRepository.softDeleteAccount(id, userId);
    if (!deleted) {
      const err = new Error('Không tìm thấy quỹ tiết kiệm');
      err.status = 404;
      throw err;
    }

    logActivity({
      userId,
      actionType: 'delete',
      entityType: 'savings_account',
      entityId: id,
      title: `Xóa quỹ tiết kiệm ${existing.name}`,
      details:
        remainingBalance > 0 && linkedWallet
          ? `Đã hoàn ${remainingBalance.toLocaleString('vi-VN')}đ về ví "${linkedWallet.name}". Lịch sử giao dịch được giữ nguyên.`
          : 'Số dư quỹ bằng 0đ. Lịch sử giao dịch được giữ nguyên.',
      amount: remainingBalance > 0 ? remainingBalance : null,
    });

    return {
      id,
      name: existing.name,
      refundedAmount: remainingBalance,
      walletId: linkedWallet ? linkedWallet.id : existing.walletId,
      walletName: linkedWallet ? linkedWallet.name : existing.walletName || null,
      message:
        remainingBalance > 0 && linkedWallet
          ? `Đã xóa quỹ "${existing.name}" và hoàn ${remainingBalance.toLocaleString('vi-VN')}đ về ví "${linkedWallet.name}".`
          : `Đã xóa quỹ tiết kiệm "${existing.name}".`,
    };
  });

  return run.immediate();
}

export function createTransfer(userId, body, headerIdempotencyKey = null) {
  const savingsId = Number(body?.savingsId);
  if (!Number.isInteger(savingsId) || savingsId <= 0) {
    const err = new Error('Quỹ tiết kiệm không hợp lệ');
    err.status = 400;
    throw err;
  }

  const direction = body?.direction;
  if (direction !== 'deposit' && direction !== 'withdraw') {
    const err = new Error('Hướng chuyển tiền không hợp lệ');
    err.status = 400;
    throw err;
  }

  const amount = assertIntegerPositive(body?.amount, 'Số tiền');
  const txDate = body?.date ? new Date(body.date) : new Date();
  assertNotFutureDate(txDate);

  const note = body?.note ? String(body.note).trim() : null;
  const idempotencyKey =
    (body?.idempotencyKey && String(body.idempotencyKey).trim()) ||
    (headerIdempotencyKey && String(headerIdempotencyKey).trim()) ||
    null;

  const db = getDb();
  const run = db.transaction(() => {
    if (idempotencyKey) {
      const dup = savingsRepository.findTransferByIdempotencyKey(userId, idempotencyKey);
      if (dup) {
        const wallet = walletRepository.findByIdForUser(dup.walletId, userId);
        const savings = savingsRepository.findAccountForUser(dup.savingsId, userId);
        return {
          ...dup,
          duplicated: true,
          walletBalance: wallet ? wallet.balance : undefined,
          savingsBalance: savings ? savings.balance : undefined,
        };
      }
    }

    const savings = savingsRepository.findAccountForUser(savingsId, userId);
    if (!savings) {
      const err = new Error('Không tìm thấy quỹ tiết kiệm');
      err.status = 404;
      throw err;
    }

    const linkedWalletId = Number(savings.walletId);
    if (!Number.isInteger(linkedWalletId) || linkedWalletId <= 0) {
      const err = new Error('Quỹ tiết kiệm chưa có ví liên kết hợp lệ');
      err.status = 400;
      throw err;
    }

    const requestedWalletId =
      body?.walletId !== undefined && body?.walletId !== null && body?.walletId !== ''
        ? Number(body.walletId)
        : linkedWalletId;

    if (requestedWalletId !== linkedWalletId) {
      const err = new Error(
        direction === 'withdraw'
          ? `Chỉ có thể rút tiền về đúng ví liên kết "${savings.walletName || `#${linkedWalletId}`}" của quỹ này.`
          : `Chỉ có thể nạp tiền từ đúng ví liên kết "${savings.walletName || `#${linkedWalletId}`}" của quỹ này.`
      );
      err.status = 400;
      throw err;
    }

    const wallet = walletRepository.findByIdForUser(linkedWalletId, userId);
    walletRepository.assertWalletActive(
      wallet,
      direction === 'deposit'
        ? 'nạp tiền vào quỹ tiết kiệm'
        : 'nhận tiền rút từ quỹ tiết kiệm'
    );

    let updatedWallet;
    let updatedSavings;
    if (direction === 'deposit') {
      // Atomic conditional debit ensures wallet balance never goes negative
      updatedWallet = walletRepository.adjustBalance(linkedWalletId, -amount, userId);
      updatedSavings = savingsRepository.adjustSavingsBalance(savingsId, amount, userId);
    } else {
      // Atomic conditional debit ensures savings balance never goes negative
      updatedSavings = savingsRepository.adjustSavingsBalance(savingsId, -amount, userId);
      updatedWallet = walletRepository.adjustBalance(linkedWalletId, amount, userId);
    }

    const created = savingsRepository.insertTransfer({
      userId,
      walletId: linkedWalletId,
      savingsId,
      direction,
      amount,
      note,
      date: txDate.toISOString(),
      idempotencyKey,
    });

    logActivity({
      userId,
      actionType: 'create',
      entityType: 'savings_transfer',
      entityId: created.id,
      title:
        direction === 'deposit'
          ? 'Chuyển ví sang quỹ tiết kiệm'
          : 'Rút từ quỹ tiết kiệm về ví',
      details: `Ví: ${wallet.name} | Quỹ: ${savings.name}${note ? ` | ${note}` : ''}`,
      amount,
      occurredAt: created.date,
    });

    return {
      ...created,
      walletBalance: updatedWallet.balance,
      savingsBalance: updatedSavings.balance,
    };
  });

  return run.immediate();
}

export function listTransfers(userId, query = {}) {
  const {
    savingsId,
    walletId,
    direction,
    dateFrom,
    dateTo,
    page = 1,
    limit = 20,
  } = query;
  return savingsRepository.listTransfers(userId, {
    savingsId: savingsId ? Number(savingsId) : undefined,
    walletId: walletId ? Number(walletId) : undefined,
    direction,
    dateFrom: toSqlDate(dateFrom),
    dateTo: toSqlDate(dateTo),
    page: Number(page),
    limit: Number(limit),
  });
}
