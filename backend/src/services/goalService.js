import * as goalRepository from '../repositories/goalRepository.js';
import * as walletRepository from '../repositories/walletRepository.js';
import {
  goalCreateSchema,
  goalUpdateSchema,
  goalTransactionSchema,
} from '../utils/validators.js';
import { logActivity } from './historyService.js';
import { getDb } from '../database/db.js';
import * as notificationService from './notificationService.js';
import {
  DUPLICATE_NAME_MESSAGE,
  cleanEntityName,
  normalizeNameKey,
} from '../utils/nameNormalizer.js';

function createHttpError(message, status = 400, extra = {}) {
  const err = new Error(message);
  err.status = status;
  Object.assign(err, extra);
  return err;
}

function assertNotFutureDate(txDate) {
  if (!(txDate instanceof Date) || Number.isNaN(txDate.getTime())) {
    throw createHttpError('Ngày giao dịch không hợp lệ', 400);
  }
  if (txDate.getTime() > Date.now() + 60000) {
    throw createHttpError('Không thể chọn ngày giao dịch trong tương lai', 400);
  }
}

export function listGoals(userId, status = null) {
  const goals = goalRepository.listForUser(userId, status);
  return goals.map((goal) => {
    const stats = calculateGoalStats(goal);
    return {
      ...goal,
      stats,
    };
  });
}

export function getGoalById(id, userId) {
  const goal = goalRepository.getById(id, userId);
  if (!goal) {
    throw createHttpError('Không tìm thấy mục tiêu tiết kiệm', 404);
  }

  const stats = calculateGoalStats(goal);
  return {
    ...goal,
    stats,
  };
}

export function createGoal(userId, goalData, headerIdempotencyKey = null) {
  const { error, value } = goalCreateSchema.validate(goalData, {
    abortEarly: false,
    stripUnknown: true,
    convert: true,
  });
  if (error) {
    throw createHttpError(error.details[0].message, 400);
  }

  const openingAmount = Math.round(Number(value.initialAmount || 0));
  if (!Number.isInteger(openingAmount) || openingAmount < 0) {
    throw createHttpError('Số tiền ban đầu phải là số nguyên không âm (VNĐ)', 400);
  }

  const cleanGoalName = cleanEntityName(value.name);
  if (!cleanGoalName) {
    throw createHttpError('Tên mục tiêu không được để trống', 400, { field: 'name' });
  }
  const normGoalName = normalizeNameKey(cleanGoalName);

  const targetAmount = Math.round(Number(value.targetAmount));
  const idempotencyKey =
    (value.idempotencyKey && String(value.idempotencyKey).trim()) ||
    (headerIdempotencyKey && String(headerIdempotencyKey).trim()) ||
    null;

  const db = getDb();
  const result = db
    .transaction(() => {
      if (idempotencyKey) {
        const dup = goalRepository.findByIdempotencyKey(userId, idempotencyKey);
        if (dup) {
          return { goal: dup, stats: calculateGoalStats(dup), duplicated: true };
        }
      }

      const dupName = goalRepository.findByNormalizedName(userId, normGoalName);
      if (dupName) {
        throw createHttpError(DUPLICATE_NAME_MESSAGE, 409, {
          code: 'DUPLICATE_NAME',
          field: 'name',
        });
      }

      const wallet = walletRepository.findByIdForUser(value.walletId, userId);
      walletRepository.assertWalletActive(wallet, 'tạo mục tiêu tiết kiệm mới');

      if (openingAmount > 0) {
        // Atomic conditional debit prevents negative balance & concurrent overdraft
        walletRepository.adjustBalance(value.walletId, -openingAmount, userId);
      }

      const tempGoalForStatus = {
        targetAmount,
        currentAmount: openingAmount,
        targetDate: new Date(value.targetDate).toISOString(),
      };
      const initialStats = calculateGoalStats(tempGoalForStatus);
      const initialStatus = determineStatus(tempGoalForStatus, initialStats);

      const created = goalRepository.create({
        userId,
        walletId: value.walletId,
        name: cleanGoalName,
        description: value.description ? String(value.description).trim() : null,
        targetAmount,
        currentAmount: openingAmount,
        targetDate: new Date(value.targetDate).toISOString(),
        status: initialStatus,
        idempotencyKey,
      });

      if (openingAmount > 0) {
        goalRepository.createTransaction({
          goalId: created.id,
          userId,
          walletId: value.walletId,
          amount: openingAmount,
          type: 'deposit',
          note: 'Số tiền ban đầu khi tạo mục tiêu tiết kiệm',
          date: created.createdAt || new Date().toISOString(),
          idempotencyKey: idempotencyKey ? `${idempotencyKey}:init` : null,
        });
      }

      logActivity({
        userId,
        actionType: 'goal_created',
        entityType: 'goal',
        entityId: created.id,
        title: `Tạo mục tiêu tiết kiệm ${created.name}`,
        details:
          openingAmount > 0
            ? `Ví liên kết: ${wallet.name} | Mục tiêu: ${targetAmount.toLocaleString('vi-VN')}đ | Ban đầu: ${openingAmount.toLocaleString('vi-VN')}đ (chuyển nội bộ)`
            : `Ví liên kết: ${wallet.name} | Mục tiêu: ${targetAmount.toLocaleString('vi-VN')}đ | Ban đầu: 0đ`,
        amount: openingAmount > 0 ? openingAmount : null,
      });

      const freshGoal = goalRepository.getById(created.id, userId);
      return {
        goal: freshGoal,
        stats: calculateGoalStats(freshGoal),
        duplicated: false,
      };
    })
    .immediate();

  if (!result.duplicated && openingAmount > 0) {
    checkGoalProgressNotifications(userId, result.goal, result.stats);
  }

  return {
    ...result.goal,
    stats: result.stats,
  };
}

