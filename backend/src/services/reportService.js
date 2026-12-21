import * as transactionRepository from '../repositories/transactionRepository.js';
import * as categoryRepository from '../repositories/categoryRepository.js';
import * as budgetRepository from '../repositories/budgetRepository.js';

function isRealIncome(t) {
  return t.type === 'income' && String(t.categoryName || '').trim().toLowerCase() !== 'tiền hoàn';
}

function parseTransactionDate(value) {
  if (!value) return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  const str = String(value).trim();
  const localMatch = str.match(
    /^(\d{4})-(\d{2})-(\d{2})(?:[T\s](\d{2}):(\d{2})(?::(\d{2}))?)?$/
  );
  if (localMatch) {
    const [, y, m, d, hh = '0', mm = '0', ss = '0'] = localMatch;
    const parsed = new Date(
      Number(y),
      Number(m) - 1,
      Number(d),
      Number(hh),
      Number(mm),
      Number(ss)
    );
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  const parsed = new Date(str);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function getDateParts(value) {
  const date = parseTransactionDate(value);
  if (!date) return null;
  return {
    date,
    year: date.getFullYear(),
    month: date.getMonth() + 1,
    day: date.getDate(),
    dayOfWeek: date.getDay(),
  };
}

function getDaysInMonth(year, month) {
  return new Date(year, month, 0).getDate();
}

function getWeekNumber(dateValue) {
  const d = parseTransactionDate(dateValue);
  if (!d) return 0;
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + 4 - (d.getDay() || 7));
  const yearStart = new Date(d.getFullYear(), 0, 1);
  const weekNo = Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
  return weekNo;
}

function calculateLinearSlope(values) {
  const n = values.length;
  if (n < 2) return 0;
  const meanX = (n - 1) / 2;
  const meanY = values.reduce((sum, v) => sum + Number(v || 0), 0) / n;
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    const dx = i - meanX;
    num += dx * (Number(values[i] || 0) - meanY);
    den += dx * dx;
  }
  return den > 0 ? num / den : 0;
}

function getQuarter(month) {
  return Math.ceil(month / 3);
}

export function getWeeklyReport(userId, year, week) {
  const { rows } = transactionRepository.listForUser(userId, {}, { page: 1, limit: 10000 });
  const filtered = rows.filter((t) => {
    const parts = getDateParts(t.date);
    if (!parts) return false;
    const tWeek = getWeekNumber(parts.date);
    return t.type === 'expense' && parts.year === year && tWeek === week;
  });

  const total = filtered.reduce((sum, t) => sum + Number(t.amount), 0);
  
  const byCategory = {};
  filtered.forEach((t) => {
    if (!byCategory[t.categoryId]) {
      byCategory[t.categoryId] = { amount: 0, count: 0 };
    }
    byCategory[t.categoryId].amount += Number(t.amount);
    byCategory[t.categoryId].count += 1;
  });

  const categories = categoryRepository.listAll(userId);
  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));

  const categoryBreakdown = Object.entries(byCategory).map(([catId, data]) => ({
    categoryId: Number(catId),
    categoryName: categoryMap.get(Number(catId)) || 'Unknown',
    amount: data.amount,
    count: data.count,
    percentage: total > 0 ? (data.amount / total) * 100 : 0,
  }));

  return {
    period: { type: 'week', year, week },
    totalExpense: total,
    transactionCount: filtered.length,
    categoryBreakdown,
  };
}

export function getMonthlyReport(userId, year, month) {
  const { rows } = transactionRepository.listForUser(userId, {}, { page: 1, limit: 10000 });
  const filtered = rows.filter((t) => {
    const parts = getDateParts(t.date);
    return parts && t.type === 'expense' && parts.year === year && parts.month === month;
  });

  const totalExpense = filtered.reduce((sum, t) => sum + Number(t.amount), 0);
  
  const incomeFiltered = rows.filter((t) => {
    const parts = getDateParts(t.date);
    return parts && isRealIncome(t) && parts.year === year && parts.month === month;
  });
  const totalIncome = incomeFiltered.reduce((sum, t) => sum + Number(t.amount), 0);
  
  const savings = totalIncome - totalExpense;
  const savingsRate = totalIncome > 0 ? (savings / totalIncome) * 100 : 0;
  
  const byCategory = {};
  filtered.forEach((t) => {
    if (!byCategory[t.categoryId]) {
      byCategory[t.categoryId] = { amount: 0, count: 0 };
    }
    byCategory[t.categoryId].amount += Number(t.amount);
    byCategory[t.categoryId].count += 1;
  });

  const categories = categoryRepository.listAll(userId);
  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));

  const categoryBreakdown = Object.entries(byCategory).map(([catId, data]) => ({
    categoryId: Number(catId),
    categoryName: categoryMap.get(Number(catId)) || 'Unknown',
    amount: data.amount,
    count: data.count,
    percentage: totalExpense > 0 ? (data.amount / totalExpense) * 100 : 0,
  }));

  return {
    period: { type: 'month', year, month },
    totalExpense,
    totalIncome,
    savings,
    savingsRate,
    transactionCount: filtered.length,
    categoryBreakdown,
  };
}

export function getQuarterlyReport(userId, year, quarter) {
  const { rows } = transactionRepository.listForUser(userId, {}, { page: 1, limit: 10000 });
  const startMonth = (quarter - 1) * 3 + 1;
  const endMonth = quarter * 3;

  const filtered = rows.filter((t) => {
    const parts = getDateParts(t.date);
    return parts && t.type === 'expense' && parts.year === year && parts.month >= startMonth && parts.month <= endMonth;
  });

  const total = filtered.reduce((sum, t) => sum + Number(t.amount), 0);
  
  const byCategory = {};
  filtered.forEach((t) => {
    if (!byCategory[t.categoryId]) {
      byCategory[t.categoryId] = { amount: 0, count: 0 };
    }
    byCategory[t.categoryId].amount += Number(t.amount);
    byCategory[t.categoryId].count += 1;
  });

  const categories = categoryRepository.listAll(userId);
  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));

  const categoryBreakdown = Object.entries(byCategory).map(([catId, data]) => ({
    categoryId: Number(catId),
    categoryName: categoryMap.get(Number(catId)) || 'Unknown',
    amount: data.amount,
    count: data.count,
    percentage: total > 0 ? (data.amount / total) * 100 : 0,
  }));

  return {
    period: { type: 'quarter', year, quarter },
    totalExpense: total,
    transactionCount: filtered.length,
    categoryBreakdown,
  };
}

export function getYearlyReport(userId, year) {
  const { rows } = transactionRepository.listForUser(userId, {}, { page: 1, limit: 10000 });
  const filtered = rows.filter((t) => {
    const parts = getDateParts(t.date);
    return parts && t.type === 'expense' && parts.year === year;
  });

  const total = filtered.reduce((sum, t) => sum + Number(t.amount), 0);
  
  const byCategory = {};
  const byMonth = {};
  filtered.forEach((t) => {
    if (!byCategory[t.categoryId]) {
      byCategory[t.categoryId] = { amount: 0, count: 0 };
    }
    byCategory[t.categoryId].amount += Number(t.amount);
    byCategory[t.categoryId].count += 1;

    const parts = getDateParts(t.date);
    if (parts) {
      if (!byMonth[parts.month]) {
        byMonth[parts.month] = 0;
      }
      byMonth[parts.month] += Number(t.amount);
    }
  });

  const categories = categoryRepository.listAll(userId);
  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));

  const categoryBreakdown = Object.entries(byCategory).map(([catId, data]) => ({
    categoryId: Number(catId),
    categoryName: categoryMap.get(Number(catId)) || 'Unknown',
    amount: data.amount,
    count: data.count,
    percentage: total > 0 ? (data.amount / total) * 100 : 0,
  }));

  const monthlyBreakdown = Array.from({ length: 12 }, (_, i) => ({
    month: i + 1,
    amount: byMonth[i + 1] || 0,
  }));

  return {
    period: { type: 'year', year },
    totalExpense: total,
    transactionCount: filtered.length,
    categoryBreakdown,
    monthlyBreakdown,
  };
}

export function comparePeriods(userId, periodType, period1, period2) {
  let report1, report2;

  if (periodType === 'month') {
    report1 = getMonthlyReport(userId, period1.year, period1.month);
    report2 = getMonthlyReport(userId, period2.year, period2.month);
  } else if (periodType === 'quarter') {
    report1 = getQuarterlyReport(userId, period1.year, period1.quarter);
    report2 = getQuarterlyReport(userId, period2.year, period2.quarter);
  } else if (periodType === 'year') {
    report1 = getYearlyReport(userId, period1.year);
    report2 = getYearlyReport(userId, period2.year);
  }

  const expenseDiff = report2.totalExpense - report1.totalExpense;
  const expenseChangePercent = report1.totalExpense > 0 
    ? ((expenseDiff / report1.totalExpense) * 100).toFixed(2)
    : 0;

  const categoryComparison = report1.categoryBreakdown.map((cat1) => {
    const cat2 = report2.categoryBreakdown.find((c) => c.categoryId === cat1.categoryId);
    const diff = cat2 ? cat2.amount - cat1.amount : -cat1.amount;
    const changePercent = cat1.amount > 0 ? ((diff / cat1.amount) * 100).toFixed(2) : 0;
    return {
      categoryId: cat1.categoryId,
      categoryName: cat1.categoryName,
      amount1: cat1.amount,
      amount2: cat2 ? cat2.amount : 0,
      diff,
      changePercent: Number(changePercent),
    };
  });

  return {
    periodType,
    period1: report1.period,
    period2: report2.period,
    expense1: report1.totalExpense,
    expense2: report2.totalExpense,
    expenseDiff,
    expenseChangePercent: Number(expenseChangePercent),
    categoryComparison,
  };
}

