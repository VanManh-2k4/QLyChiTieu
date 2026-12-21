import * as goalRepository from '../repositories/goalRepository.js';
import * as walletRepository from '../repositories/walletRepository.js';
import { goalCreateSchema, goalUpdateSchema, goalTransactionSchema } from '../utils/validators.js';
import { logActivity } from './historyService.js';
import { getDb } from '../database/db.js';
import * as notificationService from './notificationService.js';

export function listGoals(userId, status = null) {
  const goals = goalRepository.listForUser(userId, status);
  
  return goals.map(goal => {
    const stats = calculateGoalStats(goal);
    return {
      ...goal,
      stats
    };
  });
}

export function getGoalById(id, userId) {
  const goal = goalRepository.getById(id, userId);
  if (!goal) {
    throw new Error('Goal not found');
  }
  
  const stats = calculateGoalStats(goal);
  return {
    ...goal,
    stats
  };
}

export function createGoal(userId, goalData) {
  const { error, value } = goalCreateSchema.validate(goalData);
  if (error) {
    throw new Error(error.details[0].message);
  }
  
  const wallet = walletRepository.findByIdForUser(value.walletId, userId);
  walletRepository.assertWalletActive(wallet, 'tạo mục tiêu tiết kiệm mới');
  
  const goal = goalRepository.create({
    userId,
    ...value
  });
  
  const stats = calculateGoalStats(goal);
  
  logActivity({
    userId,
    actionType: 'goal_created',
    entityType: 'goal',
    entityId: goal.id,
    title: 'Tạo mục tiêu tiết kiệm',
    details: `Mục tiêu: ${goal.name} | Số tiền mục tiêu: ${value.targetAmount} | Ngày hoàn thành: ${value.targetDate}`,
  });
  
  return {
    ...goal,
    stats
  };
}

export function updateGoal(id, userId, updates) {
  const { error, value } = goalUpdateSchema.validate(updates);
  if (error) {
    throw new Error(error.details[0].message);
  }
  
  const goal = goalRepository.update(id, userId, value);
  if (!goal) {
    throw new Error('Goal not found');
  }
  
  const stats = calculateGoalStats(goal);
  const newStatus = determineStatus(goal, stats);
  if (newStatus !== goal.status) {
    goalRepository.update(id, userId, { status: newStatus });
  }
  
  const finalGoal = goalRepository.getById(id, userId);
  
  logActivity({
    userId,
    actionType: 'goal_updated',
    entityType: 'goal',
    entityId: id,
    title: 'Cập nhật mục tiêu tiết kiệm',
    details: `Mục tiêu: ${goal.name} | Thay đổi: ${Object.keys(value).join(', ')}`,
  });
  
  return {
    ...finalGoal,
    stats
  };
}

export function deleteGoal(id, userId) {
  const goal = goalRepository.getById(id, userId);
  if (!goal) {
    throw new Error('Goal not found');
  }
  
  const db = getDb();
  const run = db.transaction(() => {
    if (goal.currentAmount > 0) {
      const wallet = walletRepository.findByIdForUser(goal.walletId, userId);
      if (wallet) {
        walletRepository.adjustBalance(goal.walletId, Math.round(Number(goal.currentAmount)), userId);
      }
    }
    
    goalRepository.remove(id, userId);
  });
  run();
  
  logActivity({
    userId,
    actionType: 'goal_deleted',
    entityType: 'goal',
    entityId: id,
    title: 'Xóa mục tiêu tiết kiệm',
    details: `Mục tiêu: ${goal.name} | Số tiền mục tiêu: ${goal.targetAmount} | Hoàn về ví: ${goal.currentAmount}`,
    amount: goal.currentAmount,
  });
  
  return { message: 'Goal deleted successfully', refundedAmount: goal.currentAmount };
}

export function addFunds(id, userId, transactionData) {
  const { error, value } = goalTransactionSchema.validate(transactionData);
  if (error) {
    throw new Error(error.details[0].message);
  }
  
  const goal = goalRepository.getById(id, userId);
  if (!goal) {
    throw new Error('Goal not found');
  }
  
  const db = getDb();
  const result = db.transaction(() => {
    const freshGoal = goalRepository.getById(id, userId);
    if (!freshGoal) {
      const err = new Error('Goal not found');
      err.status = 404;
      throw err;
    }
    const wallet = walletRepository.findByIdForUser(freshGoal.walletId, userId);
    walletRepository.assertWalletActive(wallet, 'thực hiện giao dịch mục tiêu');

    const depositAmount = Math.round(Number(value.amount));
    // Atomic conditional debit ensures wallet balance never goes negative
    walletRepository.adjustBalance(freshGoal.walletId, -depositAmount, userId);

    const newAmount = Math.round(Number(freshGoal.currentAmount)) + depositAmount;
    goalRepository.updateCurrentAmount(id, userId, newAmount);

    goalRepository.createTransaction({
      goalId: id,
      userId,
      walletId: freshGoal.walletId,
      amount: depositAmount,
      type: 'deposit',
      note: value.note
    });

    logActivity({
      userId,
      actionType: 'goal_deposit',
      entityType: 'goal',
      entityId: id,
      title: 'Thêm tiền vào mục tiêu tiết kiệm',
      details: `Mục tiêu: ${freshGoal.name} | Số tiền: ${depositAmount}${value.note ? ' | Ghi chú: ' + value.note : ''}`,
      amount: depositAmount,
    });

    const updatedGoal = goalRepository.getById(id, userId);
    const stats = calculateGoalStats(updatedGoal);
    const newStatus = determineStatus(updatedGoal, stats);
    goalRepository.update(id, userId, { status: newStatus });

    return { wallet, goal: freshGoal, updatedGoal, stats };
  })();

  checkGoalProgressNotifications(userId, result.updatedGoal, result.stats);
  
  const finalGoal = goalRepository.getById(id, userId);
  const finalStats = calculateGoalStats(finalGoal);
  const surplusAmount = Math.max(0, finalGoal.currentAmount - finalGoal.targetAmount);
  const message = finalGoal.currentAmount >= finalGoal.targetAmount
    ? `Đã hoàn thành mục tiêu "${finalGoal.name}"` + (surplusAmount > 0 ? `, dư ${surplusAmount.toLocaleString('vi-VN')}đ.` : '.')
    : `Đã thêm ${value.amount.toLocaleString('vi-VN')}đ vào mục tiêu "${finalGoal.name}".`;

  return {
    ...finalGoal,
    stats: finalStats,
    message,
    surplusAmount,
  };
}