export function updateGoal(id, userId, updates) {
  if (updates?.currentAmount !== undefined) {
    throw createHttpError(
      'Không được phép chỉnh sửa trực tiếp số tiền đã tiết kiệm. Vui lòng dùng Nạp tiền hoặc Rút tiền.',
      400
    );
  }
  if (updates?.initialAmount !== undefined) {
    throw createHttpError('Không được phép chỉnh sửa số tiền ban đầu của mục tiêu.', 400);
  }
  if (updates?.status !== undefined) {
    throw createHttpError('Trạng thái mục tiêu được hệ thống tự động cập nhật.', 400);
  }

  const { error, value } = goalUpdateSchema.validate(updates, {
    abortEarly: false,
    stripUnknown: true,
    convert: true,
  });
  if (error) {
    throw createHttpError(error.details[0].message, 400);
  }

  const db = getDb();
  const result = db
    .transaction(() => {
      const existing = goalRepository.getById(id, userId);
      if (!existing) {
        throw createHttpError('Không tìm thấy mục tiêu tiết kiệm', 404);
      }

      const patch = {};
      if (value.name !== undefined) {
        const trimmed = cleanEntityName(value.name);
        if (!trimmed) {
          throw createHttpError('Tên mục tiêu không được để trống', 400, { field: 'name' });
        }
        const dupName = goalRepository.findByNormalizedName(
          userId,
          normalizeNameKey(trimmed),
          id
        );
        if (dupName) {
          throw createHttpError(DUPLICATE_NAME_MESSAGE, 409, {
            code: 'DUPLICATE_NAME',
            field: 'name',
          });
        }
        patch.name = trimmed;
      }
      if (value.description !== undefined) {
        patch.description = value.description ? String(value.description).trim() : null;
      }
      if (value.targetAmount !== undefined) {
        patch.targetAmount = Math.round(Number(value.targetAmount));
      }
      if (value.targetDate !== undefined) {
        patch.targetDate = new Date(value.targetDate).toISOString();
      }

      let walletTransferred = false;
      const currentSaved = Math.round(Number(existing.currentAmount || 0));

      if (
        value.walletId !== undefined &&
        Number(value.walletId) !== Number(existing.walletId)
      ) {
        const nextWalletId = Number(value.walletId);
        const newWallet = walletRepository.findByIdForUser(nextWalletId, userId);
        walletRepository.assertWalletActive(
          newWallet,
          'chuyển liên kết mục tiêu tiết kiệm'
        );

        const oldWalletName = existing.walletName || `Ví #${existing.walletId}`;
        if (currentSaved > 0) {
          if (!value.confirmWalletTransfer) {
            throw createHttpError(
              `Mục tiêu "${existing.name}" hiện đang có ${currentSaved.toLocaleString('vi-VN')}đ. Vui lòng xác nhận chuyển toàn bộ tiền liên kết từ ví "${oldWalletName}" sang ví "${newWallet.name}".`,
              400,
              {
                code: 'WALLET_TRANSFER_CONFIRMATION_REQUIRED',
                requiresConfirmation: true,
                currentAmount: currentSaved,
                fromWalletId: existing.walletId,
                fromWalletName: oldWalletName,
                toWalletId: newWallet.id,
                toWalletName: newWallet.name,
              }
            );
          }

          // Accounting-neutral 3-step internal ledger transfer:
          // 1) Withdraw from goal back to old wallet ledger
          // 2) Internal wallet_transfer oldWallet -> newWallet
          // 3) Deposit from new wallet ledger back into goal
          // Net effect on oldWallet.balance = 0, newWallet.balance = 0, goal.currentAmount = unchanged,
          // and every wallet + goal reconciliation formula remains exact (diff = 0).
          const nowIso = new Date().toISOString();
          const goalDisplayName = patch.name || existing.name;

          goalRepository.createTransaction({
            goalId: id,
            userId,
            walletId: existing.walletId,
            amount: currentSaved,
            type: 'withdraw',
            note: `Chuyển liên kết mục tiêu sang ví "${newWallet.name}"`,
            date: nowIso,
          });

          walletRepository.insertTransfer({
            userId,
            fromWalletId: existing.walletId,
            toWalletId: newWallet.id,
            amount: currentSaved,
            note: `Chuyển liên kết mục tiêu "${goalDisplayName}" từ "${oldWalletName}" sang "${newWallet.name}"`,
            date: nowIso,
          });

          goalRepository.createTransaction({
            goalId: id,
            userId,
            walletId: newWallet.id,
            amount: currentSaved,
            type: 'deposit',
            note: `Nhận chuyển liên kết mục tiêu từ ví "${oldWalletName}"`,
            date: nowIso,
          });

          logActivity({
            userId,
            actionType: 'goal_wallet_transfer',
            entityType: 'goal',
            entityId: id,
            title: `Chuyển ví liên kết mục tiêu ${goalDisplayName}`,
            details: `Chuyển toàn bộ ${currentSaved.toLocaleString('vi-VN')}đ liên kết từ ví "${oldWalletName}" sang ví "${newWallet.name}" (nội bộ)`,
            amount: currentSaved,
            occurredAt: nowIso,
          });

          walletTransferred = true;
        }

        patch.walletId = nextWalletId;
      }

      const updated = goalRepository.update(id, userId, patch);
      const stats = calculateGoalStats(updated);
      const newStatus = determineStatus(updated, stats);
      const finalGoal =
        newStatus !== updated.status
          ? goalRepository.update(id, userId, { status: newStatus })
          : updated;

      const changedKeys = Object.keys(patch);
      logActivity({
        userId,
        actionType: 'goal_updated',
        entityType: 'goal',
        entityId: id,
        title: `Cập nhật mục tiêu ${finalGoal.name}`,
        details: `Thay đổi: ${changedKeys.join(', ') || 'thông tin mục tiêu'} | Trạng thái: ${finalGoal.status}`,
      });

      return {
        goal: finalGoal,
        stats: calculateGoalStats(finalGoal),
        walletTransferred,
      };
    })
    .immediate();

  return {
    ...result.goal,
    stats: result.stats,
    walletTransferred: result.walletTransferred,
  };
}