export function analyzeTrends(userId, periodType, periods) {
  const { rows } = transactionRepository.listForUser(userId, {}, { page: 1, limit: 10000 });
  
  const reports = periods.map((p) => {
    let filtered;
    if (periodType === 'month') {
      filtered = rows.filter((t) => {
        const parts = getDateParts(t.date);
        return parts && parts.year === p.year && parts.month === p.month;
      });
    } else if (periodType === 'quarter') {
      const startMonth = (p.quarter - 1) * 3 + 1;
      const endMonth = p.quarter * 3;
      filtered = rows.filter((t) => {
        const parts = getDateParts(t.date);
        return parts && parts.year === p.year && parts.month >= startMonth && parts.month <= endMonth;
      });
    } else if (periodType === 'year') {
      filtered = rows.filter((t) => {
        const parts = getDateParts(t.date);
        return parts && parts.year === p.year;
      });
    }

    const income = filtered.filter(isRealIncome).reduce((sum, t) => sum + Number(t.amount), 0);
    const expense = filtered.filter((t) => t.type === 'expense').reduce((sum, t) => sum + Number(t.amount), 0);
    const savings = income - expense;
    const savingsRate = income > 0 ? ((savings / income) * 100) : 0;

    let totalBudget = 0;
    let budgetByCategory = {};

    const monthsToSum =
      periodType === 'month'
        ? [p.month]
        : periodType === 'quarter'
          ? [(p.quarter - 1) * 3 + 1, (p.quarter - 1) * 3 + 2, (p.quarter - 1) * 3 + 3]
          : Array.from({ length: 12 }, (_, idx) => idx + 1);

    monthsToSum.forEach((mNum) => {
      const budgets = budgetRepository.listByUserMonthYear(userId, mNum, p.year);
      budgets.forEach((b) => {
        totalBudget += Number(b.amount);
        budgetByCategory[b.categoryId] = (budgetByCategory[b.categoryId] || 0) + Number(b.amount);
      });
    });

    const byCategory = {};
    filtered.filter((t) => t.type === 'expense').forEach((t) => {
      if (!byCategory[t.categoryId]) {
        byCategory[t.categoryId] = { amount: 0, count: 0 };
      }
      byCategory[t.categoryId].amount += Number(t.amount);
      byCategory[t.categoryId].count += 1;
    });

    const categories = categoryRepository.listAll(userId);
    const categoryMap = new Map(categories.map((c) => [c.id, c.name]))

    const budgetedCategoryBreakdown = [];
    const nonBudgetedCategoryBreakdown = [];

    Object.entries(byCategory).forEach(([catId, data]) => {
      const budgetAmount = budgetByCategory[catId] || 0;

      if (budgetAmount > 0) {
        budgetedCategoryBreakdown.push({
          categoryId: Number(catId),
          categoryName: categoryMap.get(Number(catId)) || 'Unknown',
          amount: data.amount,
          count: data.count,
          percentage: expense > 0 ? (data.amount / expense) * 100 : 0,
          budget: budgetAmount,
          budgetUsed: (data.amount / budgetAmount) * 100,
          hasBudget: true,
        });
      } else {
        nonBudgetedCategoryBreakdown.push({
          categoryId: Number(catId),
          categoryName: categoryMap.get(Number(catId)) || 'Unknown',
          amount: data.amount,
          count: data.count,
          percentage: expense > 0 ? (data.amount / expense) * 100 : 0,
          budget: 0,
          budgetUsed: 0,
          hasBudget: false,
        });
      }
    });

    const categoryBreakdown = [...budgetedCategoryBreakdown, ...nonBudgetedCategoryBreakdown];

    const budgetedExpense = budgetedCategoryBreakdown.reduce((sum, c) => sum + c.amount, 0);

    return {
      period: p,
      income,
      expense,
      budgetedExpense,
      savings,
      savingsRate,
      transactionCount: filtered.length,
      totalBudget,
      budgetUsed: totalBudget > 0 ? (budgetedExpense / totalBudget) * 100 : 0,
      categoryBreakdown,
    };
  });

  const trendData = reports.map((r) => ({
    period: r.period,
    income: r.income,
    expense: r.expense,
    budgetedExpense: r.budgetedExpense,
    savings: r.savings,
    savingsRate: r.savingsRate,
    transactionCount: r.transactionCount,
    totalBudget: r.totalBudget,
    budgetUsed: r.budgetUsed,
  }));

  const totalExpenseChange = reports.length > 1
    ? reports[reports.length - 1].expense - reports[0].expense
    : 0;

  const totalIncomeChange = reports.length > 1
    ? reports[reports.length - 1].income - reports[0].income
    : 0;

  const avgExpense = reports.length > 0
    ? reports.reduce((sum, r) => sum + r.expense, 0) / reports.length
    : 0;

  const avgIncome = reports.length > 0
    ? reports.reduce((sum, r) => sum + r.income, 0) / reports.length
    : 0;

  const avgSavingsRate = reports.length > 0
    ? reports.reduce((sum, r) => sum + r.savingsRate, 0) / reports.length
    : 0;

  const expenseSlope = calculateLinearSlope(reports.map((r) => r.expense));
  const projectedSlopeChange = expenseSlope * Math.max(0, reports.length - 1);
  let trendDirection = 'stable';
  if (avgExpense > 0 && reports.length >= 2) {
    const relativeSlopeChange = projectedSlopeChange / avgExpense;
    if (relativeSlopeChange > 0.05) {
      trendDirection = 'increasing';
    } else if (relativeSlopeChange < -0.05) {
      trendDirection = 'decreasing';
    }
  }

  const yoyComparison = [];
  if (periodType === 'month' && reports.length > 0) {
    const lastPeriod = reports[reports.length - 1];
    const lastYear = lastPeriod.period.year - 1;
    const lastMonth = lastPeriod.period.month;
    
    const lastYearFiltered = rows.filter((t) => {
      const parts = getDateParts(t.date);
      return parts && parts.year === lastYear && parts.month === lastMonth;
    });
    
    const lastYearExpense = lastYearFiltered.filter((t) => t.type === 'expense').reduce((sum, t) => sum + Number(t.amount), 0);
    const lastYearIncome = lastYearFiltered.filter(isRealIncome).reduce((sum, t) => sum + Number(t.amount), 0);
    
    if (lastYearExpense > 0) {
      yoyComparison.push({
        period: `T${lastMonth}/${lastYear}`,
        expense: lastYearExpense,
        income: lastYearIncome,
        expenseChange: lastPeriod.expense - lastYearExpense,
        expenseChangePercent: ((lastPeriod.expense - lastYearExpense) / lastYearExpense) * 100,
        incomeChange: lastPeriod.income - lastYearIncome,
        incomeChangePercent: lastYearIncome > 0 ? ((lastPeriod.income - lastYearIncome) / lastYearIncome) * 100 : 0,
      });
    }
  }

  let healthScore = 0;
  const scoreFactors = [];
  const hasAnyTransactions = reports.some((r) => r.income > 0 || r.expense > 0);

  if (!hasAnyTransactions) {
    scoreFactors.push({ factor: 'Dữ liệu giao dịch', points: 0, reason: 'Chưa có giao dịch trong các kỳ phân tích' });
  } else {
    healthScore = 50;

    if (avgIncome <= 0) {
      healthScore -= 10;
      scoreFactors.push({ factor: 'Tỷ lệ tiết kiệm', points: -10, reason: 'Chưa có thu nhập' });
    } else if (avgSavingsRate >= 20) {
      healthScore += 30;
      scoreFactors.push({ factor: 'Tỷ lệ tiết kiệm', points: 30, reason: 'Tốt (≥20%)' });
    } else if (avgSavingsRate >= 10) {
      healthScore += 15;
      scoreFactors.push({ factor: 'Tỷ lệ tiết kiệm', points: 15, reason: 'Trung bình (10-19%)' });
    } else {
      healthScore -= 10;
      scoreFactors.push({ factor: 'Tỷ lệ tiết kiệm', points: -10, reason: 'Thấp (<10%)' });
    }

    if (trendDirection === 'decreasing') {
      healthScore += 20;
      scoreFactors.push({ factor: 'Xu hướng chi tiêu', points: 20, reason: 'Giảm' });
    } else if (trendDirection === 'stable') {
      healthScore += 10;
      scoreFactors.push({ factor: 'Xu hướng chi tiêu', points: 10, reason: 'Ổn định' });
    } else {
      healthScore -= 15;
      scoreFactors.push({ factor: 'Xu hướng chi tiêu', points: -15, reason: 'Tăng' });
    }

    const budgetedPeriods = reports.filter((r) => r.totalBudget > 0);
    if (budgetedPeriods.length === 0) {
      scoreFactors.push({ factor: 'Tuân thủ ngân sách', points: 0, reason: 'Chưa thiết lập ngân sách' });
    } else {
      const avgBudgetUsed =
        budgetedPeriods.reduce((sum, r) => sum + r.budgetUsed, 0) / budgetedPeriods.length;
      if (avgBudgetUsed <= 100) {
        healthScore += 20;
        scoreFactors.push({ factor: 'Tuân thủ ngân sách', points: 20, reason: 'Trong ngân sách' });
      } else if (avgBudgetUsed <= 110) {
        healthScore += 10;
        scoreFactors.push({ factor: 'Tuân thủ ngân sách', points: 10, reason: 'Vượt nhẹ (≤110%)' });
      } else {
        healthScore -= 20;
        scoreFactors.push({ factor: 'Tuân thủ ngân sách', points: -20, reason: 'Vượt nhiều (>110%)' });
      }
    }

    const incomeSlope = calculateLinearSlope(reports.map((r) => r.income));
    if (avgIncome <= 0) {
      scoreFactors.push({ factor: 'Ổn định thu nhập', points: 0, reason: 'Chưa có dữ liệu thu nhập' });
    } else if (incomeSlope >= 0) {
      healthScore += 10;
      scoreFactors.push({ factor: 'Ổn định thu nhập', points: 10, reason: 'Tăng hoặc ổn định' });
    } else {
      healthScore -= 5;
      scoreFactors.push({ factor: 'Ổn định thu nhập', points: -5, reason: 'Giảm' });
    }

    healthScore = Math.max(0, Math.min(100, healthScore));
  }

  const categoryTrends = {};
  reports.forEach((report) => {
    report.categoryBreakdown.forEach((cat) => {
      if (!categoryTrends[cat.categoryId]) {
        categoryTrends[cat.categoryId] = {
          categoryId: cat.categoryId,
          categoryName: cat.categoryName,
          amounts: [],
          percentages: [],
        };
      }
      categoryTrends[cat.categoryId].amounts.push(cat.amount);
      categoryTrends[cat.categoryId].percentages.push(cat.percentage);
    });
  });

  const categoryTrendAnalysis = Object.values(categoryTrends).map((cat) => {
    const firstAmount = cat.amounts[0] || 0;
    const lastAmount = cat.amounts[cat.amounts.length - 1] || 0;
    const change = lastAmount - firstAmount;
    const changePercent = firstAmount > 0 ? ((change / firstAmount) * 100).toFixed(2) : 0;
    const avgAmount = cat.amounts.reduce((sum, a) => sum + a, 0) / cat.amounts.length;
    const avgPercentage = cat.percentages.reduce((sum, p) => sum + p, 0) / cat.percentages.length;
    
    return {
      categoryId: cat.categoryId,
      categoryName: cat.categoryName,
      firstAmount,
      lastAmount,
      change,
      changePercent: Number(changePercent),
      avgAmount,
      avgPercentage,
      trend: change > 0 ? 'increasing' : change < 0 ? 'decreasing' : 'stable',
    };
  });

  const insights = [];
  
  if (reports.length >= 2) {
    const lastPeriod = reports[reports.length - 1];
    const prevPeriod = reports[reports.length - 2];
    
    if (prevPeriod.expense > 0 && lastPeriod.expense > prevPeriod.expense * 1.2) {
      insights.push(`Chi tiêu tăng ${((lastPeriod.expense / prevPeriod.expense - 1) * 100).toFixed(1)}% so với kỳ trước. Cần kiểm soát chi tiêu.`);
    } else if (prevPeriod.expense > 0 && lastPeriod.expense < prevPeriod.expense * 0.8) {
      insights.push(`Chi tiêu giảm ${((1 - lastPeriod.expense / prevPeriod.expense) * 100).toFixed(1)}% so với kỳ trước. Tuyệt vời!`);
    }

    if (lastPeriod.savingsRate < 10 && avgSavingsRate < 10) {
      insights.push('Tỷ lệ tiết kiệm thấp (dưới 10%). Nên cố gắng tiết kiệm ít nhất 20% thu nhập.');
    } else if (lastPeriod.savingsRate >= 20) {
      insights.push('Tỷ lệ tiết kiệm tốt! Tiếp tục duy trì thói quen tài chính lành mạnh.');
    }

    if (totalIncomeChange < 0) {
      insights.push('Thu nhập có xu hướng giảm. Cần xem xét các nguồn thu nhập và tìm cách tăng thu.');
    }
  }

  const increasingCategories = categoryTrendAnalysis
    .filter((cat) => cat.trend === 'increasing' && cat.changePercent > 20)
    .sort((a, b) => b.changePercent - a.changePercent)
    .slice(0, 3);

  if (increasingCategories.length > 0) {
    insights.push(`Danh mục tăng mạnh: ${increasingCategories.map((c) => c.categoryName).join(', ')}`);
  }

  const aggBudgetMap = new Map();
  reports.forEach((r) => {
    (r.categoryBreakdown || []).forEach((c) => {
      if (!c.hasBudget) return;
      const existing = aggBudgetMap.get(c.categoryId) || {
        categoryId: c.categoryId,
        categoryName: c.categoryName,
        budget: 0,
        amount: 0,
        count: 0,
        hasBudget: true,
      };
      existing.budget += Number(c.budget || 0);
      existing.amount += Number(c.amount || 0);
      existing.count += Number(c.count || 0);
      aggBudgetMap.set(c.categoryId, existing);
    });
  });

  const budgetCategoryBreakdown = Array.from(aggBudgetMap.values())
    .map((c) => {
      const percentUsed = c.budget > 0 ? (c.amount / c.budget) * 100 : 0;
      return {
        ...c,
        remaining: c.budget - c.amount,
        percentUsed,
        exceeded: c.amount > c.budget,
      };
    })
    .sort((a, b) => b.percentUsed - a.percentUsed);

  const aggTotalBudget = budgetCategoryBreakdown.reduce((s, c) => s + c.budget, 0);
  const aggTotalSpent = budgetCategoryBreakdown.reduce((s, c) => s + c.amount, 0);
  const budgetSummary = {
    categoryBreakdown: budgetCategoryBreakdown,
    compliantCount: budgetCategoryBreakdown.filter((c) => !c.exceeded).length,
    exceededCount: budgetCategoryBreakdown.filter((c) => c.exceeded).length,
    totalBudget: aggTotalBudget,
    totalSpent: aggTotalSpent,
    overallPercentUsed: aggTotalBudget > 0 ? (aggTotalSpent / aggTotalBudget) * 100 : 0,
  };

  return {
    periodType,
    trendData,
    totalExpenseChange,
    totalIncomeChange,
    avgExpense,
    avgIncome,
    avgSavingsRate,
    trendDirection,
    categoryTrendAnalysis,
    insights,
    yoyComparison,
    healthScore,
    scoreFactors,
    budgetSummary,
  };
}

