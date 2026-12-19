import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
} from 'recharts';
import {
  TrendingUp,
  TrendingDown,
  Wallet2,
  PiggyBank,
  AlertTriangle,
  BarChart3,
  PieChart as PieIcon,
  Target,
  CalendarDays,
  Sparkles,
  ArrowRight,
  Receipt,
  Scale,
} from 'lucide-react';
import api from '../services/api.js';
import { formatVND } from '../utils/format.js';
import { useRealtime } from '../hooks/useRealtime.jsx';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  ChartTooltip,
  EmptyState,
  KpiCard,
  PageHeader,
  ProgressBar,
  Select,
  Skeleton,
  SkeletonCard,
  SlideUp,
  StaggerContainer,
  StaggerItem,
} from '../components/ui/index.js';

const PIE_COLORS = [
  '#6366f1',
  '#8b5cf6',
  '#ec4899',
  '#f97316',
  '#14b8a6',
  '#22c55e',
  '#eab308',
];

function formatMonthBounds(date) {
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  const lastDay = new Date(y, m, 0).getDate();
  const mm = String(m).padStart(2, '0');
  return {
    dateFrom: `${y}-${mm}-01`,
    dateTo: `${y}-${mm}-${String(lastDay).padStart(2, '0')}`,
  };
}

function calcChangePercent(current, previous) {
  const curr = Number(current || 0);
  const prev = Number(previous || 0);
  if (prev <= 0) return null;
  return ((curr - prev) / prev) * 100;
}