export function withdrawFunds(id, userId, transactionData) {
  const { error, value } = goalTransactionSchema.validate(transactionData);
  if (error) {
    throw new Error(error.details[0].message);
  }
  
  const goal = goalRepository.getById(id, userId);
  if (!goal) {
    throw new Error('Goal not found');
  }
  
  if (goal.currentAmount < value.amount) {
    throw new Error('Insufficient goal balance');
  }
  
  const db = getDb();
  const result = db.transaction(() => {
    const freshGoal = goalRepository.getById(id, userId);
    if (!freshGoal) {
      const err = new Error('Goal not found');
      err.status = 404;
      throw err;
    }
    const withdrawAmount = Math.round(Number(value.amount));
    if (Number(freshGoal.currentAmount) < withdrawAmount) {
      const err = new Error('Số dư mục tiêu không đủ để rút');
      err.status = 400;
      throw err;
    }
    const wallet = walletRepository.findByIdForUser(freshGoal.walletId, userId);
    walletRepository.assertWalletActive(wallet, 'thực hiện giao dịch mục tiêu');
    walletRepository.adjustBalance(freshGoal.walletId, withdrawAmount, userId);

    const newAmount = Math.round(Number(freshGoal.currentAmount)) - withdrawAmount;
    goalRepository.updateCurrentAmount(id, userId, newAmount);

    goalRepository.createTransaction({
      goalId: id,
      userId,
      walletId: freshGoal.walletId,
      amount: withdrawAmount,
      type: 'withdraw',
      note: value.note
    });

    logActivity({
      userId,
      actionType: 'goal_withdraw',
      entityType: 'goal',
      entityId: id,
      title: 'Rút tiền từ mục tiêu tiết kiệm',
      details: `Mục tiêu: ${freshGoal.name} | Số tiền: ${withdrawAmount}${value.note ? ' | Ghi chú: ' + value.note : ''}`,
      amount: withdrawAmount,
    });

    const updatedGoal = goalRepository.getById(id, userId);
    const stats = calculateGoalStats(updatedGoal);
    const newStatus = determineStatus(updatedGoal, stats);
    goalRepository.update(id, userId, { status: newStatus });

    return { wallet, goal: freshGoal, updatedGoal, stats };
  })();
  
  const finalGoal = goalRepository.getById(id, userId);
  const finalStats = calculateGoalStats(finalGoal);
  return {
    ...finalGoal,
    stats: finalStats
  };
}

export function getGoalTransactions(id, userId) {
  const goal = goalRepository.getById(id, userId);
  if (!goal) {
    throw new Error('Goal not found');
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
  const progress = goal.targetAmount > 0 
    ? (goal.currentAmount / goal.targetAmount) * 100 
    : 0;
  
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
    monthlyRequired
  };
}

function determineStatus(goal, stats) {
  if (goal.currentAmount >= goal.targetAmount && goal.targetAmount > 0) {
    return 'completed';
  }
  
  if (stats.daysRemaining < 0) {
    return 'overdue';
  }
  
  return 'active';
}

function checkGoalProgressNotifications(userId, goal, stats) {
  const progress = stats.progress;
  const milestones = [25, 50, 75, 100];
  
  for (const milestone of milestones) {
    const milestoneRange = milestone - 5;
    const justReachedMilestone = progress >= milestone && progress < milestone + 5;
    
    if (justReachedMilestone) {
      const db = getDb();
      const existingNotification = db.prepare(`
        SELECT * FROM notifications 
        WHERE userId = ? 
        AND type IN ('savings_progress', 'savings_completed')
        AND message LIKE ?
        ORDER BY createdAt DESC LIMIT 1
      `).get(userId, `%chạm mốc ${milestone}% của mục tiêu ${goal.name}%`);

      const completionNotification = milestone === 100 ? db.prepare(`
        SELECT * FROM notifications 
        WHERE userId = ? 
        AND type = 'savings_completed'
        AND message LIKE ?
        ORDER BY createdAt DESC LIMIT 1
      `).get(userId, `%hoàn thành mục tiêu ${goal.name}%`) : null;

      if (!existingNotification && !completionNotification) {
        if (milestone === 100) {
          notificationService.createNotification({
            userId,
            type: 'savings_completed',
            title: 'Chúc mừng!',
            message: `Bạn đã hoàn thành mục tiêu ${goal.name} (đã đạt ${Math.round(progress)}%)!`,
          });
        } else {
          notificationService.createNotification({
            userId,
            type: 'savings_progress',
            title: 'Tiến độ mục tiêu',
            message: `Bạn đã chạm mốc ${milestone}% của mục tiêu ${goal.name} (đã đạt ${Math.round(progress)}%).`,
          });
        }
      }
    }
  }
}