function analyzePreviousMonth(userId, currentPeriod) {
  try {
    const prevMonth = currentPeriod.month === 1 ? 12 : currentPeriod.month - 1;
    const prevYear = currentPeriod.month === 1 ? currentPeriod.year - 1 : currentPeriod.year;
    
    const currentReport = getMonthlyReport(userId, currentPeriod.year, currentPeriod.month);
    const prevReport = getMonthlyReport(userId, prevYear, prevMonth);
    
    if (!currentReport || !prevReport) {
      return null;
    }
    
    const expenseChange = prevReport.totalExpense > 0 
      ? ((currentReport.totalExpense - prevReport.totalExpense) / prevReport.totalExpense) * 100 
      : 0;
    
    const savingsRateChange = prevReport.savingsRate !== null && currentReport.savingsRate !== null
      ? currentReport.savingsRate - prevReport.savingsRate
      : 0;
    
    const categoryChanges = {};
    if (currentReport.categoryBreakdown && prevReport.categoryBreakdown) {
      currentReport.categoryBreakdown.forEach(cat => {
        const prevCat = prevReport.categoryBreakdown.find(c => c.categoryId === cat.categoryId);
        if (prevCat) {
          const change = prevCat.amount > 0 
            ? ((cat.amount - prevCat.amount) / prevCat.amount) * 100 
            : 0;
          categoryChanges[cat.categoryId] = {
            categoryName: cat.categoryName,
            currentAmount: cat.amount,
            prevAmount: prevCat.amount,
            changePercent: change,
            trend: change > 20 ? 'increasing' : change < -15 ? 'decreasing' : 'stable'
          };
        }
      });
    }
    
    return {
      expenseChange,
      savingsRateChange,
      categoryChanges,
      currentExpense: currentReport.totalExpense,
      prevExpense: prevReport.totalExpense,
      currentSavingsRate: currentReport.savingsRate,
      prevSavingsRate: prevReport.savingsRate
    };
  } catch (error) {
    console.error('Error in analyzePreviousMonth:', error);
    return null;
  }
}

function analyzeSpendingHabits(userId, period) {
  try {
    const { rows } = transactionRepository.listForUser(userId, {}, { page: 1, limit: 10000 });
    const daysInMonth = getDaysInMonth(period.year, period.month);

    const filtered = rows.filter((t) => {
      const parts = getDateParts(t.date);
      return parts && t.type === 'expense' && parts.year === period.year && parts.month === period.month;
    });

    const dayOccurrences = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
    for (let dayNum = 1; dayNum <= daysInMonth; dayNum++) {
      const dow = new Date(period.year, period.month - 1, dayNum).getDay();
      dayOccurrences[dow] += 1;
    }

    const spendingByDayOfWeek = { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] };
    filtered.forEach((t) => {
      const parts = getDateParts(t.date);
      if (parts) {
        spendingByDayOfWeek[parts.dayOfWeek].push(Number(t.amount));
      }
    });

    const avgByDayOfWeek = {};
    const totalByDayOfWeek = {};
    const countByDayOfWeek = {};
    Object.keys(spendingByDayOfWeek).forEach((day) => {
      const amounts = spendingByDayOfWeek[day];
      const total = amounts.length > 0 ? amounts.reduce((sum, a) => sum + a, 0) : 0;
      const occurrences = dayOccurrences[day] || 0;
      avgByDayOfWeek[day] = occurrences > 0 ? total / occurrences : 0;
      totalByDayOfWeek[day] = total;
      countByDayOfWeek[day] = amounts.length;
    });

    const weekendDays = [0, 6];
    const weekdayDays = [1, 2, 3, 4, 5];

    const weekendSpending = weekendDays.reduce((sum, day) => sum + totalByDayOfWeek[day], 0);
    const weekdaySpending = weekdayDays.reduce((sum, day) => sum + totalByDayOfWeek[day], 0);
    const weekendDayCount = weekendDays.reduce((sum, day) => sum + dayOccurrences[day], 0);
    const weekdayDayCount = weekdayDays.reduce((sum, day) => sum + dayOccurrences[day], 0);

    const weekendAvg = weekendDayCount > 0 ? weekendSpending / weekendDayCount : 0;
    const weekdayAvg = weekdayDayCount > 0 ? weekdaySpending / weekdayDayCount : 0;
    const totalSpending = weekendSpending + weekdaySpending;
    const overallDailyAvg = daysInMonth > 0 ? totalSpending / daysInMonth : 0;

    const peakDayKey = Object.keys(avgByDayOfWeek).reduce(
      (max, d) => (avgByDayOfWeek[d] > avgByDayOfWeek[max] ? d : max),
      '0'
    );
    const dayLabels = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];

    const totalWeeks = Math.ceil(daysInMonth / 7);
    const spendingByWeek = {};
    const daysByWeek = {};
    for (let w = 1; w <= totalWeeks; w++) {
      spendingByWeek[w] = [];
      daysByWeek[w] = w < totalWeeks ? 7 : daysInMonth - 7 * (totalWeeks - 1);
    }

    filtered.forEach((t) => {
      const parts = getDateParts(t.date);
      if (!parts) return;
      const week = Math.ceil(parts.day / 7);
      if (spendingByWeek[week]) {
        spendingByWeek[week].push(Number(t.amount));
      }
    });

    const avgByWeek = {};
    const totalByWeek = {};
    const countByWeek = {};
    Object.keys(spendingByWeek).forEach((week) => {
      const amounts = spendingByWeek[week];
      const total = amounts.length > 0 ? amounts.reduce((sum, a) => sum + a, 0) : 0;
      const weekDays = daysByWeek[week] || 7;
      avgByWeek[week] = weekDays > 0 ? total / weekDays : 0;
      totalByWeek[week] = total;
      countByWeek[week] = amounts.length;
    });

    const weekKeys = Object.keys(totalByWeek);
    const highestWeek = weekKeys.reduce(
      (max, week) => (avgByWeek[week] > avgByWeek[max] ? week : max),
      weekKeys[0] || '1'
    );
    const highestWeekTotal = totalByWeek[highestWeek] || 0;
    const highestWeekAvg = avgByWeek[highestWeek] || 0;
    const highestWeekDays = daysByWeek[highestWeek] || 7;

    const otherDaysCount = Math.max(0, daysInMonth - highestWeekDays);
    const otherWeeksTotal = Math.max(0, totalSpending - highestWeekTotal);
    const otherWeeksDailyAvg = otherDaysCount > 0 ? otherWeeksTotal / otherDaysCount : 0;

    return {
      avgByDayOfWeek,
      totalByDayOfWeek,
      countByDayOfWeek,
      dayOccurrences,
      weekendAvg,
      weekdayAvg,
      overallDailyAvg,
      weekendDayCount,
      weekdayDayCount,
      weekendToWeekdayRatio: weekdayAvg > 0 ? weekendAvg / weekdayAvg : 0,
      peakDayOfWeek: totalSpending > 0 ? { day: Number(peakDayKey), label: dayLabels[Number(peakDayKey)], dailyAvg: avgByDayOfWeek[peakDayKey] } : null,
      avgByWeek,
      totalByWeek,
      countByWeek,
      daysByWeek,
      highestWeek: highestWeekTotal > 0 ? highestWeek : null,
      highestWeekTotal,
      highestWeekAvg,
      highestWeekDays,
      otherWeeksDailyAvg,
      totalTransactions: filtered.length,
    };
  } catch (error) {
    console.error('Error in analyzeSpendingHabits:', error);
    return null;
  }
}

function calculateSavingsPotential(userId, period, habits) {
  try {
    const { rows } = transactionRepository.listForUser(userId, {}, { page: 1, limit: 10000 });
    
    const filtered = rows.filter((t) => {
      const parts = getDateParts(t.date);
      return parts && t.type === 'expense' && parts.year === period.year && parts.month === period.month;
    });
    
    const categories = categoryRepository.listAll(userId).filter(c => c.type === 'expense');
    const categoryMap = new Map(categories.map(c => [c.id, c]));
    
    const discretionaryCategoryNames = ['Ăn uống ngoài', 'Giải trí', 'Mua sắm', 'Du lịch', 'Cà phê', 'Rạp phim'];
    const discretionaryCategories = categories.filter(c => discretionaryCategoryNames.includes(c.name));
    const discretionaryCategoryIds = new Set(discretionaryCategories.map(c => c.id));
    
    const discretionarySpending = filtered
      .filter(t => discretionaryCategoryIds.has(t.categoryId))
      .reduce((sum, t) => sum + Number(t.amount), 0);
    
    const fixedCategoryNames = ['Tiền nhà', 'Điện nước', 'Internet', 'Bảo hiểm', 'Học phí'];
    const fixedCategories = categories.filter(c => fixedCategoryNames.includes(c.name));
    const fixedCategoryIds = new Set(fixedCategories.map(c => c.id));
    
    const fixedSpending = filtered
      .filter(t => fixedCategoryIds.has(t.categoryId))
      .reduce((sum, t) => sum + Number(t.amount), 0);
    
    const totalExpense = filtered.reduce((sum, t) => sum + Number(t.amount), 0);
    const flexibleSpending = totalExpense - fixedSpending;
    
    const discretionarySavingsPotential = discretionarySpending * 0.3;
    const weekendDayCount = habits?.weekendDayCount || 8;
    const weekendSavingsPotential =
      habits && habits.weekendAvg > habits.weekdayAvg
        ? (habits.weekendAvg - habits.weekdayAvg) * weekendDayCount * 0.2
        : 0;
    
    const totalSavingsPotential = discretionarySavingsPotential + weekendSavingsPotential;
    
    return {
      totalExpense,
      fixedSpending,
      discretionarySpending,
      flexibleSpending,
      discretionarySavingsPotential,
      weekendSavingsPotential,
      totalSavingsPotential,
      discretionaryRatio: totalExpense > 0 ? (discretionarySpending / totalExpense) * 100 : 0,
      fixedRatio: totalExpense > 0 ? (fixedSpending / totalExpense) * 100 : 0,
      flexibleRatio: totalExpense > 0 ? (flexibleSpending / totalExpense) * 100 : 0
    };
  } catch (error) {
    console.error('Error in calculateSavingsPotential:', error);
    return null;
  }
}

function buildHistoricalCategoryBaseline(allRows, periodType, period) {
  const priorPeriods = [];
  if (periodType === 'month') {
    for (let i = 1; i <= 6; i++) {
      const d = new Date(period.year, period.month - 1 - i, 1);
      priorPeriods.push({ year: d.getFullYear(), month: d.getMonth() + 1, label: `T${d.getMonth() + 1}/${d.getFullYear()}` });
    }
  } else if (periodType === 'quarter') {
    for (let i = 1; i <= 4; i++) {
      const totalQ = period.year * 4 + (period.quarter - 1) - i;
      const qYear = Math.floor(totalQ / 4);
      const qNum = ((totalQ % 4) + 4) % 4 + 1;
      priorPeriods.push({ year: qYear, quarter: qNum, label: `Q${qNum}/${qYear}` });
    }
  } else {
    for (let i = 1; i <= 3; i++) {
      priorPeriods.push({ year: period.year - i, label: `${period.year - i}` });
    }
  }

  const byCategory = new Map();
  const periodIncomes = [];

  priorPeriods.forEach((p, idx) => {
    const periodRows = allRows.filter((t) => {
      const parts = getDateParts(t.date);
      if (!parts) return false;
      if (periodType === 'month') return parts.year === p.year && parts.month === p.month;
      if (periodType === 'quarter') {
        const startMonth = (p.quarter - 1) * 3 + 1;
        return parts.year === p.year && parts.month >= startMonth && parts.month <= startMonth + 2;
      }
      return parts.year === p.year;
    });

    const incomeSum = periodRows.filter(isRealIncome).reduce((sum, t) => sum + Number(t.amount), 0);
    if (incomeSum > 0) periodIncomes.push(incomeSum);

    const periodCatTotals = {};
    periodRows
      .filter((t) => t.type === 'expense')
      .forEach((t) => {
        if (!periodCatTotals[t.categoryId]) {
          periodCatTotals[t.categoryId] = { amount: 0, count: 0 };
        }
        periodCatTotals[t.categoryId].amount += Number(t.amount);
        periodCatTotals[t.categoryId].count += 1;
      });

    Object.entries(periodCatTotals).forEach(([catIdStr, data]) => {
      const catId = Number(catIdStr);
      if (!byCategory.has(catId)) {
        byCategory.set(catId, {
          periodsWithSpending: 0,
          totalAmount: 0,
          totalTxCount: 0,
          prevPeriodAmount: 0,
          labels: [],
        });
      }
      const entry = byCategory.get(catId);
      entry.periodsWithSpending += 1;
      entry.totalAmount += data.amount;
      entry.totalTxCount += data.count;
      entry.labels.push(p.label);
      if (idx === 0) entry.prevPeriodAmount = data.amount;
    });
  });

  byCategory.forEach((entry) => {
    entry.avgPeriodAmount =
      entry.periodsWithSpending > 0 ? entry.totalAmount / entry.periodsWithSpending : 0;
    entry.avgTxAmount = entry.totalTxCount > 0 ? entry.totalAmount / entry.totalTxCount : 0;
  });

  const avgIncome =
    periodIncomes.length > 0
      ? periodIncomes.reduce((sum, val) => sum + val, 0) / periodIncomes.length
      : 0;

  return { byCategory, avgIncome };
}

