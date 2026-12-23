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

const GOAL_SELECT = `
  SELECT g.*,
         w.name AS walletName,
         w.balance AS walletBalance,
         w.status AS walletStatus,
         w.isDeleted AS walletIsDeleted
  FROM saving_goals g
  LEFT JOIN wallets w ON g.walletId = w.id
`;

export function listForUser(userId, status = null) {
  const db = getDb();
  let query = `
    ${GOAL_SELECT}
    WHERE g.userId = ? AND COALESCE(g.isDeleted, 0) = 0
  `;
  const params = [userId];

  if (status === 'active') {
    query += ` AND g.status IN ('active', 'overdue')`;
  } else if (status) {
    query += ` AND g.status = ?`;
    params.push(status);
  }

  query += ` ORDER BY g.targetDate ASC, g.id DESC`;

  return db.prepare(query).all(...params);
}

export function getById(id, userId) {
  return getDb()
    .prepare(
      `${GOAL_SELECT}
       WHERE g.id = ? AND g.userId = ? AND COALESCE(g.isDeleted, 0) = 0`
    )
    .get(id, userId);
}

export function findByIdempotencyKey(userId, idempotencyKey) {
  if (!idempotencyKey) return null;
  return getDb()
    .prepare(
      `${GOAL_SELECT}
       WHERE g.userId = ? AND g.idempotencyKey = ? AND COALESCE(g.isDeleted, 0) = 0`
    )
    .get(userId, idempotencyKey);
}

export function findByNormalizedName(userId, normalizedName, excludeId = null) {
  if (!normalizedName) return null;
  const db = getDb();
  if (excludeId != null) {
    return db
      .prepare(
        `${GOAL_SELECT}
         WHERE g.userId = ? AND g.normalizedName = ? AND COALESCE(g.isDeleted, 0) = 0 AND g.id != ?
         LIMIT 1`
      )
      .get(userId, normalizedName, Number(excludeId));
  }
  return db
    .prepare(
      `${GOAL_SELECT}
       WHERE g.userId = ? AND g.normalizedName = ? AND COALESCE(g.isDeleted, 0) = 0
       LIMIT 1`
    )
    .get(userId, normalizedName);
}

export function create(goal) {
  const db = getDb();
  const now = new Date().toISOString();
  const cleanName = cleanEntityName(goal.name);
  const normName = normalizeNameKey(cleanName);
  const result = db
    .prepare(
      `INSERT INTO saving_goals
         (userId, walletId, name, normalizedName, description, targetAmount, currentAmount, targetDate, status, isDeleted, idempotencyKey, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?)`
    )
    .run(
      Number(goal.userId),
      Number(goal.walletId),
      cleanName,
      normName,
      goal.description ? String(goal.description) : null,
      toIntVnd(goal.targetAmount),
      toIntVnd(goal.currentAmount || 0),
      String(goal.targetDate),
      String(goal.status || 'active'),
      goal.idempotencyKey || null,
      now,
      now
    );
  return getById(result.lastInsertRowid, goal.userId);
}

export function update(id, userId, updates) {
  const db = getDb();
  const fields = [];
  const values = [];

  if (updates.name !== undefined) {
    const cleanName = cleanEntityName(updates.name);
    fields.push('name = ?');
    values.push(cleanName);
    fields.push('normalizedName = ?');
    values.push(normalizeNameKey(cleanName));
  }
  if (updates.description !== undefined) {
    fields.push('description = ?');
    values.push(updates.description ? String(updates.description) : null);
  }
  if (updates.targetAmount !== undefined) {
    fields.push('targetAmount = ?');
    values.push(toIntVnd(updates.targetAmount));
  }
  if (updates.targetDate !== undefined) {
    fields.push('targetDate = ?');
    values.push(String(updates.targetDate));
  }
  if (updates.walletId !== undefined) {
    fields.push('walletId = ?');
    values.push(Number(updates.walletId));
  }
  if (updates.status !== undefined) {
    fields.push('status = ?');
    values.push(String(updates.status));
  }

  if (!fields.length) return getById(id, userId);

  fields.push('updatedAt = ?');
  values.push(new Date().toISOString());
  values.push(id, userId);

  db.prepare(
    `UPDATE saving_goals
     SET ${fields.join(', ')}
     WHERE id = ? AND userId = ? AND COALESCE(isDeleted, 0) = 0`
  ).run(...values);
  return getById(id, userId);
}