export function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [prevSummary, setPrevSummary] = useState(null);
  const [pie, setPie] = useState([]);
  const [monthly, setMonthly] = useState([]);
  const [budgetInsights, setBudgetInsights] = useState(null);
  const [walletCount, setWalletCount] = useState(0);
  const [recentTransactions, setRecentTransactions] = useState([]);
  const [activeGoals, setActiveGoals] = useState([]);
  const [year, setYear] = useState(new Date().getFullYear());
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(() => new Date());

  const fetchOverview = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const currentDate = new Date();
      const currentBounds = formatMonthBounds(currentDate);
      const prevDate = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1);
      const prevBounds = formatMonthBounds(prevDate);

      const [s, prevS, c, bi, w, tx, g] = await Promise.all([
        api.get('/dashboard/summary', { params: currentBounds }),
        api.get('/dashboard/summary', { params: prevBounds }).catch(() => ({ data: null })),
        api.get('/dashboard/chart-category', { params: currentBounds }),
        api.get('/dashboard/budget-insights'),
        api.get('/wallets').catch(() => ({ data: [] })),
        api.get('/transactions', { params: { page: 1, limit: 5 } }).catch(() => ({ data: { rows: [] } })),
        api.get('/goals', { params: { status: 'active' } }).catch(() => ({ data: [] })),
      ]);

      setSummary(s.data);
      setPrevSummary(prevS?.data || null);
      setPie(
        (c.data.items || []).map((x) => ({
          name: x.name,
          value: x.value,
        }))
      );
      setBudgetInsights(bi.data || null);
      setWalletCount(Array.isArray(w.data) ? w.data.length : 0);
      setRecentTransactions(tx.data?.rows || []);
      setActiveGoals(Array.isArray(g.data) ? g.data.slice(0, 3) : []);
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  const fetchMonthly = useCallback(async (targetYear) => {
    try {
      const m = await api.get('/dashboard/monthly', { params: { year: targetYear } });
      setMonthly(m.data.months || []);
    } catch {
      setMonthly([]);
    }
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      window.location.href = '/login';
      return;
    }
    fetchOverview();
  }, [fetchOverview]);

  useEffect(() => {
    fetchMonthly(year);
  }, [year, fetchMonthly]);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  useRealtime(
    ['dashboard', 'transactions', 'wallets', 'budgets', 'savings', 'goals', 'categories'],
    () => {
      fetchOverview({ silent: true });
      fetchMonthly(year);
    }
  );

  if (loading && !summary) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-3 border-b border-app-border pb-5 md:flex-row md:items-end md:justify-between">
          <div className="space-y-2">
            <Skeleton className="h-3.5 w-32" />
            <Skeleton className="h-8 w-52" />
            <Skeleton className="h-4 w-72" />
          </div>
          <Skeleton className="h-12 w-56" rounded="rounded-2xl" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonCard key={i} rows={1} />
          ))}
        </div>
        <SkeletonCard rows={4} />
        <div className="grid gap-6 lg:grid-cols-2">
          <SkeletonCard rows={6} />
          <SkeletonCard rows={6} />
        </div>
      </div>
    );
  }

  const barData = monthly.map((row) => ({
    name: `T${row.month}`,
    Thu: row.income,
    Chi: row.expense,
  }));

  const todayLabel = now.toLocaleDateString('vi-VN', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  const currentMonthLabel = `Tháng ${now.getMonth() + 1}/${now.getFullYear()}`;
  const incomeMonth = Number(summary?.income || 0);
  const expenseMonth = Number(summary?.expense || 0);
  const netCashflow = incomeMonth - expenseMonth;

  const incomeMom = calcChangePercent(incomeMonth, prevSummary?.income);
  const expenseMom = calcChangePercent(expenseMonth, prevSummary?.expense);

  const overallPct = Number(budgetInsights?.overallPercentUsed ?? 0);
  const warnings = budgetInsights?.warnings || [];
  const daysRemainingInMonth = budgetInsights?.daysInMonth
    ? Math.max(budgetInsights.daysInMonth - (budgetInsights.dayOfMonth || 1) + 1, 1)
    : Math.max(
        new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate() + 1,
        1
      );

  const pieTotal = pie.reduce((sum, item) => sum + Number(item.value || 0), 0);
  const pieTotalText = formatVND(pieTotal);
  const pieCenterFontSize =
    pieTotalText.length > 14 ? 11 : pieTotalText.length > 11 ? 12 : 14;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Tổng quan tài chính"
        title="Bảng điều khiển"
        description="Tóm tắt số dư, ngân sách và biến động dòng tiền theo thời gian thực."
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <div
              data-ds=""
              className="flex items-center gap-2.5 rounded-2xl ds-glass px-4 py-2.5"
            >
              <Scale
                className="h-4 w-4 shrink-0"
                style={{
                  color:
                    netCashflow >= 0 ? 'var(--app-income)' : 'var(--app-expense)',
                }}
              />
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-app-subtle">
                  Dòng tiền ròng ({currentMonthLabel})
                </p>
                <p
                  className="text-sm font-bold ds-tabular"
                  style={{
                    color:
                      netCashflow >= 0
                        ? 'var(--app-income-text)'
                        : 'var(--app-expense-text)',
                  }}
                >
                  {netCashflow >= 0 ? '+' : ''}
                  {formatVND(netCashflow)}
                </p>
              </div>
            </div>

            <div
              data-ds=""
              className="flex items-center gap-3 rounded-2xl ds-glass px-4 py-2.5"
            >
              <div
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border"
                style={{
                  backgroundColor: 'var(--app-primary-soft)',
                  borderColor: 'var(--app-primary-border)',
                  color: 'var(--app-primary)',
                }}
              >
                <CalendarDays className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-app-subtle">
                  Hôm nay
                </p>
                <p className="text-sm font-semibold capitalize text-app-text">
                  {todayLabel}
                </p>
              </div>
            </div>
          </div>
        }
      />

      {/* KPI Grid */}
      <StaggerContainer className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StaggerItem>
          <KpiCard
            tone="income"
            label="Thu nhập"
            icon={TrendingUp}
            value={formatVND(summary?.income)}
            footer={currentMonthLabel}
            trend={
              incomeMom !== null && (
                <Badge
                  variant={incomeMom >= 0 ? 'income' : 'expense'}
                  size="sm"
                  className="ds-tabular"
                >
                  {incomeMom >= 0 ? '+' : ''}
                  {incomeMom.toFixed(1)}% MoM
                </Badge>
              )
            }
          />
        </StaggerItem>
        <StaggerItem>
          <KpiCard
            tone="expense"
            label="Chi tiêu"
            icon={TrendingDown}
            value={formatVND(summary?.expense)}
            footer={currentMonthLabel}
            trend={
              expenseMom !== null && (
                <Badge
                  variant={expenseMom <= 0 ? 'income' : 'expense'}
                  size="sm"
                  className="ds-tabular"
                >
                  {expenseMom >= 0 ? '+' : ''}
                  {expenseMom.toFixed(1)}% MoM
                </Badge>
              )
            }
          />
        </StaggerItem>
        <StaggerItem>
          <KpiCard
            tone="savings"
            label="Tổng số dư ví"
            icon={Wallet2}
            value={formatVND(summary?.balance)}
            footer={`${walletCount} ví đang hoạt động`}
          />
        </StaggerItem>
        <StaggerItem>
          <KpiCard
            tone="primary"
            label="Tổng tiết kiệm"
            icon={PiggyBank}
            value={formatVND(summary?.savingsBalance)}
            footer={`Tổng tài sản ròng: ${formatVND(summary?.netWorth)}`}
          />
        </StaggerItem>
      </StaggerContainer>

      {/* Budget Insights */}
      <SlideUp delay={0.08}>
        <Card variant="glass" padding="none" className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-app-border px-5 py-4 sm:px-6">
            <div className="flex items-center gap-3">
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
                style={{
                  backgroundColor: 'var(--app-warning-soft)',
                  borderColor: 'var(--app-warning-border)',
                  color: 'var(--app-warning)',
                }}
              >
                <Target className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-section-title text-app-text">
                  Nhắc nhở ngân sách & gợi ý chi tiêu
                </h2>
                <p className="text-xs text-app-muted">
                  Phân tích tiến độ sử dụng ngân sách của tháng hiện tại
                </p>
              </div>
            </div>
            <Badge variant="primary" dot>
              Kỳ Tháng {budgetInsights?.month}/{budgetInsights?.year}
            </Badge>
          </div>

          <div className="grid divide-y divide-app-border sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <div className="p-5 sm:px-6">
              <p className="text-eyebrow uppercase text-app-muted">
                % ngân sách đã dùng
              </p>
              <p className="mt-2 text-2xl font-bold ds-tabular text-app-text">
                {overallPct}%
              </p>
              <div className="mt-3">
                <ProgressBar value={overallPct} max={100} variant="auto" size="sm" />
              </div>
              <p className="mt-2.5 text-xs text-app-muted ds-tabular">
                Đã chi{' '}
                <span className="font-semibold" style={{ color: 'var(--app-expense-text)' }}>
                  {formatVND(budgetInsights?.totalSpent)}
                </span>{' '}
                /{' '}
                <span className="font-semibold text-app-text">
                  {formatVND(budgetInsights?.totalBudget)}
                </span>
              </p>
            </div>

            <div className="p-5 sm:px-6">
              <p className="text-eyebrow uppercase text-app-muted">
                Nên chi hôm nay
              </p>
              <p
                className="mt-2 text-2xl font-bold ds-tabular"
                style={{ color: 'var(--app-income-text)' }}
              >
                {formatVND(budgetInsights?.suggestedDailySpend?.today)}
              </p>
              <p className="mt-2.5 text-xs text-app-muted">
                Định mức trung bình cho {daysRemainingInMonth} ngày còn lại
              </p>
            </div>

            <div className="p-5 sm:px-6">
              <p className="text-eyebrow uppercase text-app-muted">
                Ngân sách còn lại
              </p>
              <p className="mt-2 text-2xl font-bold ds-tabular text-app-primary">
                {formatVND(budgetInsights?.totalRemaining)}
              </p>
              <p className="mt-2.5 text-xs text-app-muted">
                Tổng hạn mức khả dụng đến cuối tháng
              </p>
            </div>
          </div>

          <div className="grid gap-4 border-t border-app-border bg-app-soft/40 p-5 sm:px-6 lg:grid-cols-5">
            <div className="rounded-2xl border border-app-border bg-app-surface/80 p-4 lg:col-span-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-app-primary" />
                <p className="text-eyebrow uppercase text-app-muted">
                  Phân tích kinh tế
                </p>
              </div>
              <p className="mt-2 text-sm font-semibold text-app-text">
                {budgetInsights?.economyAssessment?.title || 'Chưa có dữ liệu'}
              </p>
              <p className="mt-1 text-sm leading-relaxed text-app-muted">
                {budgetInsights?.economyAssessment?.message ||
                  'Bạn chưa tạo ngân sách cho tháng này.'}
              </p>
            </div>

            <div className="space-y-2.5 lg:col-span-3">
              <p className="text-eyebrow uppercase text-app-muted">
                Cảnh báo ngân sách
              </p>
              {warnings.length === 0 ? (
                <div className="rounded-2xl border border-app-border bg-app-surface/70 px-4 py-3.5 text-sm text-app-muted">
                  Hiện chưa có danh mục nào gần dùng hết ngân sách.
                </div>
              ) : (
                <div className="space-y-2">
                  {warnings.map((w) => {
                    const isCritical = w.level === 'critical';
                    return (
                      <div
                        key={w.id}
                        className="flex items-start gap-3 rounded-xl border px-3.5 py-2.5 text-sm"
                        style={{
                          backgroundColor: isCritical
                            ? 'var(--app-danger-soft)'
                            : 'var(--app-warning-soft)',
                          borderColor: isCritical
                            ? 'var(--app-danger-border)'
                            : 'var(--app-warning-border)',
                          color: isCritical
                            ? 'var(--app-danger-text)'
                            : 'var(--app-warning-text)',
                        }}
                      >
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                        <div className="flex flex-1 flex-wrap items-center justify-between gap-2">
                          <span>{w.message}</span>
                          <Badge
                            variant={isCritical ? 'danger' : 'warning'}
                            size="sm"
                            className="ds-tabular"
                          >
                            {w.percentUsed}%
                          </Badge>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </Card>
      </SlideUp>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <SlideUp delay={0.12}>
          <Card variant="glass" className="h-full">
            <CardHeader bordered>
              <div className="flex items-center gap-3">
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
                  style={{
                    backgroundColor: 'var(--app-primary-soft)',
                    borderColor: 'var(--app-primary-border)',
                    color: 'var(--app-primary)',
                  }}
                >
                  <PieIcon className="h-5 w-5" />
                </div>
                <div>
                  <CardTitle>Chi tiêu theo danh mục</CardTitle>
                  <CardDescription>Phân bổ chi tiêu của {currentMonthLabel}</CardDescription>
                </div>
              </div>
            </CardHeader>

            <div className="h-80">
              {pie.length === 0 ? (
                <EmptyState
                  icon={PieIcon}
                  title="Chưa có dữ liệu chi tiêu"
                  description="Các giao dịch chi tiêu trong tháng này sẽ hiển thị tại đây."
                  className="h-full py-8"
                />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pie}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="48%"
                      innerRadius={62}
                      outerRadius={102}
                      paddingAngle={3}
                      stroke="var(--app-surface)"
                      strokeWidth={2}
                    >
                      {pie.map((_, i) => (
                        <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <text
                      x="50%"
                      y="48%"
                      textAnchor="middle"
                      dominantBaseline="central"
                      pointerEvents="none"
                    >
                      <tspan
                        x="50%"
                        dy="-0.7em"
                        fontSize="10"
                        fontWeight="600"
                        fill="var(--app-text-muted)"
                      >
                        Tổng chi tiêu
                      </tspan>
                      <tspan
                        x="50%"
                        dy="1.45em"
                        fontSize={pieCenterFontSize}
                        fontWeight="700"
                        fill="var(--app-text)"
                        style={{ fontVariantNumeric: 'tabular-nums' }}
                      >
                        {pieTotalText}
                      </tspan>
                    </text>
                    <Tooltip
                      content={<ChartTooltip valueFormatter={(v) => formatVND(v)} />}
                    />
                    <Legend
                      iconType="circle"
                      wrapperStyle={{ fontSize: 12, paddingTop: 10 }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </Card>
        </SlideUp>

        <SlideUp delay={0.16}>
          <Card variant="glass" className="h-full">
            <CardHeader bordered>
              <div className="flex items-center gap-3">
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
                  style={{
                    backgroundColor: 'var(--app-savings-soft)',
                    borderColor: 'var(--app-savings-border)',
                    color: 'var(--app-savings)',
                  }}
                >
                  <BarChart3 className="h-5 w-5" />
                </div>
                <div>
                  <CardTitle>Thu / chi theo tháng</CardTitle>
                  <CardDescription>Biến động dòng tiền theo từng tháng</CardDescription>
                </div>
              </div>

              <div className="w-28">
                <Select
                  aria-label="Chọn năm"
                  value={year}
                  onChange={(e) => setYear(Number(e.target.value))}
                >
                  {[0, 1, 2].map((d) => {
                    const y = new Date().getFullYear() - d;
                    return (
                      <option key={y} value={y}>
                        Năm {y}
                      </option>
                    );
                  })}
                </Select>
              </div>
            </CardHeader>

            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData}>
                  <defs>
                    <linearGradient id="dashIncomeBar" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#10b981" stopOpacity={0.95} />
                      <stop offset="100%" stopColor="#059669" stopOpacity={0.78} />
                    </linearGradient>
                    <linearGradient id="dashExpenseBar" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#fb7185" stopOpacity={0.95} />
                      <stop offset="100%" stopColor="#e11d48" stopOpacity={0.78} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="var(--app-border)"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: 'var(--app-text-muted)' }}
                    tickLine={false}
                    axisLine={{ stroke: 'var(--app-border)' }}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: 'var(--app-text-muted)' }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) =>
                      v >= 1e6
                        ? `${(v / 1e6).toFixed(1)}M`
                        : v >= 1e3
                          ? `${(v / 1e3).toFixed(0)}k`
                          : String(v)
                    }
                  />
                  <Tooltip
                    cursor={{ fill: 'var(--app-primary-soft)' }}
                    content={<ChartTooltip valueFormatter={(v) => formatVND(v)} />}
                  />
                  <Legend
                    iconType="circle"
                    wrapperStyle={{ fontSize: 12, paddingTop: 10 }}
                  />
                  <Bar
                    dataKey="Thu"
                    fill="url(#dashIncomeBar)"
                    radius={[6, 6, 0, 0]}
                    name="Thu nhập"
                  />
                  <Bar
                    dataKey="Chi"
                    fill="url(#dashExpenseBar)"
                    radius={[6, 6, 0, 0]}
                    name="Chi tiêu"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </SlideUp>
      </div>

      {/* Recent Transactions & Active Savings Goals */}
      <div className="grid gap-6 lg:grid-cols-2">
        <SlideUp delay={0.2}>
          <Card variant="glass" className="h-full">
            <CardHeader bordered>
              <div className="flex items-center gap-3">
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
                  style={{
                    backgroundColor: 'var(--app-income-soft)',
                    borderColor: 'var(--app-income-border)',
                    color: 'var(--app-income)',
                  }}
                >
                  <Receipt className="h-5 w-5" />
                </div>
                <div>
                  <CardTitle>Giao dịch gần đây</CardTitle>
                  <CardDescription>5 giao dịch mới nhất vừa phát sinh</CardDescription>
                </div>
              </div>
              <Link to="/transactions">
                <Button variant="ghost" size="sm" rightIcon={ArrowRight}>
                  Xem tất cả
                </Button>
              </Link>
            </CardHeader>

            {recentTransactions.length === 0 ? (
              <EmptyState
                icon={Receipt}
                title="Chưa có giao dịch nào"
                description="Thêm giao dịch thu chi đầu tiên để theo dõi biến động số dư."
                className="py-8"
              />
            ) : (
              <div className="space-y-2.5">
                {recentTransactions.map((tx) => {
                  const isRefund = tx.type === 'income' && tx.categoryName === 'Tiền hoàn';
                  const isIncome = tx.type === 'income';
                  return (
                    <div
                      key={tx.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-app-border bg-app-surface/80 px-3.5 py-2.5 transition-colors hover:bg-app-soft"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-semibold text-app-text">
                            {tx.categoryName}
                          </span>
                          <Badge
                            variant={
                              isRefund ? 'savings' : isIncome ? 'income' : 'expense'
                            }
                            size="sm"
                          >
                            {isRefund ? 'Tiền hoàn' : isIncome ? 'Thu' : 'Chi'}
                          </Badge>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-app-muted">
                          {tx.walletName} ·{' '}
                          {new Date(tx.date).toLocaleDateString('vi-VN')}
                          {tx.note ? ` · ${tx.note}` : ''}
                        </p>
                      </div>
                      <p
                        className="shrink-0 text-sm font-bold ds-tabular"
                        style={{
                          color: isRefund
                            ? 'var(--app-savings-text)'
                            : isIncome
                              ? 'var(--app-income-text)'
                              : 'var(--app-expense-text)',
                        }}
                      >
                        {isIncome ? '+' : '-'}
                        {formatVND(tx.amount)}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </SlideUp>

        <SlideUp delay={0.24}>
          <Card variant="glass" className="h-full">
            <CardHeader bordered>
              <div className="flex items-center gap-3">
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
                  style={{
                    backgroundColor: 'var(--app-primary-soft)',
                    borderColor: 'var(--app-primary-border)',
                    color: 'var(--app-primary)',
                  }}
                >
                  <PiggyBank className="h-5 w-5" />
                </div>
                <div>
                  <CardTitle>Mục tiêu tiết kiệm đang chạy</CardTitle>
                  <CardDescription>Theo dõi nhanh tiến độ tích lũy</CardDescription>
                </div>
              </div>
              <Link to="/savings">
                <Button variant="ghost" size="sm" rightIcon={ArrowRight}>
                  Quản lý
                </Button>
              </Link>
            </CardHeader>

            {activeGoals.length === 0 ? (
              <EmptyState
                icon={Target}
                title="Chưa có mục tiêu đang chạy"
                description="Tạo mục tiêu tiết kiệm để theo dõi tiến độ tích lũy tại đây."
                className="py-8"
              />
            ) : (
              <div className="space-y-3.5">
                {activeGoals.map((goal) => {
                  const pct = Number(goal.stats?.progress || 0);
                  return (
                    <div
                      key={goal.id}
                      className="rounded-xl border border-app-border bg-app-surface/80 p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-semibold text-app-text">
                          {goal.name}
                        </p>
                        <span className="shrink-0 text-xs font-bold ds-tabular text-app-primary">
                          {pct.toFixed(0)}%
                        </span>
                      </div>
                      <div className="mt-2">
                        <ProgressBar value={pct} max={100} variant="primary" size="sm" />
                      </div>
                      <div className="mt-2 flex items-center justify-between text-xs text-app-muted ds-tabular">
                        <span>
                          {formatVND(goal.currentAmount)} / {formatVND(goal.targetAmount)}
                        </span>
                        {goal.stats?.daysRemaining !== undefined && (
                          <span>Còn {goal.stats.daysRemaining} ngày</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </SlideUp>
      </div>
    </div>
  );
}