function formatRelatedTransactions(txs, categoryMap, limit = 10) {
  return [...txs]
    .sort((a, b) => Number(b.amount) - Number(a.amount))
    .slice(0, limit)
    .map((t) => ({
      id: t.id,
      amount: Number(t.amount),
      note: t.note || t.description || '',
      date: t.date,
      categoryId: t.categoryId,
      categoryName: categoryMap.get(t.categoryId)?.name || 'Unknown',
    }));
}

function detectRecurringExpenses(allRows, period, categoryMap) {
  const windowStart = new Date(period.year, period.month - 7, 1);
  const periodEnd = new Date(period.year, period.month, 0, 23, 59, 59);
  const essentialCategoryNames = new Set([
    'tiền nhà',
    'thuê nhà',
    'điện nước',
    'tiền điện',
    'tiền nước',
    'internet',
    'bảo hiểm',
    'học phí',
  ]);

  const byKey = new Map();
  allRows.forEach((t) => {
    if (t.type !== 'expense') return;
    const parts = getDateParts(t.date);
    if (!parts || parts.date < windowStart || parts.date > periodEnd) return;

    const catInfo = categoryMap.get(t.categoryId);
    if (!catInfo) return;
    if (essentialCategoryNames.has(String(catInfo.name || '').trim().toLowerCase())) return;

    const rawNote = String(t.note || t.description || '').trim();
    const normalizedNote = rawNote.toLowerCase().replace(/\s+/g, ' ');
    if (normalizedNote.length < 3) return;

    const key = `${t.categoryId}::${normalizedNote}`;
    if (!byKey.has(key)) {
      byKey.set(key, {
        categoryId: t.categoryId,
        categoryName: catInfo.name,
        note: rawNote,
        txs: [],
        months: new Set(),
      });
    }
    const group = byKey.get(key);
    group.txs.push({ ...t, parsedDate: parts.date });
    group.months.add(`${parts.year}-${parts.month}`);
  });

  const recurring = [];
  byKey.forEach((group) => {
    if (group.months.size < 2) return;
    const sorted = [...group.txs].sort((a, b) => a.parsedDate - b.parsedDate);
    if (sorted.length < 2) return;

    const amounts = sorted.map((t) => Number(t.amount));
    const minAmt = Math.min(...amounts);
    const maxAmt = Math.max(...amounts);
    const amountConsistency = maxAmt > 0 ? minAmt / maxAmt : 0;
    if (amountConsistency < 0.8) return;

    const intervals = [];
    for (let i = 1; i < sorted.length; i++) {
      const diffDays = Math.round((sorted[i].parsedDate - sorted[i - 1].parsedDate) / 86400000);
      intervals.push(diffDays);
    }
    if (intervals.length === 0) return;

    const avgInterval = intervals.reduce((s, v) => s + v, 0) / intervals.length;
    if (avgInterval < 5) return;

    const variance =
      intervals.reduce((s, v) => s + Math.pow(v - avgInterval, 2), 0) / intervals.length;
    const stdDev = Math.sqrt(variance);
    const intervalConsistency = avgInterval > 0 ? stdDev / avgInterval : 1;

    const isStrongTwoPointMonthly =
      sorted.length === 2 && avgInterval >= 25 && avgInterval <= 35 && amountConsistency >= 0.9;
    if (sorted.length < 3 && !isStrongTwoPointMonthly) return;
    if (intervalConsistency > 0.25) return;

    const daysSinceLast = Math.round((periodEnd - sorted[sorted.length - 1].parsedDate) / 86400000);
    if (daysSinceLast > Math.max(45, avgInterval * 1.5)) return;

    let cycleType = 'regular';
    let cycleDescription = `định kỳ (${Math.round(avgInterval)} ngày)`;
    if (avgInterval >= 25 && avgInterval <= 35) {
      cycleType = 'monthly';
      cycleDescription = 'hàng tháng';
    } else if (avgInterval >= 6 && avgInterval <= 8) {
      cycleType = 'weekly';
      cycleDescription = 'hàng tuần';
    } else if (avgInterval >= 85 && avgInterval <= 95) {
      cycleType = 'quarterly';
      cycleDescription = 'hàng quý';
    }

    const avgAmount = amounts.reduce((s, v) => s + v, 0) / amounts.length;
    const totalAmount = amounts.reduce((s, v) => s + v, 0);
    const monthlyEquivalent = avgInterval > 0 ? avgAmount * (30 / avgInterval) : avgAmount;

    recurring.push({
      type: 'subscription',
      suggestionKind: 'savings',
      priority: cycleType === 'monthly' || cycleType === 'weekly' ? 'medium' : 'low',
      categoryId: group.categoryId,
      categoryName: group.categoryName,
      note: group.note,
      count: sorted.length,
      distinctMonths: group.months.size,
      avgAmount,
      totalAmount,
      cycleType,
      cycleDescription,
      currentAmount: avgAmount,
      baselineAmount: 0,
      baselineLabel: `Chu kỳ ${cycleDescription}`,
      potentialSavings: monthlyEquivalent,
      countsTowardTotal: false,
      overlapNote: 'Khoản chi định kỳ tùy chọn rà soát — không cộng trùng vào tổng.',
      formula: `${formatVND(avgAmount)}/lần × chu kỳ ${Math.round(avgInterval)} ngày ≈ ${formatVND(monthlyEquivalent)}/tháng`,
      basis: `Phát hiện ${sorted.length} lần lặp lại qua ${group.months.size} tháng (độ đều số tiền ${(amountConsistency * 100).toFixed(0)}%)`,
      reason: `Khoản chi "${group.note}" lặp lại ${cycleDescription} trong "${group.categoryName}". Nếu không còn sử dụng thường xuyên, hủy bỏ sẽ tiết kiệm ${formatVND(monthlyEquivalent)}/tháng.`,
      suggestion: `Phát hiện khoản chi định kỳ ${cycleDescription}: "${group.note}" (${sorted.length} lần, TB ${formatVND(avgAmount)}/lần). Rà soát hủy bỏ nếu không cần thiết.`,
      action: 'review_subscription',
      actionLabel: 'Xem giao dịch định kỳ',
      relatedTransactions: formatRelatedTransactions(sorted, categoryMap),
    });
  });

  return recurring.sort((a, b) => b.potentialSavings - a.potentialSavings);
}