export function deleteGoal(
  id,
  userId,
  { confirmRefund = false, refundWalletId = null } = {}
) {
  const db = getDb();
  const run = db.transaction(() => {
    const goal = goalRepository.getById(id, userId);
    if (!goal) {
      throw createHttpError('Không tìm thấy mục tiêu tiết kiệm', 404);
    }

    const refundedAmount = Math.round(Number(goal.currentAmount || 0));
    let targetWallet = null;

    if (refundedAmount > 0) {
      const originalActiveWallet = walletRepository.findActiveByIdForUser(
        goal.walletId,
        userId
      );

      if (
        originalActiveWallet &&
        (refundWalletId == null || Number(refundWalletId) === Number(originalActiveWallet.id))
      ) {
        targetWallet = originalActiveWallet;
        if (!confirmRefund) {
          throw createHttpError(
            `Mục tiêu "${goal.name}" hiện còn ${refundedAmount.toLocaleString('vi-VN')}đ. Vui lòng xác nhận hoàn toàn bộ tiền về ví "${targetWallet.name}" trước khi xóa.`,
            400,
            {
              code: 'REFUND_CONFIRMATION_REQUIRED',
              requiresConfirmation: true,
              balance: refundedAmount,
              walletId: targetWallet.id,
              walletName: targetWallet.name,
            }
          );
        }
      } else {
        // Linked wallet is deleted or inactive -> require choosing a valid replacement wallet
        if (refundWalletId == null || !Number.isInteger(Number(refundWalletId)) || Number(refundWalletId) <= 0) {
          throw createHttpError(
            `Ví liên kết cũ "${goal.walletName || `#${goal.walletId}`}" không còn hợp lệ hoặc đã ngừng sử dụng. Vui lòng chọn một ví đang hoạt động khác để nhận hoàn tiền ${refundedAmount.toLocaleString('vi-VN')}đ trước khi xóa mục tiêu.`,
            400,
            {
              code: 'REFUND_WALLET_REQUIRED',
              requiresConfirmation: true,
              requiresAlternateWallet: true,
              balance: refundedAmount,
              originalWalletId: goal.walletId,
              originalWalletName: goal.walletName || null,
            }
          );
        }

        const altWallet = walletRepository.findByIdForUser(Number(refundWalletId), userId);
        walletRepository.assertWalletActive(
          altWallet,
          'nhận hoàn tiền khi xóa mục tiêu tiết kiệm'
        );

        if (!confirmRefund) {
          throw createHttpError(
            `Vui lòng xác nhận hoàn ${refundedAmount.toLocaleString('vi-VN')}đ từ mục tiêu "${goal.name}" về ví thay thế "${altWallet.name}" trước khi xóa.`,
            400,
            {
              code: 'REFUND_CONFIRMATION_REQUIRED',
              requiresConfirmation: true,
              balance: refundedAmount,
              walletId: altWallet.id,
              walletName: altWallet.name,
            }
          );
        }

        targetWallet = altWallet;
      }

      // Atomic conditional debit from goal -> credit target wallet -> record withdraw transaction
      goalRepository.adjustCurrentAmount(id, userId, -refundedAmount);
      walletRepository.adjustBalance(targetWallet.id, refundedAmount, userId);

      const isAlternate = Number(targetWallet.id) !== Number(goal.walletId);
      goalRepository.createTransaction({
        goalId: id,
        userId,
        walletId: targetWallet.id,
        amount: refundedAmount,
        type: 'withdraw',
        note: isAlternate
          ? `Hoàn tiền về ví thay thế "${targetWallet.name}" khi xóa mục tiêu tiết kiệm`
          : 'Hoàn tiền về ví liên kết khi xóa mục tiêu tiết kiệm',
      });
    }

    const deleted = goalRepository.softDelete(id, userId);
    if (!deleted) {
      throw createHttpError('Không tìm thấy mục tiêu tiết kiệm', 404);
    }

    logActivity({
      userId,
      actionType: 'goal_deleted',
      entityType: 'goal',
      entityId: id,
      title: `Xóa mục tiêu tiết kiệm ${goal.name}`,
      details:
        refundedAmount > 0 && targetWallet
          ? `Đã hoàn ${refundedAmount.toLocaleString('vi-VN')}đ về ví "${targetWallet.name}". Lịch sử giao dịch được giữ nguyên.`
          : 'Số dư mục tiêu bằng 0đ. Lịch sử giao dịch được giữ nguyên.',
      amount: refundedAmount > 0 ? refundedAmount : null,
    });

    return {
      id,
      name: goal.name,
      refundedAmount,
      walletId: targetWallet ? targetWallet.id : goal.walletId,
      walletName: targetWallet ? targetWallet.name : goal.walletName || null,
      message:
        refundedAmount > 0 && targetWallet
          ? `Đã xóa mục tiêu "${goal.name}" và hoàn ${refundedAmount.toLocaleString('vi-VN')}đ về ví "${targetWallet.name}".`
          : `Đã xóa mục tiêu "${goal.name}".`,
    };
  });

  return run.immediate();
}