export function adjustCurrentAmount(id, userId, delta) {
  const db = getDb();
  const safeDelta = toIntVnd(delta);
  const now = new Date().toISOString();

  if (safeDelta < 0) {
    const r = db
      .prepare(
        `UPDATE saving_goals
         SET currentAmount = currentAmount + ?, updatedAt = ?
         WHERE id = ? AND userId = ? AND COALESCE(isDeleted, 0) = 0 AND (currentAmount + ?) >= 0`
      )
      .run(safeDelta, now, id, userId, safeDelta);

    if (r.changes === 0) {
      const existing = getById(id, userId);
      if (!existing) {
        const err = new Error('Không tìm thấy mục tiêu tiết kiệm');
        err.status = 404;
        throw err;
      }
      const err = new Error(
        `Mục tiêu "${existing.name}" chỉ còn ${Number(existing.currentAmount).toLocaleString('vi-VN')}đ, không đủ để rút ${Math.abs(safeDelta).toLocaleString('vi-VN')}đ.`
      );
      err.status = 400;
      throw err;
    }
    return getById(id, userId);
  }

  const r = db
    .prepare(
      `UPDATE saving_goals
       SET currentAmount = currentAmount + ?, updatedAt = ?
       WHERE id = ? AND userId = ? AND COALESCE(isDeleted, 0) = 0`
    )
    .run(safeDelta, now, id, userId);

  if (r.changes === 0) {
    const err = new Error('Không tìm thấy mục tiêu tiết kiệm');
    err.status = 404;
    throw err;
  }
  return getById(id, userId);
}

export function softDelete(id, userId) {
  const r = getDb()
    .prepare(
      `UPDATE saving_goals
       SET isDeleted = 1, updatedAt = ?
       WHERE id = ? AND userId = ? AND COALESCE(isDeleted, 0) = 0`
    )
    .run(new Date().toISOString(), id, userId);
  return r.changes > 0;
}

export function listTransactions(goalId, userId) {
  return getDb()
    .prepare(
      `SELECT t.*, w.name AS walletName
       FROM saving_transactions t
       LEFT JOIN wallets w ON t.walletId = w.id
       WHERE t.goalId = ? AND t.userId = ?
       ORDER BY t.date DESC, t.id DESC`
    )
    .all(goalId, userId);
}

export function findTransactionByIdempotencyKey(userId, idempotencyKey) {
  if (!idempotencyKey) return null;
  return getDb()
    .prepare(
      `SELECT t.*, w.name AS walletName
       FROM saving_transactions t
       LEFT JOIN wallets w ON t.walletId = w.id
       WHERE t.userId = ? AND t.idempotencyKey = ?`
    )
    .get(userId, idempotencyKey);
}