export function suggestSavings(userId, periodType, period) {
  let report;
  if (periodType === 'month') {
    report = getMonthlyReport(userId, period.year, period.month);
  } else if (periodType === 'quarter') {
    report = getQuarterlyReport(userId, period.year, period.quarter);
  } else if (periodType === 'year') {
    report = getYearlyReport(userId, period.year);
  }

  const categories = categoryRepository.listAll(userId).filter((c) => c.type === 'expense');
  const categoryMap = new Map(categories.map((c) => [c.id, c]));

  const allTransactions = transactionRepository.listForUser(userId, {}, { page: 1, limit: 10000 });
  const { byCategory: historicalByCategory, avgIncome } = buildHistoricalCategoryBaseline(
    allTransactions.rows,
    periodType,
    period
  );

  const currentPeriodTransactions = allTransactions.rows.filter((t) => {
    const parts = getDateParts(t.date);
    if (!parts || t.type !== 'expense') return false;
    if (periodType === 'month') {
      return parts.year === period.year && parts.month === period.month;
    } else if (periodType === 'quarter') {
      const startMonth = (period.quarter - 1) * 3 + 1;
      const endMonth = period.quarter * 3;
      return parts.year === period.year && parts.month >= startMonth && parts.month <= endMonth;
    } else if (periodType === 'year') {
      return parts.year === period.year;
    }
    return false;
  });

  const txByCategory = new Map();
  currentPeriodTransactions.forEach((t) => {
    if (!txByCategory.has(t.categoryId)) txByCategory.set(t.categoryId, []);
    txByCategory.get(t.categoryId).push(t);
  });

  const highSpendingThreshold =
    avgIncome > 0 ? avgIncome * 0.15 : report.totalExpense * 0.2;

  const suggestions = [];

  let previousMonthAnalysis = null;
  let spendingHabits = null;
  let savingsPotential = null;

  if (periodType === 'month') {
    try {
      previousMonthAnalysis = analyzePreviousMonth(userId, period);
      spendingHabits = analyzeSpendingHabits(userId, period);
      savingsPotential = calculateSavingsPotential(userId, period, spendingHabits);

      if (
        spendingHabits &&
        spendingHabits.weekdayAvg > 0 &&
        spendingHabits.weekendToWeekdayRatio > 1.5
      ) {
        const excess = Math.max(
          0,
          (spendingHabits.weekendAvg - spendingHabits.weekdayAvg) * spendingHabits.weekendDayCount
        );
        const weekendTxs = currentPeriodTransactions.filter((t) => {
          const parts = getDateParts(t.date);
          return parts && (parts.dayOfWeek === 0 || parts.dayOfWeek === 6);
        });
        if (excess > 0) {
          suggestions.push({
            type: 'weekend_spending_high',
            suggestionKind: 'savings',
            priority: 'medium',
            currentAmount: spendingHabits.weekendAvg * spendingHabits.weekendDayCount,
            baselineAmount: spendingHabits.weekdayAvg * spendingHabits.weekendDayCount,
            baselineLabel: `Mức ngày thường (${spendingHabits.weekendDayCount} ngày)`,
            potentialSavings: excess,
            countsTowardTotal: false,
            formula: `(${formatVND(spendingHabits.weekendAvg)} − ${formatVND(spendingHabits.weekdayAvg)}) × ${spendingHabits.weekendDayCount} ngày cuối tuần = ${formatVND(excess)}`,
            basis: `Dữ liệu thực tế ${spendingHabits.weekendDayCount} ngày cuối tuần và ${spendingHabits.weekdayDayCount} ngày thường trong T${period.month}/${period.year}`,
            reason: `Chi tiêu bình quân mỗi ngày cuối tuần cao gấp ${spendingHabits.weekendToWeekdayRatio.toFixed(1)} lần ngày thường.`,
            suggestion: `Chi tiêu cuối tuần cao gấp ${spendingHabits.weekendToWeekdayRatio.toFixed(1)} lần ngày thường. Nếu đưa mức chi cuối tuần về ngang ngày thường, bạn tiết kiệm được ${formatVND(excess)}.`,
            action: 'review_transactions',
            actionLabel: 'Xem giao dịch cuối tuần',
            relatedTransactions: formatRelatedTransactions(weekendTxs, categoryMap),
          });
        }
      }

      if (spendingHabits && spendingHabits.highestWeek) {
        const totalOtherDays = Object.entries(spendingHabits.avgByWeek || {})
          .filter(([w]) => w !== spendingHabits.highestWeek)
          .reduce((sum, [w]) => {
            const days =
              Number(w) === 5
                ? getDaysInMonth(period.year, period.month) - 28
                : 7;
            return sum + Math.max(0, days);
          }, 0);
        const totalOtherSpent = Object.entries(spendingHabits.totalByWeek || {})
          .filter(([w]) => w !== spendingHabits.highestWeek)
          .reduce((sum, [, val]) => sum + Number(val || 0), 0);
        const otherWeeksDailyAvg = totalOtherDays > 0 ? totalOtherSpent / totalOtherDays : 0;

        if (
          otherWeeksDailyAvg > 0 &&
          spendingHabits.highestWeekAvg > otherWeeksDailyAvg * 1.5
        ) {
          const excess = Math.max(
            0,
            (spendingHabits.highestWeekAvg - otherWeeksDailyAvg) *
              (spendingHabits.highestWeekDays || 7)
          );
          const peakWeekTxs = currentPeriodTransactions.filter((t) => {
            const parts = getDateParts(t.date);
            return parts && String(Math.ceil(parts.day / 7)) === String(spendingHabits.highestWeek);
          });
          if (excess > 0) {
            suggestions.push({
              type: 'high_spending_week',
              suggestionKind: 'savings',
              priority: 'medium',
              currentAmount: spendingHabits.highestWeekTotal,
              baselineAmount: otherWeeksDailyAvg * (spendingHabits.highestWeekDays || 7),
              baselineLabel: `TB các tuần còn lại (${spendingHabits.highestWeekDays} ngày)`,
              potentialSavings: excess,
              countsTowardTotal: false,
              formula: `(${formatVND(spendingHabits.highestWeekAvg)} − ${formatVND(otherWeeksDailyAvg)}) × ${spendingHabits.highestWeekDays} ngày = ${formatVND(excess)}`,
              basis: `So sánh tuần ${spendingHabits.highestWeek} (${spendingHabits.highestWeekDays} ngày) với mức bình quân ngày của các tuần còn lại`,
              reason: `Tuần ${spendingHabits.highestWeek} có mức chi trung bình ${formatVND(spendingHabits.highestWeekAvg)}/ngày, cao hơn ${(spendingHabits.highestWeekAvg / otherWeeksDailyAvg).toFixed(1)} lần so với các tuần khác.`,
              suggestion: `Tuần ${spendingHabits.highestWeek} có chi tiêu trung bình ngày cao nhất (${formatVND(spendingHabits.highestWeekAvg)}/ngày). Đưa về mức trung bình các tuần khác giúp tiết kiệm ${formatVND(excess)}.`,
              action: 'review_transactions',
              actionLabel: 'Xem giao dịch tuần này',
              relatedTransactions: formatRelatedTransactions(peakWeekTxs, categoryMap),
            });
          }
        }
      }
    } catch (error) {
      console.error('Error in habit analysis:', error);
    }
  }

  const budgetMap = new Map();
  if (periodType === 'month') {
    const budgets = budgetRepository.listByUserMonthYear(userId, period.month, period.year);
    budgets.forEach((b) => budgetMap.set(b.categoryId, b));

    report.categoryBreakdown.forEach((cat) => {
      const budget = budgetMap.get(cat.categoryId);
      if (budget && cat.amount > Number(budget.amount)) {
        const budgetAmt = Number(budget.amount);
        const overspent = cat.amount - budgetAmt;
        suggestions.push({
          type: 'budget_exceeded',
          suggestionKind: 'savings',
          priority: 'high',
          categoryId: cat.categoryId,
          categoryName: cat.categoryName,
          budget: budgetAmt,
          spent: cat.amount,
          currentAmount: cat.amount,
          baselineAmount: budgetAmt,
          baselineLabel: 'Ngân sách tháng',
          overspent,
          potentialSavings: overspent,
          countsTowardTotal: true,
          formula: `${formatVND(cat.amount)} − ${formatVND(budgetAmt)} = ${formatVND(overspent)}`,
          basis: `Ngân sách tháng ${period.month}/${period.year} đã thiết lập cho "${cat.categoryName}"`,
          reason: `Chi tiêu thực tế đã vượt ${((overspent / budgetAmt) * 100).toFixed(1)}% so với hạn mức ngân sách bạn đặt ra.`,
          suggestion: `Danh mục "${cat.categoryName}" đã vượt ngân sách ${formatVND(overspent)}. Kiểm soát về đúng ngân sách giúp tiết kiệm ${formatVND(overspent)}.`,
          action: 'adjust_budget',
          actionLabel: 'Điều chỉnh ngân sách',
          relatedTransactions: formatRelatedTransactions(
            txByCategory.get(cat.categoryId) || [],
            categoryMap
          ),
        });
      }
    });

    const budgetOptimizationSuggestions = {};
    for (let i = 0; i < 6; i++) {
      const prevDate = new Date(period.year, period.month - 1 - i, 1);
      const prevYear = prevDate.getFullYear();
      const prevMonth = prevDate.getMonth() + 1;

      const prevBudgets = budgetRepository.listByUserMonthYear(userId, prevMonth, prevYear);
      if (!prevBudgets || prevBudgets.length === 0) continue;

      const prevFiltered = allTransactions.rows.filter((t) => {
        const parts = getDateParts(t.date);
        return parts && t.type === 'expense' && parts.year === prevYear && parts.month === prevMonth;
      });

      const spentByCategory = {};
      prevFiltered.forEach((t) => {
        spentByCategory[t.categoryId] = (spentByCategory[t.categoryId] || 0) + Number(t.amount);
      });

      prevBudgets.forEach((prevBudget) => {
        const catId = prevBudget.categoryId;
        const budgetAmount = Number(prevBudget.amount);
        const spentAmount = spentByCategory[catId] || 0;

        if (!budgetOptimizationSuggestions[catId]) {
          budgetOptimizationSuggestions[catId] = {
            categoryId: Number(catId),
            categoryName: categoryMap.get(Number(catId))?.name || 'Unknown',
            budgetedMonths: 0,
            overspentMonths: 0,
            underutilizedMonths: 0,
            totalBudget: 0,
            totalSpent: 0,
          };
        }

        const opt = budgetOptimizationSuggestions[catId];
        opt.budgetedMonths += 1;
        if (spentAmount > budgetAmount) {
          opt.overspentMonths += 1;
        } else if (budgetAmount > 0 && spentAmount < budgetAmount * 0.5) {
          opt.underutilizedMonths += 1;
        }
        opt.totalBudget += budgetAmount;
        opt.totalSpent += spentAmount;
      });
    }

    Object.values(budgetOptimizationSuggestions).forEach((opt) => {
      if (opt.budgetedMonths < 2) return;
      const thresholdMonths = Math.max(2, Math.ceil(opt.budgetedMonths * 0.6));
      const avgBudget = opt.totalBudget / opt.budgetedMonths;
      const avgSpent = opt.totalSpent / opt.budgetedMonths;

      if (opt.overspentMonths >= thresholdMonths) {
        const avgOverspend = Math.max(0, avgSpent - avgBudget);
        suggestions.push({
          type: 'budget_increase',
          suggestionKind: 'budget_adjustment',
          priority: 'medium',
          categoryId: opt.categoryId,
          categoryName: opt.categoryName,
          currentAmount: avgSpent,
          baselineAmount: avgBudget,
          baselineLabel: `Ngân sách TB (${opt.budgetedMonths} tháng)`,
          potentialSavings: 0,
          countsTowardTotal: false,
          formula: `TB chi ${formatVND(avgSpent)} − TB ngân sách ${formatVND(avgBudget)} = +${formatVND(avgOverspend)}/tháng`,
          basis: `Lịch sử ${opt.budgetedMonths} tháng có thiết lập ngân sách cho "${opt.categoryName}"`,
          reason: `Vượt ngân sách ${opt.overspentMonths}/${opt.budgetedMonths} tháng cho thấy hạn mức hiện tại chưa sát nhu cầu thực tế. Đây là đề xuất điều chỉnh kế hoạch, không tính vào tiền tiết kiệm.`,
          suggestion: `Danh mục "${opt.categoryName}" thường xuyên vượt ngân sách (${opt.overspentMonths}/${opt.budgetedMonths} tháng). Nên tăng ngân sách thêm ${formatVND(avgOverspend)}.`,
          action: 'adjust_budget',
          actionLabel: 'Điều chỉnh ngân sách',
          relatedTransactions: formatRelatedTransactions(
            txByCategory.get(opt.categoryId) || [],
            categoryMap
          ),
        });
      }

      if (opt.underutilizedMonths >= thresholdMonths && opt.overspentMonths === 0) {
        const avgUnderutilized = Math.max(0, avgBudget - avgSpent);
        suggestions.push({
          type: 'budget_decrease',
          suggestionKind: 'budget_adjustment',
          priority: 'low',
          categoryId: opt.categoryId,
          categoryName: opt.categoryName,
          currentAmount: avgSpent,
          baselineAmount: avgBudget,
          baselineLabel: `Ngân sách TB (${opt.budgetedMonths} tháng)`,
          potentialSavings: 0,
          countsTowardTotal: false,
          formula: `TB ngân sách ${formatVND(avgBudget)} − TB chi ${formatVND(avgSpent)} = dư ${formatVND(avgUnderutilized)}/tháng`,
          basis: `Lịch sử ${opt.budgetedMonths} tháng có thiết lập ngân sách cho "${opt.categoryName}"`,
          reason: `Dư hơn 50% ngân sách trong ${opt.underutilizedMonths}/${opt.budgetedMonths} tháng. Thu gọn hạn mức giúp phân bổ vốn hiệu quả hơn (không phải khoản cắt giảm chi tiêu thực tế).`,
          suggestion: `Danh mục "${opt.categoryName}" thường xuyên dư ngân sách (${opt.underutilizedMonths}/${opt.budgetedMonths} tháng). Có thể giảm hạn mức ${formatVND(avgUnderutilized)} để phân bổ cho mục khác.`,
          action: 'adjust_budget',
          actionLabel: 'Điều chỉnh ngân sách',
          relatedTransactions: formatRelatedTransactions(
            txByCategory.get(opt.categoryId) || [],
            categoryMap
          ),
        });
      }
    });

    report.categoryBreakdown.forEach((cat) => {
      if (!budgetMap.has(cat.categoryId) && highSpendingThreshold > 0 && cat.amount > highSpendingThreshold) {
        suggestions.push({
          type: 'no_budget',
          suggestionKind: 'budget_adjustment',
          priority: 'medium',
          categoryId: cat.categoryId,
          categoryName: cat.categoryName,
          currentAmount: cat.amount,
          baselineAmount: highSpendingThreshold,
          baselineLabel: avgIncome > 0 ? 'Ngưỡng 15% thu nhập TB' : 'Ngưỡng 20% tổng chi',
          potentialSavings: 0,
          countsTowardTotal: false,
          formula: `Chi thực tế ${formatVND(cat.amount)} > ngưỡng ${formatVND(highSpendingThreshold)}`,
          basis: `Chưa có ngân sách trong T${period.month}/${period.year} cho "${cat.categoryName}"`,
          reason: `Danh mục chiếm tỷ trọng lớn nhưng chưa có hạn mức kiểm soát. Tạo ngân sách giúp theo dõi tốt hơn (chưa tính là tiền tiết kiệm).`,
          suggestion: `Danh mục "${cat.categoryName}" chưa có ngân sách nhưng đã chi ${formatVND(cat.amount)}. Nên thiết lập hạn mức để kiểm soát.`,
          action: 'create_budget',
          actionLabel: 'Tạo ngân sách',
          relatedTransactions: formatRelatedTransactions(
            txByCategory.get(cat.categoryId) || [],
            categoryMap
          ),
        });
      }
    });
  }

  report.categoryBreakdown.forEach((cat) => {
    const categoryInfo = categoryMap.get(cat.categoryId);
    if (!categoryInfo) return;

    const baseline = historicalByCategory.get(cat.categoryId);
    const catTxs = txByCategory.get(cat.categoryId) || [];

    if (baseline && baseline.periodsWithSpending >= 2 && baseline.avgPeriodAmount > 0) {
      const changePercent =
        ((cat.amount - baseline.avgPeriodAmount) / baseline.avgPeriodAmount) * 100;

      if (cat.amount > baseline.avgPeriodAmount * 1.15) {
        const excess = Math.min(cat.amount, cat.amount - baseline.avgPeriodAmount);
        suggestions.push({
          type: 'trend_increasing',
          suggestionKind: 'savings',
          priority: changePercent >= 35 ? 'high' : 'medium',
          categoryId: cat.categoryId,
          categoryName: cat.categoryName,
          changePercent,
          currentAmount: cat.amount,
          baselineAmount: baseline.avgPeriodAmount,
          baselineLabel: `TB ${baseline.periodsWithSpending} kỳ trước`,
          prevAmount: baseline.prevPeriodAmount,
          potentialSavings: excess,
          countsTowardTotal: true,
          formula: `${formatVND(cat.amount)} − ${formatVND(baseline.avgPeriodAmount)} = ${formatVND(excess)}`,
          basis: `Lịch sử ${baseline.periodsWithSpending} kỳ trước (${baseline.labels.slice(0, 4).join(', ')}) của "${cat.categoryName}"`,
          reason: `Chi tiêu kỳ này tăng ${changePercent.toFixed(1)}% so với mức trung bình lịch sử ${formatVND(baseline.avgPeriodAmount)} của bạn.`,
          suggestion: `Danh mục "${cat.categoryName}" tăng ${changePercent.toFixed(1)}% so với mức trung bình ${baseline.periodsWithSpending} kỳ trước. Đưa về mức trung bình giúp tiết kiệm ${formatVND(excess)}.`,
          action: 'review_category',
          actionLabel: 'Xem chi tiết danh mục',
          relatedTransactions: formatRelatedTransactions(catTxs, categoryMap),
        });
      } else if (changePercent <= -15) {
        suggestions.push({
          type: 'trend_decreasing',
          suggestionKind: 'positive',
          priority: 'low',
          categoryId: cat.categoryId,
          categoryName: cat.categoryName,
          changePercent,
          currentAmount: cat.amount,
          baselineAmount: baseline.avgPeriodAmount,
          baselineLabel: `TB ${baseline.periodsWithSpending} kỳ trước`,
          potentialSavings: 0,
          countsTowardTotal: false,
          formula: `${formatVND(cat.amount)} − ${formatVND(baseline.avgPeriodAmount)} = ${formatVND(cat.amount - baseline.avgPeriodAmount)}`,
          basis: `Lịch sử ${baseline.periodsWithSpending} kỳ trước của "${cat.categoryName}"`,
          reason: `Bạn đang kiểm soát danh mục này tốt hơn ${Math.abs(changePercent).toFixed(1)}% so với trung bình lịch sử.`,
          suggestion: `Tuyệt vời! Danh mục "${cat.categoryName}" đã giảm ${Math.abs(changePercent).toFixed(1)}% so với mức trung bình trước đây.`,
          action: null,
          actionLabel: null,
          relatedTransactions: formatRelatedTransactions(catTxs, categoryMap),
        });
      }
    }

    if (catTxs.length >= 3) {
      const sortedAmounts = catTxs.map((t) => Number(t.amount)).sort((a, b) => a - b);
      const normalSlice = sortedAmounts.slice(0, -1);
      const normalAvg =
        normalSlice.reduce((sum, val) => sum + val, 0) / normalSlice.length;
      const variance =
        normalSlice.reduce((sum, val) => sum + Math.pow(val - normalAvg, 2), 0) /
        normalSlice.length;
      const stdDev = Math.sqrt(variance);
      const threshold = Math.max(normalAvg * 2.5, normalAvg + 2 * stdDev);

      const outliers = catTxs.filter((t) => Number(t.amount) > threshold && normalAvg > 0);
      if (outliers.length > 0) {
        const totalOutlierAmount = outliers.reduce((sum, t) => sum + Number(t.amount), 0);
        const excessOverNormal = Math.min(
          cat.amount,
          outliers.reduce((sum, t) => sum + Math.max(0, Number(t.amount) - normalAvg), 0)
        );
        if (excessOverNormal > 0) {
          suggestions.push({
            type: 'outlier',
            suggestionKind: 'savings',
            priority: 'high',
            categoryId: cat.categoryId,
            categoryName: cat.categoryName,
            outlierCount: outliers.length,
            totalOutlierAmount,
            avgOutlierAmount: totalOutlierAmount / outliers.length,
            currentAmount: totalOutlierAmount,
            baselineAmount: normalAvg * outliers.length,
            baselineLabel: `Mức bình thường (${outliers.length} GD)`,
            potentialSavings: excessOverNormal,
            countsTowardTotal: true,
            formula: `Tổng phần vượt mức TB (${formatVND(normalAvg)}/GD) = ${formatVND(excessOverNormal)}`,
            basis: `Phân tích ${catTxs.length} giao dịch của "${cat.categoryName}" trong kỳ`,
            reason: `Có ${outliers.length} giao dịch lớn hơn ngưỡng ${formatVND(threshold)} (gấp ≥2.5 lần mức thông thường của danh mục).`,
            suggestion: `Phát hiện ${outliers.length} giao dịch đột biến trong "${cat.categoryName}" (vượt mức bình quân ${formatVND(normalAvg)}/giao dịch). Phần chi vượt mức là ${formatVND(excessOverNormal)}.`,
            action: 'review_transactions',
            actionLabel: 'Xem giao dịch đột biến',
            relatedTransactions: formatRelatedTransactions(outliers, categoryMap),
          });
        }
      }
    }
  });

  const priorityOrder = { high: 0, medium: 1, low: 2 };
  const sortSuggestions = (arr) =>
    [...arr].sort((a, b) => {
      const pDiff = (priorityOrder[a.priority] ?? 3) - (priorityOrder[b.priority] ?? 3);
      if (pDiff !== 0) return pDiff;
      return (b.potentialSavings || 0) - (a.potentialSavings || 0);
    });

  const savingsRaw = sortSuggestions(
    suggestions.filter((s) => s.suggestionKind === 'savings' && s.potentialSavings > 0)
  );
  const budgetAdjustments = sortSuggestions(
    suggestions.filter((s) => s.suggestionKind === 'budget_adjustment')
  );
  const positiveSuggestions = suggestions.filter((s) => s.suggestionKind === 'positive');

  const seenCategories = new Set();
  const dedupedCategorySavings = [];
  const habitSavings = [];

  for (const s of savingsRaw) {
    if (s.categoryId != null) {
      if (!seenCategories.has(s.categoryId)) {
        seenCategories.add(s.categoryId);
        dedupedCategorySavings.push({ ...s, countsTowardTotal: true });
      }
    } else {
      habitSavings.push({ ...s });
    }
  }

  const categorySavingsSum = dedupedCategorySavings.reduce(
    (sum, s) => sum + s.potentialSavings,
    0
  );

  const resolvedHabitSavings = habitSavings
    .sort((a, b) => b.potentialSavings - a.potentialSavings)
    .map((s, idx) => {
      if (categorySavingsSum > 0) {
        return {
          ...s,
          countsTowardTotal: false,
          overlapNote: 'Góc nhìn theo thời gian — không cộng trùng với gợi ý theo danh mục.',
        };
      }
      if (idx === 0) {
        return { ...s, countsTowardTotal: true };
      }
      return {
        ...s,
        countsTowardTotal: false,
        overlapNote: 'Không cộng trùng với gợi ý thói quen chính.',
      };
    });

  const recurringExpenses =
    periodType === 'month'
      ? detectRecurringExpenses(allTransactions.rows, period, categoryMap)
      : [];

  const actionableSavings = sortSuggestions([
    ...dedupedCategorySavings,
    ...resolvedHabitSavings,
    ...recurringExpenses.slice(0, 2),
  ]).slice(0, 8);

  const rawTotalSavings = actionableSavings
    .filter((s) => s.countsTowardTotal)
    .reduce((sum, s) => sum + s.potentialSavings, 0);
  const totalPotentialSavings = Math.min(report.totalExpense, rawTotalSavings);

  const finalSuggestions = [
    ...actionableSavings,
    ...budgetAdjustments.slice(0, 4),
    ...positiveSuggestions.slice(0, 2),
  ];

  const insights = [];
  if (totalPotentialSavings > 0) {
    const savingsPercentage =
      report.totalExpense > 0
        ? ((totalPotentialSavings / report.totalExpense) * 100).toFixed(2)
        : 0;
    insights.push({
      type: 'info',
      message: `Có thể tiết kiệm thực tế ${formatVND(totalPotentialSavings)} (${savingsPercentage}% tổng chi tiêu, đã loại trừ trùng lặp) dựa trên lịch sử và ngân sách của bạn.`,
    });
  }

  const highPriorityCount = actionableSavings.filter((s) => s.priority === 'high').length;
  if (highPriorityCount > 0) {
    insights.push({
      type: 'warning',
      message: `${highPriorityCount} gợi ý tiết kiệm ưu tiên cao cần chú ý ngay.`,
    });
  }

  if (budgetAdjustments.length > 0) {
    insights.push({
      type: 'info',
      message: `${budgetAdjustments.length} đề xuất điều chỉnh hạn mức ngân sách được tách riêng khỏi khoản tiết kiệm thực tế.`,
    });
  }

  return {
    period: report.period,
    totalExpense: report.totalExpense,
    totalIncome: report.totalIncome || 0,
    savings: report.savings || 0,
    savingsRate: report.savingsRate || 0,
    suggestions: finalSuggestions,
    budgetAdjustments,
    recurringExpenses,
    totalPotentialSavings,
    savingsPercentage:
      report.totalExpense > 0
        ? ((totalPotentialSavings / report.totalExpense) * 100).toFixed(2)
        : 0,
    insights,
    spendingHabits,
    savingsPotential,
    previousMonthAnalysis,
  };
}