export function addFunds(id, userId, transactionData, headerIdempotencyKey = null) {
  const { error, value } = goalTransactionSchema.validate(transactionData, {
    abortEarly: false,
    stripUnknown: true,
    convert: true,
  });
  if (error) {
    throw createHttpError(error.details[0].message, 400);
  }

  const depositAmount = Math.round(Number(value.amount));
  if (!Number.isInteger(depositAmount) || depositAmount <= 0) {
    throw createHttpError('Số tiền nạp phải là số nguyên lớn hơn 0 (VNĐ)', 400);
  }

  const txDate = value.date ? new Date(value.date) : new Date();
  assertNotFutureDate(txDate);

  const idempotencyKey =
    (value.idempotencyKey && String(value.idempotencyKey).trim()) ||
    (headerIdempotencyKey && String(headerIdempotencyKey).trim()) ||
    null;

  const db = getDb();
  const result = db
    .transaction(() => {
      if (idempotencyKey) {
        const dupTx = goalRepository.findTransactionByIdempotencyKey(userId, idempotencyKey);
        if (dupTx) {
          const existingGoal = goalRepository.getById(id, userId);
          const wallet = existingGoal
            ? walletRepository.findByIdForUser(existingGoal.walletId, userId)
            : null;
          return {
            goal: existingGoal,
            stats: existingGoal ? calculateGoalStats(existingGoal) : null,
            walletBalance: wallet ? wallet.balance : undefined,
            duplicated: true,
          };
        }
      }

      const freshGoal = goalRepository.getById(id, userId);
      if (!freshGoal) {
        throw createHttpError('Không tìm thấy mục tiêu tiết kiệm', 404);
      }

      if (
        freshGoal.status === 'completed' ||
        Math.round(Number(freshGoal.currentAmount || 0)) >=
          Math.round(Number(freshGoal.targetAmount || 0))
      ) {
        throw createHttpError(
          'Mục tiêu đã hoàn thành, không thể nạp thêm tiền. Bạn chỉ có thể rút tiền từ mục tiêu này.',
          400
        );
      }

      if (
        value.walletId !== undefined &&
        value.walletId !== null &&
        Number(value.walletId) !== Number(freshGoal.walletId)
      ) {
        throw createHttpError(
          `Chỉ có thể nạp tiền từ đúng ví liên kết "${freshGoal.walletName || `#${freshGoal.walletId}`}" của mục tiêu này.`,
          400
        );
      }

      const wallet = walletRepository.findByIdForUser(freshGoal.walletId, userId);
      walletRepository.assertWalletActive(wallet, 'nạp tiền vào mục tiêu tiết kiệm');

      // Atomic conditional debit ensures wallet balance never goes negative
      const updatedWallet = walletRepository.adjustBalance(
        freshGoal.walletId,
        -depositAmount,
        userId
      );

      // Atomic credit on goal
      const creditedGoal = goalRepository.adjustCurrentAmount(id, userId, depositAmount);

      goalRepository.createTransaction({
        goalId: id,
        userId,
        walletId: freshGoal.walletId,
        amount: depositAmount,
        type: 'deposit',
        note: value.note || null,
        date: txDate.toISOString(),
        idempotencyKey,
      });

      logActivity({
        userId,
        actionType: 'goal_deposit',
        entityType: 'goal',
        entityId: id,
        title: 'Thêm tiền vào mục tiêu tiết kiệm',
        details: `Mục tiêu: ${freshGoal.name} | Ví: ${wallet.name} | Số tiền: ${depositAmount}${value.note ? ' | Ghi chú: ' + value.note : ''}`,
        amount: depositAmount,
        occurredAt: txDate.toISOString(),
      });

      const stats = calculateGoalStats(creditedGoal);
      const newStatus = determineStatus(creditedGoal, stats);
      const finalGoal =
        newStatus !== creditedGoal.status
          ? goalRepository.update(id, userId, { status: newStatus })
          : creditedGoal;

      return {
        goal: finalGoal,
        stats: calculateGoalStats(finalGoal),
        walletBalance: updatedWallet.balance,
        duplicated: false,
      };
    })
    .immediate();

  if (!result.duplicated && result.goal) {
    checkGoalProgressNotifications(userId, result.goal, result.stats);
  }

  const finalGoal = result.goal;
  const finalStats = result.stats;
  const surplusAmount = Math.max(0, finalGoal.currentAmount - finalGoal.targetAmount);
  const message =
    finalGoal.currentAmount >= finalGoal.targetAmount
      ? `Đã hoàn thành mục tiêu "${finalGoal.name}"` +
        (surplusAmount > 0 ? `, dư ${surplusAmount.toLocaleString('vi-VN')}đ.` : '.')
      : `Đã nạp ${depositAmount.toLocaleString('vi-VN')}đ vào mục tiêu "${finalGoal.name}".`;

  return {
    ...finalGoal,
    stats: finalStats,
    walletBalance: result.walletBalance,
    message,
    surplusAmount,
  };
}

