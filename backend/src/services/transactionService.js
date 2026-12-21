import { getDb } from '../database/db.js';
import * as transactionRepository from '../repositories/transactionRepository.js';
import * as walletRepository from '../repositories/walletRepository.js';
import * as categoryRepository from '../repositories/categoryRepository.js';
import * as budgetRepository from '../repositories/budgetRepository.js';
import { toSqlDate } from '../utils/date.js';
import { logActivity } from './historyService.js';
import * as notificationService from './notificationService.js';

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

export function createTransaction(userId, body, headerIdempotencyKey = null) {
  const { walletId, categoryId, type, note, date } = body;
  const amount = Math.round(Number(body.amount));
  if (!Number.isInteger(amount) || amount <= 0) {
    const err = new Error('Số tiền phải là số nguyên lớn hơn 0 (VNĐ)');
    err.status = 400;
    throw err;
  }

  const txDate = date ? new Date(date) : new Date();
  assertNotFutureDate(txDate);
  const txMonth = txDate.getMonth() + 1;
  const txYear = txDate.getFullYear();

  const idempotencyKey =
    (body.idempotencyKey && String(body.idempotencyKey).trim()) ||
    (headerIdempotencyKey && String(headerIdempotencyKey).trim()) ||
    null;

  const db = getDb();
  const run = db.transaction(() => {
    if (idempotencyKey) {
      const dup = transactionRepository.findByIdempotencyKey(userId, idempotencyKey);
      if (dup) {
        return { created: dup, duplicated: true, wallet: null, category: null };
      }
    }

    const wallet = walletRepository.findByIdForUser(walletId, userId);
    walletRepository.assertWalletActive(wallet, 'phát sinh giao dịch');
    const category = categoryRepository.findById(categoryId, userId);
    if (!category) {
      const err = new Error('Không tìm thấy danh mục');
      err.status = 404;
      throw err;
    }
    if (category.type !== type) {
      const err = new Error('Loại danh mục không khớp với loại giao dịch');
      err.status = 400;
      throw err;
    }

    if (type === 'expense') {
      const budget = budgetRepository.findByUserCategoryMonthYear(
        userId,
        categoryId,
        txMonth,
        txYear
      );
      if (!budget || Number(budget.amount) <= 0) {
        const err = new Error('Danh mục này chưa thiết lập ngân sách. Vui lòng thiết lập ngân sách trước khi thêm giao dịch.');
        err.status = 400;
        throw err;
      }
      // Atomic conditional debit prevents negative balance & race conditions
      walletRepository.adjustBalance(walletId, -amount, userId);
    } else {
      walletRepository.adjustBalance(walletId, amount, userId);
    }
    const created = transactionRepository.insert({
      userId,
      walletId,
      categoryId,
      type,
      amount,
      note,
      date: txDate.toISOString(),
      idempotencyKey,
    });
    return { created, duplicated: false, wallet, category };
  });

  const { created, duplicated, wallet, category } = run();
  if (!duplicated) {
    logActivity({
      userId,
      actionType: 'create',
      entityType: 'transaction',
      entityId: created.id,
      title: type === 'income' ? 'Ghi nhận thu nhập' : 'Ghi nhận chi tiêu',
      details: `Danh mục: ${category.name} | Ví: ${wallet.name}`,
      amount,
      occurredAt: created.date,
    });

    if (type === 'expense') {
      checkBudgetNotifications(userId, categoryId, txMonth, txYear, category.name);
    }
  }

  return created;
}

export function listTransactions(userId, query) {
  const {
    dateFrom,
    dateTo,
    type,
    categoryId,
    page = 1,
    limit = 20,
  } = query;
  return transactionRepository.listForUser(
    userId,
    {
      dateFrom: toSqlDate(dateFrom),
      dateTo: toSqlDate(dateTo),
      type,
      categoryId,
    },
    { page, limit }
  );
}