export function compareWithBudget(userId, year, month) {
  const { rows } = transactionRepository.listForUser(userId, {}, { page: 1, limit: 10000 });
  const filtered = rows.filter((t) => {
    const parts = getDateParts(t.date);
    return parts && t.type === 'expense' && parts.year === year && parts.month === month;
  });

  const totalExpense = filtered.reduce((sum, t) => sum + Number(t.amount), 0);

  const byCategory = {};
  filtered.forEach((t) => {
    if (!byCategory[t.categoryId]) {
      byCategory[t.categoryId] = { amount: 0, count: 0 };
    }
    byCategory[t.categoryId].amount += Number(t.amount);
    byCategory[t.categoryId].count += 1;
  });

  const categories = categoryRepository.listAll(userId).filter((c) => c.type === 'expense');
  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));

  const budgets = budgetRepository.listByUserMonthYear(userId, month, year);
  const budgetMap = new Map(budgets.map((b) => [b.categoryId, b]));

  const budgetedCategoryBreakdown = [];
  const nonBudgetedCategoryBreakdown = [];

  Object.entries(byCategory).forEach(([catId, data]) => {
    const budget = budgetMap.get(Number(catId));
    const budgetAmount = budget ? Number(budget.amount) : 0;
    
    if (budget && budgetAmount > 0) {
      const remaining = budgetAmount - data.amount;
      const percentUsed = budgetAmount > 0 ? (data.amount / budgetAmount) * 100 : 0;
      budgetedCategoryBreakdown.push({
        categoryId: Number(catId),
        categoryName: categoryMap.get(Number(catId)) || 'Unknown',
        amount: data.amount,
        count: data.count,
        budget: budgetAmount,
        remaining,
        percentUsed,
        exceeded: data.amount > budgetAmount,
        hasBudget: true,
      });
    } else {
      nonBudgetedCategoryBreakdown.push({
        categoryId: Number(catId),
        categoryName: categoryMap.get(Number(catId)) || 'Unknown',
        amount: data.amount,
        count: data.count,
        budget: 0,
        remaining: 0,
        percentUsed: 0,
        exceeded: false,
        hasBudget: false,
      });
    }
  });

  const categoryBreakdown = [...budgetedCategoryBreakdown, ...nonBudgetedCategoryBreakdown];

  const totalBudget = budgets.reduce((sum, b) => sum + Number(b.amount), 0);
  const budgetedExpense = budgetedCategoryBreakdown.reduce((sum, c) => sum + c.amount, 0);
  const totalRemaining = totalBudget - budgetedExpense;
  const totalPercentUsed = totalBudget > 0 ? (budgetedExpense / totalBudget) * 100 : 0;

  let healthScore = 0;
  const scoreFactors = [];
  const exceededCategories = categoryBreakdown.filter((c) => c.exceeded).length;
  const totalBudgetedCategories = budgets.length;

  if (totalBudget <= 0 || totalBudgetedCategories === 0) {
    scoreFactors.push({ factor: 'Thiết lập ngân sách', points: 0, reason: 'Chưa có ngân sách trong kỳ' });
  } else {
    healthScore = 50;

    if (totalPercentUsed <= 100) {
      healthScore += 40;
      scoreFactors.push({ factor: 'Tuân thủ ngân sách', points: 40, reason: 'Trong ngân sách' });
    } else if (totalPercentUsed <= 110) {
      healthScore += 20;
      scoreFactors.push({ factor: 'Tuân thủ ngân sách', points: 20, reason: 'Vượt nhẹ (≤110%)' });
    } else {
      healthScore -= 20;
      scoreFactors.push({ factor: 'Tuân thủ ngân sách', points: -20, reason: 'Vượt nhiều (>110%)' });
    }

    const exceededRatio = exceededCategories / totalBudgetedCategories;
    if (exceededRatio === 0) {
      healthScore += 30;
      scoreFactors.push({ factor: 'Danh mục vượt ngân sách', points: 30, reason: 'Không có' });
    } else if (exceededRatio <= 0.3) {
      healthScore += 15;
      scoreFactors.push({ factor: 'Danh mục vượt ngân sách', points: 15, reason: 'Ít (≤30%)' });
    } else {
      healthScore -= 15;
      scoreFactors.push({ factor: 'Danh mục vượt ngân sách', points: -15, reason: 'Nhiều (>30%)' });
    }

    if (totalRemaining >= 0) {
      const remainingRatio = totalRemaining / totalBudget;
      if (remainingRatio >= 0.2) {
        healthScore += 20;
        scoreFactors.push({ factor: 'Ngân sách còn lại', points: 20, reason: 'Dồi dào (≥20%)' });
      } else if (remainingRatio >= 0.1) {
        healthScore += 10;
        scoreFactors.push({ factor: 'Ngân sách còn lại', points: 10, reason: 'Ổn định (10-19%)' });
      } else {
        healthScore -= 10;
        scoreFactors.push({ factor: 'Ngân sách còn lại', points: -10, reason: 'Thấp (<10%)' });
      }
    }

    healthScore = Math.max(0, Math.min(100, healthScore));
  }

  const overspendingAlerts = budgetedCategoryBreakdown
    .filter((c) => c.exceeded)
    .map((c) => ({
      categoryId: c.categoryId,
      categoryName: c.categoryName,
      budget: c.budget,
      spent: c.amount,
      overspent: c.amount - c.budget,
      overspentPercent: ((c.amount - c.budget) / c.budget) * 100,
    }))
    .sort((a, b) => b.overspentPercent - a.overspentPercent);

  const budgetHistory = [];
  for (let i = 5; i >= 0; i--) {
    const historyDate = new Date(year, month - i - 1, 1);
    const hYear = historyDate.getFullYear();
    const hMonth = historyDate.getMonth() + 1;

    const hBudgets = budgetRepository.listByUserMonthYear(userId, hMonth, hYear);
    const hTotalBudget = hBudgets.reduce((sum, b) => sum + Number(b.amount), 0);

    const hBudgetedCategoryIds = hBudgets.map(b => b.categoryId);
    const hFiltered = rows.filter((t) => {
      const parts = getDateParts(t.date);
      return (
        parts &&
        t.type === 'expense' &&
        parts.year === hYear &&
        parts.month === hMonth &&
        hBudgetedCategoryIds.includes(t.categoryId)
      );
    });

    const hExpense = hFiltered.reduce((sum, t) => sum + Number(t.amount), 0);
    const hPercentUsed = hTotalBudget > 0 ? (hExpense / hTotalBudget) * 100 : 0;

    budgetHistory.push({
      month: hMonth,
      year: hYear,
      label: `T${hMonth}/${hYear}`,
      expense: hExpense,
      budget: hTotalBudget,
      percentUsed: hPercentUsed,
    });
  }

  const insights = [];
  if (healthScore >= 80) {
    insights.push({
      type: 'success',
      message: 'Tuân thủ ngân sách xuất sắc! Tiếp tục duy trì thói quen tài chính tốt.',
    });
  } else if (healthScore >= 60) {
    insights.push({
      type: 'info',
      message: 'Tuân thủ ngân sách khá tốt. Có thể cải thiện thêm bằng cách kiểm soát các danh mục vượt ngân sách.',
    });
  } else {
    insights.push({
      type: 'warning',
      message: 'Cần cải thiện tuân thủ ngân sách. Hãy xem xét lại các danh mục chi tiêu và điều chỉnh ngân sách phù hợp.',
    });
  }

  if (overspendingAlerts.length > 0) {
    insights.push({
      type: 'warning',
      message: `${overspendingAlerts.length} danh mục vượt ngân sách. Cần chú ý: ${overspendingAlerts.slice(0, 2).map((a) => a.categoryName).join(', ')}`,
    });
  }

  if (totalRemaining < 0) {
    insights.push({
      type: 'error',
      message: `Đã vượt tổng ngân sách ${formatVND(Math.abs(totalRemaining))}. Cần cắt giảm chi tiêu ngay.`,
    });
  }

  const frequentlyOverspent = [];
  for (const cat of categories) {
    let overspentCount = 0;
    let hasBudgetInAnyMonth = false;

    for (let i = 0; i < 6; i++) {
      const hDate = new Date(year, month - i - 1, 1);
      const hYear = hDate.getFullYear();
      const hMonth = hDate.getMonth() + 1;

      const hBudgets = budgetRepository.listByUserMonthYear(userId, hMonth, hYear);
      const hBudget = hBudgets.find((b) => b.categoryId === cat.id);

      if (hBudget) {
        hasBudgetInAnyMonth = true;
        const hFiltered = rows.filter((t) => {
          const parts = getDateParts(t.date);
          return parts && t.type === 'expense' && t.categoryId === cat.id && parts.year === hYear && parts.month === hMonth;
        });
        const hExpense = hFiltered.reduce((sum, t) => sum + Number(t.amount), 0);
        if (hExpense > Number(hBudget.amount)) {
          overspentCount++;
        }
      }
    }

    if (hasBudgetInAnyMonth && overspentCount >= 3) {
      frequentlyOverspent.push({
        categoryId: cat.id,
        categoryName: cat.name,
        overspentCount,
        suggestion: `Danh mục "${cat.name}" thường xuyên vượt ngân sách (${overspentCount}/6 tháng). Nên tăng ngân sách hoặc giảm chi tiêu.`,
      });
    }
  }

  if (frequentlyOverspent.length > 0) {
    insights.push({
      type: 'warning',
      message: `Danh mục thường xuyên vượt ngân sách: ${frequentlyOverspent.map((f) => f.categoryName).join(', ')}`,
    });
  }

  return {
    period: { type: 'month', year, month },
    totalExpense,
    totalBudget,
    totalRemaining,
    totalPercentUsed,
    categoryBreakdown,
    healthScore,
    scoreFactors,
    overspendingAlerts,
    budgetHistory,
    insights,
    frequentlyOverspent,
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

export function getMonthlySummary(userId, year, month) {
  const { rows } = transactionRepository.listForUser(userId, {}, { page: 1, limit: 10000 });
  const filtered = rows.filter((t) => {
    const parts = getDateParts(t.date);
    return parts && parts.year === year && parts.month === month;
  });

  const income = filtered
    .filter(isRealIncome)
    .reduce((sum, t) => sum + Number(t.amount), 0);
  
  const expense = filtered
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const netSavings = income - expense;
  const savingsRate = income > 0 ? ((netSavings / income) * 100).toFixed(2) : 0;

  const byCategory = {};
  filtered.filter((t) => t.type === 'expense').forEach((t) => {
    if (!byCategory[t.categoryId]) {
      byCategory[t.categoryId] = { amount: 0, count: 0 };
    }
    byCategory[t.categoryId].amount += Number(t.amount);
    byCategory[t.categoryId].count += 1;
  });

  const categories = categoryRepository.listAll(userId).filter((c) => c.type === 'expense');
  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));

  const categoryBreakdown = Object.entries(byCategory).map(([catId, data]) => ({
    categoryId: Number(catId),
    categoryName: categoryMap.get(Number(catId)) || 'Unknown',
    amount: data.amount,
    count: data.count,
    percentage: expense > 0 ? (data.amount / expense) * 100 : 0,
  })).sort((a, b) => b.amount - a.amount);

  const daysInMonth = getDaysInMonth(year, month);
  const dailyAverage = daysInMonth > 0 ? expense / daysInMonth : 0;
  const highestTransaction = filtered
    .filter((t) => t.type === 'expense')
    .sort((a, b) => Number(b.amount) - Number(a.amount))[0];

  const topCategories = categoryBreakdown.slice(0, 3);

  const savingsBreakdown = {
    totalSavings: netSavings,
    savingsRate: Number(savingsRate),
    byCategory: categoryBreakdown.map((cat) => ({
      categoryName: cat.categoryName,
      potentialSavings: cat.amount * 0.1,
    })),
  };

  let momComparison = null;
  const prevMonth = month === 1 ? 12 : month - 1;
  const prevYear = month === 1 ? year - 1 : year;
  const prevMonthFiltered = rows.filter((t) => {
    const parts = getDateParts(t.date);
    return parts && parts.year === prevYear && parts.month === prevMonth;
  });
  const prevMonthIncome = prevMonthFiltered
    .filter(isRealIncome)
    .reduce((sum, t) => sum + Number(t.amount), 0);
  const prevMonthExpense = prevMonthFiltered
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + Number(t.amount), 0);
  
  if (prevMonthIncome > 0 || prevMonthExpense > 0) {
    momComparison = {
      period: `T${prevMonth}/${prevYear}`,
      income: prevMonthIncome,
      expense: prevMonthExpense,
      incomeChange: income - prevMonthIncome,
      incomeChangePercent: prevMonthIncome > 0 ? ((income - prevMonthIncome) / prevMonthIncome) * 100 : 0,
      expenseChange: expense - prevMonthExpense,
      expenseChangePercent: prevMonthExpense > 0 ? ((expense - prevMonthExpense) / prevMonthExpense) * 100 : 0,
    };
  }

  let yoyComparison = null;
  const lastYear = year - 1;
  const lastYearFiltered = rows.filter((t) => {
    const parts = getDateParts(t.date);
    return parts && parts.year === lastYear && parts.month === month;
  });
  const lastYearIncome = lastYearFiltered
    .filter(isRealIncome)
    .reduce((sum, t) => sum + Number(t.amount), 0);
  const lastYearExpense = lastYearFiltered
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + Number(t.amount), 0);
  
  if (lastYearIncome > 0 || lastYearExpense > 0) {
    yoyComparison = {
      period: `T${month}/${lastYear}`,
      income: lastYearIncome,
      expense: lastYearExpense,
      incomeChange: income - lastYearIncome,
      incomeChangePercent: lastYearIncome > 0 ? ((income - lastYearIncome) / lastYearIncome) * 100 : 0,
      expenseChange: expense - lastYearExpense,
      expenseChangePercent: lastYearExpense > 0 ? ((expense - lastYearExpense) / lastYearExpense) * 100 : 0,
    };
  }

  const byDay = {};
  for (let i = 1; i <= daysInMonth; i++) {
    byDay[i] = { amount: 0, count: 0 };
  }
  filtered.filter((t) => t.type === 'expense').forEach((t) => {
    const parts = getDateParts(t.date);
    if (parts && byDay[parts.day]) {
      byDay[parts.day].amount += Number(t.amount);
      byDay[parts.day].count += 1;
    }
  });
  const heatmapData = Object.entries(byDay).map(([day, data]) => ({
    day: Number(day),
    amount: data.amount,
    count: data.count,
  }));

  const insights = [];
  if (netSavings < 0) {
    insights.push('Bạn đã chi tiêu vượt quá thu nhập trong tháng này. Cần xem xét lại các khoản chi tiêu.');
  } else if (Number(savingsRate) < 10) {
    insights.push('Tỷ lệ tiết kiệm thấp. Nên cố gắng tiết kiệm ít nhất 20% thu nhập.');
  } else if (Number(savingsRate) >= 20) {
    insights.push('Tỷ lệ tiết kiệm tốt! Tiếp tục duy trì thói quen tài chính lành mạnh.');
  }

  if (highestTransaction && Number(highestTransaction.amount) > expense * 0.3) {
    insights.push(`Một giao dịch lớn chiếm ${((highestTransaction.amount / expense) * 100).toFixed(1)}% tổng chi tiêu: ${highestTransaction.note || 'Không có ghi chú'}`);
  }

  if (momComparison) {
    if (momComparison.expenseChangePercent > 20) {
      insights.push(`Chi tiêu tăng ${momComparison.expenseChangePercent.toFixed(1)}% so với tháng trước. Cần kiểm soát.`);
    } else if (momComparison.expenseChangePercent < -20) {
      insights.push(`Chi tiêu giảm ${Math.abs(momComparison.expenseChangePercent).toFixed(1)}% so với tháng trước. Tuyệt vời!`);
    }
  }

  return {
    period: { type: 'month', year, month },
    summary: {
      income,
      expense,
      netSavings,
      savingsRate: Number(savingsRate),
      dailyAverage,
    },
    categoryBreakdown,
    topCategories,
    savingsBreakdown,
    momComparison,
    yoyComparison,
    heatmapData,
    highestTransaction: highestTransaction ? {
      amount: highestTransaction.amount,
      note: highestTransaction.note,
      categoryName: categoryMap.get(highestTransaction.categoryId) || 'Unknown',
      date: highestTransaction.date,
    } : null,
    insights,
  };
}