export function withdrawFunds(id, userId, transactionData, headerIdempotencyKey = null) {
  const { error, value } = goalTransactionSchema.validate(transactionData, {
    abortEarly: false,
    stripUnknown: true,
    convert: true,
  });
  if (error) {
    throw createHttpError(error.details[0].message, 400);
  }

  const withdrawAmount = Math.round(Number(value.amount));
  if (!Number.isInteger(withdrawAmount) || withdrawAmount <= 0) {
    throw createHttpError('Số tiền rút phải là số nguyên lớn hơn 0 (VNĐ)', 400);
  }

  const txDate = value.date ? new Date(value.date) : new Date();
  assertNotFutureDate(txDate);

  const idempotencyKey =
    (value.idempotencyKey && String(value.idempotencyKey).trim()) ||
    (headerIdempotencyKey && String(headerIdempotencyKey).trim()) ||
    null;

  const db = getDb();
  const result = db
    .transaction(() => {
      if (idempotencyKey) {
        const dupTx = goalRepository.findTransactionByIdempotencyKey(userId, idempotencyKey);
        if (dupTx) {
          const existingGoal = goalRepository.getById(id, userId);
          const wallet = existingGoal
            ? walletRepository.findByIdForUser(existingGoal.walletId, userId)
            : null;
          return {
            goal: existingGoal,
            stats: existingGoal ? calculateGoalStats(existingGoal) : null,
            walletBalance: wallet ? wallet.balance : undefined,
            duplicated: true,
          };
        }
      }

      const freshGoal = goalRepository.getById(id, userId);
      if (!freshGoal) {
        throw createHttpError('Không tìm thấy mục tiêu tiết kiệm', 404);
      }

      if (
        value.walletId !== undefined &&
        value.walletId !== null &&
        Number(value.walletId) !== Number(freshGoal.walletId)
      ) {
        throw createHttpError(
          `Chỉ có thể rút tiền về đúng ví liên kết "${freshGoal.walletName || `#${freshGoal.walletId}`}" của mục tiêu này.`,
          400
        );
      }

      const wallet = walletRepository.findByIdForUser(freshGoal.walletId, userId);
      walletRepository.assertWalletActive(wallet, 'nhận tiền rút từ mục tiêu tiết kiệm');

      // Atomic conditional debit ensures goal currentAmount never goes negative even under concurrency
      const debitedGoal = goalRepository.adjustCurrentAmount(id, userId, -withdrawAmount);
      const updatedWallet = walletRepository.adjustBalance(
        freshGoal.walletId,
        withdrawAmount,
        userId
      );

      goalRepository.createTransaction({
        goalId: id,
        userId,
        walletId: freshGoal.walletId,
        amount: withdrawAmount,
        type: 'withdraw',
        note: value.note || null,
        date: txDate.toISOString(),
        idempotencyKey,
      });

      logActivity({
        userId,
        actionType: 'goal_withdraw',
        entityType: 'goal',
        entityId: id,
        title: 'Rút tiền từ mục tiêu tiết kiệm',
        details: `Mục tiêu: ${freshGoal.name} | Ví: ${wallet.name} | Số tiền: ${withdrawAmount}${value.note ? ' | Ghi chú: ' + value.note : ''}`,
        amount: withdrawAmount,
        occurredAt: txDate.toISOString(),
      });

      const stats = calculateGoalStats(debitedGoal);
      const newStatus = determineStatus(debitedGoal, stats);
      const finalGoal =
        newStatus !== debitedGoal.status
          ? goalRepository.update(id, userId, { status: newStatus })
          : debitedGoal;

      return {
        goal: finalGoal,
        stats: calculateGoalStats(finalGoal),
        walletBalance: updatedWallet.balance,
        walletName: wallet.name,
        duplicated: false,
      };
    })
    .immediate();

  return {
    ...result.goal,
    stats: result.stats,
    walletBalance: result.walletBalance,
    message: `Đã rút ${withdrawAmount.toLocaleString('vi-VN')}đ từ mục tiêu "${result.goal.name}" về ví "${result.goal.walletName || ''}".`,
  };
}