export function updateTransaction(userId, transactionId, body) {
  const { walletId, categoryId, type, note, date } = body;
  const amount = Math.round(Number(body.amount));
  if (!Number.isInteger(amount) || amount <= 0) {
    const err = new Error('Số tiền phải là số nguyên lớn hơn 0 (VNĐ)');
    err.status = 400;
    throw err;
  }

  const txDate = date ? new Date(date) : new Date();
  assertNotFutureDate(txDate);
  const txMonth = txDate.getMonth() + 1;
  const txYear = txDate.getFullYear();

  const db = getDb();
  const run = db.transaction(() => {
    const existing = transactionRepository.findById(transactionId, userId);
    if (!existing) {
      const err = new Error('Không tìm thấy giao dịch');
      err.status = 404;
      throw err;
    }

    const wallet = walletRepository.findByIdForUser(walletId, userId);
    walletRepository.assertWalletActive(wallet, 'phát sinh giao dịch');
    const category = categoryRepository.findById(categoryId, userId);
    if (!category) {
      const err = new Error('Không tìm thấy danh mục');
      err.status = 404;
      throw err;
    }
    if (category.type !== type) {
      const err = new Error('Loại danh mục không khớp với loại giao dịch');
      err.status = 400;
      throw err;
    }

    if (type === 'expense') {
      const budget = budgetRepository.findByUserCategoryMonthYear(
        userId,
        categoryId,
        txMonth,
        txYear
      );
      if (!budget || Number(budget.amount) <= 0) {
        const err = new Error('Danh mục này chưa thiết lập ngân sách. Vui lòng thiết lập ngân sách trước khi cập nhật giao dịch.');
        err.status = 400;
        throw err;
      }
    }

    // 1. Revert old transaction effect atomically (prevents negative balance on income revert)
    const oldAmount = Math.round(Number(existing.amount));
    if (existing.type === 'expense') {
      walletRepository.adjustBalance(existing.walletId, oldAmount, userId);
    } else {
      try {
        walletRepository.adjustBalance(existing.walletId, -oldAmount, userId);
      } catch (e) {
        const err = new Error(
          `Không thể sửa giao dịch thu cũ vì ví "${existing.walletName}" không đủ số dư để hoàn nguyên (${oldAmount.toLocaleString('vi-VN')}đ).`
        );
        err.status = 400;
        throw err;
      }
    }

    // 2. Apply new transaction effect atomically
    if (type === 'expense') {
      walletRepository.adjustBalance(walletId, -amount, userId);
    } else {
      walletRepository.adjustBalance(walletId, amount, userId);
    }

    const updated = transactionRepository.update(transactionId, {
      walletId,
      categoryId,
      type,
      amount,
      note,
      date: txDate.toISOString(),
    });
    return { existing, updated, wallet, category };
  });

  const { updated, wallet, category } = run();
  logActivity({
    userId,
    actionType: 'update',
    entityType: 'transaction',
    entityId: updated.id,
    title: type === 'income' ? 'Cập nhật thu nhập' : 'Cập nhật chi tiêu',
    details: `Danh mục: ${category.name} | Ví: ${wallet.name}`,
    amount,
    occurredAt: updated.date,
  });

  if (type === 'expense') {
    checkBudgetNotifications(userId, categoryId, txMonth, txYear, category.name);
  }

  return updated;
}