export function analyzeSpendingPatterns(userId, year, month) {
  const { rows } = transactionRepository.listForUser(userId, {}, { page: 1, limit: 10000 });
  const filtered = rows.filter((t) => {
    const parts = getDateParts(t.date);
    return parts && t.type === 'expense' && parts.year === year && parts.month === month;
  });

  const daysInMonth = getDaysInMonth(year, month);
  const byDay = {};
  for (let i = 1; i <= daysInMonth; i++) {
    byDay[i] = { amount: 0, count: 0 };
  }

  filtered.forEach((t) => {
    const parts = getDateParts(t.date);
    if (parts && byDay[parts.day]) {
      byDay[parts.day].amount += Number(t.amount);
      byDay[parts.day].count += 1;
    }
  });

  const dailyData = Object.entries(byDay).map(([day, data]) => ({
    day: Number(day),
    amount: data.amount,
    count: data.count,
  }));

  const byDayOfWeek = {};
  filtered.forEach((t) => {
    const parts = getDateParts(t.date);
    if (!parts) return;
    const dayOfWeek = parts.dayOfWeek;
    if (!byDayOfWeek[dayOfWeek]) {
      byDayOfWeek[dayOfWeek] = { amount: 0, count: 0 };
    }
    byDayOfWeek[dayOfWeek].amount += Number(t.amount);
    byDayOfWeek[dayOfWeek].count += 1;
  });

  const dayNames = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  const weeklyPattern = Object.entries(byDayOfWeek).map(([day, data]) => ({
    day: dayNames[Number(day)],
    amount: data.amount,
    count: data.count,
    avgPerTransaction: data.count > 0 ? data.amount / data.count : 0,
  }));

  const firstHalf = dailyData.slice(0, 15).reduce((sum, d) => sum + d.amount, 0);
  const secondHalf = dailyData.slice(15).reduce((sum, d) => sum + d.amount, 0);
  const monthHalfComparison = {
    firstHalf,
    secondHalf,
    difference: secondHalf - firstHalf,
    percentage: firstHalf > 0 ? ((secondHalf - firstHalf) / firstHalf) * 100 : 0,
  };

  const patterns = [];
  if (monthHalfComparison.percentage > 30) {
    patterns.push('Bạn chi tiêu nhiều hơn vào nửa sau tháng. Hãy lập kế hoạch chi tiêu tốt hơn cho cuối tháng.');
  } else if (monthHalfComparison.percentage < -30) {
    patterns.push('Bạn chi tiêu nhiều hơn vào nửa đầu tháng. Hãy cân nhắc phân bổ chi tiêu đều hơn.');
  }

  const highestSpendingDay = [...dailyData].sort((a, b) => b.amount - a.amount)[0];
  if (highestSpendingDay && highestSpendingDay.amount > 0) {
    patterns.push(`Ngày chi tiêu nhiều nhất là ngày ${highestSpendingDay.day} với ${highestSpendingDay.amount.toLocaleString('vi-VN')}đ`);
  }

  return {
    period: { type: 'month', year, month },
    dailyData,
    weeklyPattern,
    monthHalfComparison,
    patterns,
  };
}