export function getGoalTransactions(id, userId) {
  const goal = goalRepository.getById(id, userId);
  if (!goal) {
    throw createHttpError('Không tìm thấy mục tiêu tiết kiệm', 404);
  }

  return goalRepository.listTransactions(id, userId);
}

export function getDashboard(userId) {
  return goalRepository.getDashboard(userId);
}

export function getGoalAnalysis(userId) {
  return goalRepository.getGoalAnalysis(userId);
}

function calculateGoalStats(goal) {
  const progress =
    goal.targetAmount > 0 ? (goal.currentAmount / goal.targetAmount) * 100 : 0;

  const amountRemaining = Math.max(0, goal.targetAmount - goal.currentAmount);

  const now = new Date();
  const targetDate = new Date(goal.targetDate);
  const daysRemaining = Math.ceil((targetDate - now) / (1000 * 60 * 60 * 24));

  let dailyRequired = 0;
  let monthlyRequired = 0;

  if (daysRemaining > 0 && amountRemaining > 0) {
    dailyRequired = amountRemaining / daysRemaining;
    monthlyRequired = dailyRequired * 30;
  }

  return {
    progress: Math.min(progress, 100),
    amountRemaining,
    daysRemaining,
    dailyRequired,
    monthlyRequired,
  };
}

function determineStatus(goal, stats) {
  if (Number(goal.currentAmount) >= Number(goal.targetAmount) && Number(goal.targetAmount) > 0) {
    return 'completed';
  }

  if (stats.daysRemaining < 0) {
    return 'overdue';
  }

  return 'active';
}