export function deleteTransaction(userId, transactionId) {
  const db = getDb();
  const run = db.transaction(() => {
    const existing = transactionRepository.findById(transactionId, userId);
    if (!existing) {
      const err = new Error('Không tìm thấy giao dịch');
      err.status = 404;
      throw err;
    }

    const existingAmount = Math.round(Number(existing.amount));
    if (existing.type === 'expense') {
      // Deleting expense refunds money back to wallet
      walletRepository.adjustBalance(existing.walletId, existingAmount, userId);
    } else {
      // Deleting income must check that wallet won't go negative
      try {
        walletRepository.adjustBalance(existing.walletId, -existingAmount, userId);
      } catch (e) {
        const err = new Error(
          `Không thể xóa giao dịch thu này vì ví "${existing.walletName}" không đủ số dư để hoàn tác (${existingAmount.toLocaleString('vi-VN')}đ).`
        );
        err.status = 400;
        throw err;
      }
    }

    const deleted = transactionRepository.deleteTransaction(transactionId, userId);
    if (!deleted) {
      const err = new Error('Không thể xóa giao dịch');
      err.status = 500;
      throw err;
    }

    return existing;
  });

  const existing = run();

  logActivity({
    userId,
    actionType: 'delete',
    entityType: 'transaction',
    entityId: transactionId,
    title: existing.type === 'income' ? 'Xóa thu nhập' : 'Xóa chi tiêu',
    details: `Danh mục: ${existing.categoryName} | Ví: ${existing.walletName}`,
    amount: existing.amount,
    occurredAt: existing.date,
  });

  if (existing.type === 'expense') {
    const txDate = existing.date ? new Date(existing.date) : new Date();
    const txMonth = txDate.getMonth() + 1;
    const txYear = txDate.getFullYear();
    checkBudgetNotifications(userId, existing.categoryId, txMonth, txYear, existing.categoryName);
  }

  return { success: true };
}

function checkBudgetNotifications(userId, categoryId, month, year, categoryName) {
  const budget = budgetRepository.findByUserCategoryMonthYear(userId, categoryId, month, year);
  if (!budget) return;

  const spent = transactionRepository.sumExpenseForBudget(userId, categoryId, month, year);
  const budgetAmount = Number(budget.amount);
  const percentUsed = budgetAmount > 0 ? (spent / budgetAmount) * 100 : 0;
  const exceeded = spent > budgetAmount;
  const percentExceeded = exceeded ? percentUsed - 100 : 0;

  const db = getDb();

  if (exceeded) {
    const existingExceededNotification = db.prepare(`
      SELECT * FROM notifications 
      WHERE userId = ? 
      AND type = 'budget_exceeded'
      AND message LIKE ?
      AND CAST(strftime('%Y', createdAt) AS INTEGER) = ?
      AND CAST(strftime('%m', createdAt) AS INTEGER) = ?
      ORDER BY createdAt DESC LIMIT 1
    `).get(userId, `%${categoryName}%`, year, month);

    if (!existingExceededNotification) {
      const exceededAmount = spent - budgetAmount;
      notificationService.createNotification({
        userId,
        type: 'budget_exceeded',
        title: 'Vượt ngân sách',
        message: `Bạn đã vượt ngân sách ${categoryName} ${new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(exceededAmount)} (đã sử dụng ${Math.round(percentUsed)}%).`,
      });
    }
  } else if (percentUsed >= 80) {
    let milestone = 80;
    if (percentUsed >= 95) milestone = 95;
    else if (percentUsed >= 90) milestone = 90;
    else if (percentUsed >= 85) milestone = 85;
    
    const existingMilestoneNotification = db.prepare(`
      SELECT * FROM notifications 
      WHERE userId = ? 
      AND type = 'budget_warning'
      AND message LIKE ?
      AND CAST(strftime('%Y', createdAt) AS INTEGER) = ?
      AND CAST(strftime('%m', createdAt) AS INTEGER) = ?
      ORDER BY createdAt DESC LIMIT 1
    `).get(userId, `%${categoryName}%chạm mốc ${milestone}%`, year, month);

    if (!existingMilestoneNotification) {
      notificationService.createNotification({
        userId,
        type: 'budget_warning',
        title: 'Cảnh báo ngân sách',
        message: `Ngân sách ${categoryName} đã chạm mốc ${milestone}% (đã sử dụng ${Math.round(percentUsed)}%).`,
      });
    }
  }
}