export function trackGoals(userId, year, month) {
  const { rows } = transactionRepository.listForUser(userId, {}, { page: 1, limit: 10000 });
  const filtered = rows.filter((t) => {
    const parts = getDateParts(t.date);
    return parts && parts.year === year && parts.month === month;
  });

  const income = filtered
    .filter(isRealIncome)
    .reduce((sum, t) => sum + Number(t.amount), 0);
  
  const expense = filtered
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const netSavings = income - expense;
  const savingsRate = income > 0 ? ((netSavings / income) * 100) : 0;

  const previousMonthsData = [];
  for (let i = 1; i <= 6; i++) {
    const prevDate = new Date(year, month - i - 1, 1);
    const prevYear = prevDate.getFullYear();
    const prevMonth = prevDate.getMonth() + 1;
    const prevFiltered = rows.filter((t) => {
      const parts = getDateParts(t.date);
      return parts && parts.year === prevYear && parts.month === prevMonth;
    });
    const prevIncome = prevFiltered
      .filter(isRealIncome)
      .reduce((sum, t) => sum + Number(t.amount), 0);
    const prevExpense = prevFiltered
      .filter((t) => t.type === 'expense')
      .reduce((sum, t) => sum + Number(t.amount), 0);
    const prevSavingsRate = prevIncome > 0 ? ((prevIncome - prevExpense) / prevIncome) * 100 : 0;
    previousMonthsData.push({ month: prevMonth, year: prevYear, savingsRate: prevSavingsRate, income: prevIncome, expense: prevExpense });
  }

  const avgSavingsRate = previousMonthsData.length > 0
    ? previousMonthsData.reduce((sum, d) => sum + d.savingsRate, 0) / previousMonthsData.length
    : 0;

  const daysInMonth = getDaysInMonth(year, month);
  const dailyAvgExpense = daysInMonth > 0 ? expense / daysInMonth : 0;
  const expenseTx = filtered.filter((t) => t.type === 'expense');
  const notedExpenseRate = expenseTx.length > 0
    ? (expenseTx.filter((t) => t.note && t.note.trim() !== '').length / expenseTx.length) * 100
    : 0;

  const habits = [
    {
      name: 'Tỷ lệ tiết kiệm',
      description: 'Phần trăm thu nhập được tiết kiệm',
      target: 20,
      current: Number(savingsRate),
      unit: '%',
      achieved: Number(savingsRate) >= 20,
      progress: Math.min(Math.max(Number(savingsRate), 0) / 20 * 100, 100),
      trend: avgSavingsRate >= 20 ? 'Tốt' : avgSavingsRate >= 10 ? 'Trung bình' : 'Cần cải thiện',
      advice: avgSavingsRate < 20 ? 'Cố gắng tiết kiệm ít nhất 20% thu nhập mỗi tháng' : 'Duy trì thói quen tiết kiệm tốt',
      icon: '💰',
    },
    {
      name: 'Chi tiêu hàng ngày',
      description: 'Chi tiêu trung bình mỗi ngày',
      target: 2000000,
      current: dailyAvgExpense,
      unit: 'đ/ngày',
      achieved: dailyAvgExpense <= 2000000,
      progress: dailyAvgExpense > 0 ? Math.min((2000000 / dailyAvgExpense) * 100, 100) : 100,
      trend: dailyAvgExpense <= 2000000 ? 'Trong tầm kiểm soát' : 'Vượt ngân sách',
      advice: dailyAvgExpense > 2000000 ? 'Giảm chi tiêu hàng ngày xuống dưới 2 triệu' : 'Duy trì mức chi tiêu hiện tại',
      icon: '📅',
    },
    {
      name: 'Ghi chú giao dịch',
      description: 'Tỷ lệ giao dịch có ghi chú',
      target: 80,
      current: notedExpenseRate,
      unit: '%',
      achieved: notedExpenseRate >= 80,
      progress: Math.min((notedExpenseRate / 80) * 100, 100),
      trend: notedExpenseRate >= 80 ? 'Tốt' : 'Cần cải thiện',
      advice: notedExpenseRate < 80 ? 'Thêm ghi chú cho giao dịch để theo dõi tốt hơn' : 'Tiếp tục ghi chú cho giao dịch',
      icon: '📝',
    },
  ];

  const achievedCount = habits.filter((h) => h.achieved).length;
  const overallProgress = (achievedCount / habits.length) * 100;
  const achievementRate = (achievedCount / habits.length) * 100;

  return {
    period: { type: 'month', year, month },
    summary: {
      income,
      expense,
      netSavings,
      savingsRate: Number(savingsRate),
    },
    habits,
    overallProgress,
    achievedCount,
    totalHabits: habits.length,
    achievementRate,
    previousMonthsData,
  };
}

export function detectAnomalies(userId, year, month) {
  const { rows } = transactionRepository.listForUser(userId, {}, { page: 1, limit: 10000 });
  const filtered = rows.filter((t) => {
    const parts = getDateParts(t.date);
    return parts && t.type === 'expense' && parts.year === year && parts.month === month;
  });

  const categories = categoryRepository.listAll(userId).filter((c) => c.type === 'expense');
  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));

  const { byCategory: historicalByCategory } = buildHistoricalCategoryBaseline(
    rows,
    'month',
    { year, month }
  );

  const windowStart = new Date(year, month - 7, 1);
  const targetStart = new Date(year, month - 1, 1);
  const historicalTxByCat = new Map();
  const historicalActiveMonths = new Map();

  rows.forEach((t) => {
    if (t.type !== 'expense') return;
    const parts = getDateParts(t.date);
    if (!parts) return;
    if (parts.date >= windowStart && parts.date < targetStart) {
      if (!historicalTxByCat.has(t.categoryId)) historicalTxByCat.set(t.categoryId, []);
      historicalTxByCat.get(t.categoryId).push(Number(t.amount));
      const mKey = `${parts.year}-${parts.month}`;
      if (!historicalActiveMonths.has(mKey)) {
        historicalActiveMonths.set(mKey, { total: 0, days: getDaysInMonth(parts.year, parts.month) });
      }
      historicalActiveMonths.get(mKey).total += Number(t.amount);
    }
  });

  const byCategory = {};
  filtered.forEach((t) => {
    if (!byCategory[t.categoryId]) {
      byCategory[t.categoryId] = { amount: 0, count: 0, transactions: [] };
    }
    byCategory[t.categoryId].amount += Number(t.amount);
    byCategory[t.categoryId].count += 1;
    byCategory[t.categoryId].transactions.push(t);
  });

  const anomalies = [];
  const txAnomalyMap = new Map();
  const severityRank = { high: 3, medium: 2, low: 1 };

  const registerTxAnomaly = (txId, anomaly) => {
    const existing = txAnomalyMap.get(txId);
    if (!existing || severityRank[anomaly.severity] > severityRank[existing.severity]) {
      txAnomalyMap.set(txId, anomaly);
    }
  };

  Object.entries(byCategory).forEach(([catIdStr, data]) => {
    const catId = Number(catIdStr);
    const categoryName = categoryMap.get(catId) || 'Unknown';
    const priorAmounts = historicalTxByCat.get(catId) || [];
    const currentAmounts = data.transactions.map((t) => ({ id: t.id, amount: Number(t.amount), tx: t }));

    let maxSingleOutlierAmount = 0;

    data.transactions.forEach((t) => {
      const txAmount = Number(t.amount);
      const otherPool = [
        ...priorAmounts,
        ...currentAmounts.filter((item) => item.id !== t.id).map((item) => item.amount),
      ];

      if (otherPool.length >= 2) {
        const mean = otherPool.reduce((sum, v) => sum + v, 0) / otherPool.length;
        const variance =
          otherPool.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / otherPool.length;
        const stdDev = Math.sqrt(variance);
        const threshold = Math.max(mean * 2.5, mean + 2 * stdDev);

        if (mean > 0 && txAmount > threshold) {
          maxSingleOutlierAmount = Math.max(maxSingleOutlierAmount, txAmount);
          const ratio = txAmount / mean;
          registerTxAnomaly(t.id, {
            type: 'unusually_large_transaction',
            severity: ratio >= 4 ? 'high' : 'medium',
            categoryId: catId,
            categoryName,
            transactionId: t.id,
            amount: txAmount,
            note: t.note,
            date: t.date,
            baseline: mean,
            basis: `So với ${otherPool.length} giao dịch khác của "${categoryName}" (TB ${formatVND(mean)})`,
            message: `Giao dịch bất thường trong "${categoryName}": ${formatVND(txAmount)} (gấp ${ratio.toFixed(1)} lần TB lịch sử ${formatVND(mean)})`,
          });
        }
      }
    });

    const histBaseline = historicalByCategory.get(catId);
    if (histBaseline && histBaseline.periodsWithSpending >= 2 && histBaseline.avgPeriodAmount > 0) {
      const excess = data.amount - histBaseline.avgPeriodAmount;
      const ratio = data.amount / histBaseline.avgPeriodAmount;
      const explainedBySingleOutlier = excess > 0 && maxSingleOutlierAmount >= excess * 0.8;

      if (ratio >= 1.5 && !explainedBySingleOutlier) {
        anomalies.push({
          type: 'category_spike',
          severity: ratio >= 2 ? 'high' : 'medium',
          categoryId: catId,
          categoryName,
          value: data.amount,
          baseline: histBaseline.avgPeriodAmount,
          basis: `Lịch sử ${histBaseline.periodsWithSpending} tháng trước của "${categoryName}" (TB ${formatVND(histBaseline.avgPeriodAmount)}/tháng)`,
          message: `Chi tiêu "${categoryName}" tăng ${((ratio - 1) * 100).toFixed(0)}% so với TB lịch sử (${formatVND(data.amount)} vs ${formatVND(histBaseline.avgPeriodAmount)})`,
        });
      }
    }
  });

  let baselineDailyAvg = 0;
  let dailyBasisLabel = '';

  if (historicalActiveMonths.size >= 1) {
    const monthlyDailyAvgs = Array.from(historicalActiveMonths.values()).map(
      (m) => m.total / m.days
    );
    baselineDailyAvg =
      monthlyDailyAvgs.reduce((sum, v) => sum + v, 0) / monthlyDailyAvgs.length;
    dailyBasisLabel = `TB ngày của ${historicalActiveMonths.size} tháng trước (${formatVND(baselineDailyAvg)}/ngày)`;
  } else if (filtered.length >= 5) {
    const daysInMonth = getDaysInMonth(year, month);
    const totalExpense = filtered.reduce((sum, t) => sum + Number(t.amount), 0);
    baselineDailyAvg = daysInMonth > 0 ? totalExpense / daysInMonth : 0;
    dailyBasisLabel = `TB ngày tháng này (${formatVND(baselineDailyAvg)}/ngày)`;
  }

  if (baselineDailyAvg > 0 && (historicalActiveMonths.size >= 1 || filtered.length >= 5)) {
    filtered.forEach((t) => {
      const txAmount = Number(t.amount);
      if (txAmount > baselineDailyAvg * 4) {
        const priorCatAmounts = historicalTxByCat.get(t.categoryId) || [];
        if (priorCatAmounts.length >= 2) {
          const priorCatMean =
            priorCatAmounts.reduce((sum, v) => sum + v, 0) / priorCatAmounts.length;
          if (priorCatMean > 0 && txAmount <= priorCatMean * 1.5) {
            return;
          }
        }
        const ratio = txAmount / baselineDailyAvg;
        registerTxAnomaly(t.id, {
          type: 'extreme_daily_spend',
          severity: 'high',
          transactionId: t.id,
          amount: txAmount,
          note: t.note,
          date: t.date,
          categoryId: t.categoryId,
          categoryName: categoryMap.get(t.categoryId) || 'Unknown',
          baseline: baselineDailyAvg,
          basis: dailyBasisLabel,
          message: `Giao dịch cực lớn: ${formatVND(txAmount)} (gấp ${ratio.toFixed(1)} lần ${dailyBasisLabel})`,
        });
      }
    });
  }

  anomalies.push(...txAnomalyMap.values());
  anomalies.sort((a, b) => {
    const sDiff = (severityRank[b.severity] || 0) - (severityRank[a.severity] || 0);
    if (sDiff !== 0) return sDiff;
    return Number(b.amount ?? b.value ?? 0) - Number(a.amount ?? a.value ?? 0);
  });

  const anomaliesBySeverity = {
    high: anomalies.filter((a) => a.severity === 'high'),
    medium: anomalies.filter((a) => a.severity === 'medium'),
    low: anomalies.filter((a) => a.severity === 'low'),
  };

  return {
    period: { type: 'month', year, month },
    anomalies,
    anomaliesBySeverity,
    totalAnomalies: anomalies.length,
    highSeverityCount: anomaliesBySeverity.high.length,
  };
}