export function createTransaction(transaction) {
  const db = getDb();
  const result = db
    .prepare(
      `INSERT INTO saving_transactions (goalId, userId, walletId, amount, type, note, date, idempotencyKey)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      Number(transaction.goalId),
      Number(transaction.userId),
      Number(transaction.walletId),
      toIntVnd(transaction.amount),
      String(transaction.type),
      transaction.note ? String(transaction.note) : null,
      String(transaction.date || new Date().toISOString()),
      transaction.idempotencyKey || null
    );
  return db
    .prepare(
      `SELECT t.*, w.name AS walletName
       FROM saving_transactions t
       LEFT JOIN wallets w ON t.walletId = w.id
       WHERE t.id = ?`
    )
    .get(result.lastInsertRowid);
}

export function getDashboard(userId) {
  const goals = listForUser(userId);
  const totalGoals = goals.length;
  const completedGoals = goals.filter((g) => g.status === 'completed').length;
  const totalSavings = goals.reduce((sum, g) => sum + Number(g.currentAmount || 0), 0);
  const totalTarget = goals.reduce((sum, g) => sum + Number(g.targetAmount || 0), 0);
  const overallProgress = totalTarget > 0 ? (totalSavings / totalTarget) * 100 : 0;

  return {
    totalGoals,
    completedGoals,
    totalSavings,
    overallProgress,
  };
}

export function sumCurrentAmountByUser(userId) {
  const result = getDb()
    .prepare(
      `SELECT COALESCE(SUM(currentAmount), 0) AS total
       FROM saving_goals
       WHERE userId = ? AND COALESCE(isDeleted, 0) = 0`
    )
    .get(userId);
  return Math.round(Number(result?.total || 0));
}

export function getGoalAnalysis(userId) {
  const goals = listForUser(userId);
  const now = new Date();

  const analysis = goals.map((g) => {
    const targetDate = new Date(g.targetDate);
    const daysUntilTarget = Math.max(
      Math.ceil((targetDate - now) / (1000 * 60 * 60 * 24)),
      0
    );
    const daysSinceCreation = Math.max(
      Math.ceil((now - new Date(g.createdAt)) / (1000 * 60 * 60 * 24)),
      1
    );
    const remainingAmount = g.targetAmount - g.currentAmount;
    const dailySavingsRate = daysSinceCreation > 0 ? g.currentAmount / daysSinceCreation : 0;
    const requiredDailyRate = daysUntilTarget > 0 ? remainingAmount / daysUntilTarget : 0;
    const onTrack = dailySavingsRate >= requiredDailyRate || remainingAmount <= 0;

    let estimatedCompletionDate = null;
    if (dailySavingsRate > 0 && remainingAmount > 0) {
      const daysToComplete = Math.ceil(remainingAmount / dailySavingsRate);
      const estDate = new Date(now);
      estDate.setDate(estDate.getDate() + daysToComplete);
      estimatedCompletionDate = estDate.toISOString().split('T')[0];
    }

    const transactions = listTransactions(g.id, userId);
    const depositTransactions = transactions.filter((t) => t.type === 'deposit');
    const withdrawTransactions = transactions.filter((t) => t.type === 'withdraw');
    const totalDeposits = depositTransactions.reduce((sum, t) => sum + Number(t.amount || 0), 0);
    const totalWithdrawals = withdrawTransactions.reduce(
      (sum, t) => sum + Number(t.amount || 0),
      0
    );

    const historicalProgress = [];
    for (let i = 5; i >= 0; i--) {
      const monthDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthEnd = new Date(
        monthDate.getFullYear(),
        monthDate.getMonth() + 1,
        0,
        23,
        59,
        59,
        999
      );
      const monthStart = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);

      const cumulativeUpToMonth = transactions
        .filter((t) => new Date(t.date || t.createdAt) <= monthEnd)
        .reduce(
          (sum, t) => sum + (t.type === 'deposit' ? Number(t.amount || 0) : -Number(t.amount || 0)),
          0
        );

      const monthTransactions = transactions.filter((t) => {
        const tDate = new Date(t.date || t.createdAt);
        return tDate >= monthStart && tDate <= monthEnd;
      });
      const monthDeposits = monthTransactions
        .filter((t) => t.type === 'deposit')
        .reduce((sum, t) => sum + Number(t.amount || 0), 0);
      const monthWithdrawals = monthTransactions
        .filter((t) => t.type === 'withdraw')
        .reduce((sum, t) => sum + Number(t.amount || 0), 0);

      historicalProgress.push({
        month: monthDate.getMonth() + 1,
        year: monthDate.getFullYear(),
        label: `T${monthDate.getMonth() + 1}/${monthDate.getFullYear()}`,
        amount: Math.max(0, cumulativeUpToMonth),
        deposits: monthDeposits,
        withdrawals: monthWithdrawals,
      });
    }

    return {
      id: g.id,
      name: g.name,
      description: g.description || '',
      targetAmount: g.targetAmount,
      currentAmount: g.currentAmount,
      targetDate: g.targetDate,
      status: g.status,
      walletName: g.walletName,
      progress: g.targetAmount > 0 ? (g.currentAmount / g.targetAmount) * 100 : 0,
      remainingAmount,
      daysUntilTarget,
      daysSinceCreation,
      dailySavingsRate,
      requiredDailyRate,
      onTrack,
      estimatedCompletionDate,
      totalDeposits,
      totalWithdrawals,
      transactionCount: transactions.length,
      historicalProgress,
    };
  });

  const totalGoals = goals.length;
  const completedGoals = goals.filter((g) => g.status === 'completed').length;
  const activeGoals = goals.filter((g) => g.status === 'active').length;
  const offTrackGoals = analysis.filter((g) => !g.onTrack && g.status === 'active').length;
  const totalCurrentAmount = goals.reduce((sum, g) => sum + Number(g.currentAmount || 0), 0);
  const totalTargetAmount = goals.reduce((sum, g) => sum + Number(g.targetAmount || 0), 0);
  const overallProgress =
    totalTargetAmount > 0 ? (totalCurrentAmount / totalTargetAmount) * 100 : 0;

  const insights = [];
  if (offTrackGoals > 0) {
    insights.push({
      type: 'warning',
      message: `${offTrackGoals} mục tiêu đang chậm tiến độ. Cần tăng tốc độ tiết kiệm để đạt mục tiêu.`,
    });
  }
  if (completedGoals > 0) {
    insights.push({
      type: 'success',
      message: `Chúc mừng! Bạn đã hoàn thành ${completedGoals} mục tiêu.`,
    });
  }
  if (activeGoals > 0) {
    const avgProgress =
      analysis
        .filter((g) => g.status === 'active')
        .reduce((sum, g) => sum + g.progress, 0) / activeGoals;
    if (avgProgress > 50) {
      insights.push({
        type: 'info',
        message: `Tiến độ trung bình các mục tiêu đang tốt (${avgProgress.toFixed(0)}%). Tiếp tục duy trì!`,
      });
    }
  }

  const recommendations = analysis
    .filter((g) => g.status === 'active' && !g.onTrack)
    .sort(
      (a, b) =>
        b.requiredDailyRate - b.dailySavingsRate - (a.requiredDailyRate - a.dailySavingsRate)
    )
    .slice(0, 3)
    .map((g) => ({
      goalName: g.name,
      message: `Cần tăng tiết kiệm thêm ${formatVND(g.requiredDailyRate - g.dailySavingsRate)}/ngày để đạt mục tiêu`,
      priority: 'high',
    }));

  return {
    summary: {
      totalGoals,
      completedGoals,
      activeGoals,
      offTrackGoals,
      totalCurrentAmount,
      totalTargetAmount,
      overallProgress,
    },
    goals: analysis,
    insights,
    recommendations,
  };
}

function formatVND(amount) {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}