function checkGoalProgressNotifications(userId, goal, stats) {
  const progress = stats.progress;
  const milestones = [100, 75, 50, 25];

  for (const milestone of milestones) {
    if (progress < milestone) continue;
    const db = getDb();
    if (milestone === 100) {
      const completionNotification = db
        .prepare(
          `SELECT id FROM notifications
           WHERE userId = ?
             AND type = 'savings_completed'
             AND message LIKE ?
           ORDER BY createdAt DESC LIMIT 1`
        )
        .get(userId, `%hoàn thành mục tiêu ${goal.name}%`);
      if (!completionNotification) {
        notificationService.createNotification({
          userId,
          type: 'savings_completed',
          title: 'Chúc mừng!',
          message: `Bạn đã hoàn thành mục tiêu ${goal.name} (đã đạt ${Math.round(progress)}%)!`,
        });
      }
      break;
    }

    const existingNotification = db
      .prepare(
        `SELECT id FROM notifications
         WHERE userId = ?
           AND type = 'savings_progress'
           AND message LIKE ?
         ORDER BY createdAt DESC LIMIT 1`
      )
      .get(userId, `%chạm mốc ${milestone}% của mục tiêu ${goal.name}%`);

    if (!existingNotification) {
      notificationService.createNotification({
        userId,
        type: 'savings_progress',
        title: 'Tiến độ mục tiêu',
        message: `Bạn đã chạm mốc ${milestone}% của mục tiêu ${goal.name} (đã đạt ${Math.round(progress)}%).`,
      });
    }
    break;
  }
}
