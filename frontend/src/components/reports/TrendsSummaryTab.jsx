import { AlertTriangle, CheckCircle2, Lightbulb, PiggyBank, ShieldCheck, TrendingDown, TrendingUp } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatVND } from '../../utils/format.js';
import { getCurrentYear, getMaxMonthForYear } from '../../utils/dateLimit.js';
import {
  Badge,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  ChartTooltip,
  Input,
  KpiCard,
  ProgressBar,
  Select,
  SkeletonCard,
  StaggerContainer,
  StaggerItem,
} from '../ui/index.js';
import { formatAxisCompact } from './reportHelpers.js';

function BudgetCategoryTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0]?.payload;
  if (!item) return null;

  const pct = Number(item.percentUsed ?? 0);
  const isExceeded = Boolean(item.exceeded) || Number(item.amount) > Number(item.budget);
  const isWarning = !isExceeded && pct >= 80;
  const diff = Number(item.budget || 0) - Number(item.amount || 0);

  return (
    <div className="min-w-[240px] rounded-xl border border-app-border bg-app-surface/95 p-3.5 text-xs shadow-lg backdrop-blur-md">
      <div className="mb-2 flex items-center justify-between gap-2 border-b border-app-border pb-2">
        <span className="font-bold text-sm text-app-text">{item.categoryName}</span>
        <span
          className="rounded-full px-2 py-0.5 text-[11px] font-semibold"
          style={
            isExceeded
              ? { backgroundColor: 'var(--app-danger-soft)', color: 'var(--app-danger-text)' }
              : isWarning
                ? { backgroundColor: 'var(--app-warning-soft)', color: 'var(--app-warning-text)' }
                : { backgroundColor: 'var(--app-success-soft)', color: 'var(--app-success-text)' }
          }
        >
          {isExceeded ? 'Vượt ngân sách' : isWarning ? 'Sắp chạm ngưỡng' : 'Tuân thủ'}
        </span>
      </div>
      <div className="space-y-1.5 ds-tabular">
        <div className="flex justify-between gap-4">
          <span className="text-app-muted">Ngân sách được cấp:</span>
          <span className="font-semibold text-app-text">{formatVND(item.budget)}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-app-muted">Thực chi ({item.count || 0} giao dịch):</span>
          <span
            className="font-bold"
            style={{ color: isExceeded ? 'var(--app-danger-text)' : 'var(--app-text)' }}
          >
            {formatVND(item.amount)}
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-app-muted">Tỷ lệ sử dụng:</span>
          <span
            className="font-semibold"
            style={{
              color: isExceeded
                ? 'var(--app-danger-text)'
                : isWarning
                  ? 'var(--app-warning-text)'
                  : 'var(--app-success-text)',
            }}
          >
            {pct.toFixed(1)}%
          </span>
        </div>
        <div className="mt-1.5 flex justify-between gap-4 border-t border-app-border pt-1.5">
          <span className="text-app-muted">{diff >= 0 ? 'Còn lại:' : 'Vượt mức:'}</span>
          <span
            className="font-bold"
            style={{ color: diff >= 0 ? 'var(--app-success-text)' : 'var(--app-danger-text)' }}
          >
            {diff >= 0 ? formatVND(diff) : `+${formatVND(Math.abs(diff))}`}
          </span>
        </div>
      </div>
    </div>
  );
}

function BudgetHistoryTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0]?.payload;
  if (!item) return null;

  const budget = Number(item.totalBudget || 0);
  const spent = Number(item.budgetedExpense ?? item.expense ?? 0);
  const pct = Number(item.budgetUsed ?? (budget > 0 ? (spent / budget) * 100 : 0));
  const isExceeded = spent > budget && budget > 0;
  const diff = budget - spent;

  return (
    <div className="min-w-[230px] rounded-xl border border-app-border bg-app-surface/95 p-3.5 text-xs shadow-lg backdrop-blur-md">
      <div className="mb-2 flex items-center justify-between gap-2 border-b border-app-border pb-2">
        <span className="font-bold text-sm text-app-text">Kỳ {item.periodLabel}</span>
        <span
          className="rounded-full px-2 py-0.5 text-[11px] font-semibold"
          style={
            isExceeded
              ? { backgroundColor: 'var(--app-danger-soft)', color: 'var(--app-danger-text)' }
              : { backgroundColor: 'var(--app-success-soft)', color: 'var(--app-success-text)' }
          }
        >
          {isExceeded ? 'Vượt ngân sách' : 'Tuân thủ'}
        </span>
      </div>
      <div className="space-y-1.5 ds-tabular">
        <div className="flex justify-between gap-4">
          <span className="text-app-muted">Tổng ngân sách:</span>
          <span className="font-semibold text-app-text">{formatVND(budget)}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-app-muted">Tổng thực chi:</span>
          <span
            className="font-bold"
            style={{ color: isExceeded ? 'var(--app-danger-text)' : 'var(--app-text)' }}
          >
            {formatVND(spent)}
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-app-muted">Mức sử dụng:</span>
          <span className="font-semibold text-app-text">{pct.toFixed(1)}%</span>
        </div>
        <div className="mt-1.5 flex justify-between gap-4 border-t border-app-border pt-1.5">
          <span className="text-app-muted">{diff >= 0 ? 'Tiết kiệm được:' : 'Vượt tổng mức:'}</span>
          <span
            className="font-bold"
            style={{ color: diff >= 0 ? 'var(--app-success-text)' : 'var(--app-danger-text)' }}
          >
            {diff >= 0 ? formatVND(diff) : `+${formatVND(Math.abs(diff))}`}
          </span>
        </div>
      </div>
    </div>
  );
}

export function TrendsSummaryTab({
  trendPeriodType,
  setTrendPeriodType,
  trendPeriodCount,
  setTrendPeriodCount,
  year,
  setYear,
  month,
  setMonth,
  loading,
  trendData,
  monthlySummaryData,
}) {
  const chartData = (trendData?.trendData || []).map((item) => ({
    ...item,
    periodLabel: item.period.month
      ? `T${item.period.month}/${item.period.year}`
      : item.period.quarter
        ? `Q${item.period.quarter}/${item.period.year}`
        : `${item.period.year}`,
  }));

  return (
    <div className="space-y-6">
      <Card variant="glass" padding="sm">
        <div className="flex flex-wrap items-end gap-4">
          <div className="w-40">
            <Select
              label="Loại kỳ xu hướng"
              value={trendPeriodType}
              onChange={(e) => setTrendPeriodType(e.target.value)}
            >
              <option value="month">Theo tháng</option>
              <option value="quarter">Theo quý</option>
              <option value="year">Theo năm</option>
            </Select>
          </div>
          <div className="w-40">
            <Select
              label="Số kỳ phân tích"
              value={trendPeriodCount}
              onChange={(e) => setTrendPeriodCount(Number(e.target.value))}
            >
              <option value={3}>3 kỳ</option>
              <option value={6}>6 kỳ</option>
              <option value={12}>12 kỳ</option>
              <option value={24}>24 kỳ</option>
            </Select>
          </div>
          <div className="h-8 w-px bg-app-border hidden sm:block" />
          <div className="w-28">
            <Input
              label="Mốc năm"
              type="number"
              min={2000}
              max={getCurrentYear()}
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
            />
          </div>
          <div className="w-24">
            <Input
              label="Đến tháng"
              type="number"
              min={1}
              max={getMaxMonthForYear(year)}
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
            />
          </div>
        </div>
      </Card>

      {loading ? (
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <SkeletonCard key={i} rows={1} />
            ))}
          </div>
          <SkeletonCard rows={6} />
        </div>
      ) : (
        <div className="space-y-6">
          {trendData && (
            <>
              <Card variant="glass">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h3 className="text-section-title text-app-text">Điểm sức khỏe tài chính</h3>
                    <p className="mt-1 text-xs text-app-muted">
                      Tính theo tỷ lệ tiết kiệm, xu hướng chi, ngân sách và thu nhập.
                    </p>
                  </div>
                  <div
                    className="flex items-baseline gap-1 rounded-2xl border px-5 py-3"
                    style={
                      trendData.healthScore >= 70
                        ? {
                            backgroundColor: 'var(--app-success-soft)',
                            borderColor: 'var(--app-success-border)',
                            color: 'var(--app-success-text)',
                          }
                        : trendData.healthScore >= 50
                          ? {
                              backgroundColor: 'var(--app-warning-soft)',
                              borderColor: 'var(--app-warning-border)',
                              color: 'var(--app-warning-text)',
                            }
                          : {
                              backgroundColor: 'var(--app-danger-soft)',
                              borderColor: 'var(--app-danger-border)',
                              color: 'var(--app-danger-text)',
                            }
                    }
                  >
                    <span className="text-3xl font-bold ds-tabular">{trendData.healthScore}</span>
                    <span className="text-xs font-semibold opacity-80">/ 100</span>
                  </div>
                </div>

                {(trendData.scoreFactors || []).length > 0 && (
                  <div className="mt-4 divide-y divide-app-border rounded-xl border border-app-border bg-app-soft/60 px-4">
                    {trendData.scoreFactors.map((factor, index) => (
                      <div
                        key={index}
                        className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"
                      >
                        <span className="text-app-text-secondary">{factor.factor}</span>
                        <div className="flex items-center gap-2">
                          <Badge
                            variant={factor.points >= 0 ? 'success' : 'danger'}
                            size="sm"
                            className="ds-tabular"
                          >
                            {factor.points >= 0 ? '+' : ''}
                            {factor.points}
                          </Badge>
                          <span className="text-xs text-app-muted">({factor.reason})</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              <StaggerContainer className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StaggerItem>
                  <KpiCard
                    tone="income"
                    label="Thu nhập TB"
                    icon={TrendingUp}
                    value={formatVND(trendData.avgIncome)}
                  />
                </StaggerItem>
                <StaggerItem>
                  <KpiCard
                    tone="expense"
                    label="Chi tiêu TB"
                    icon={TrendingDown}
                    value={formatVND(trendData.avgExpense)}
                  />
                </StaggerItem>
                <StaggerItem>
                  <KpiCard
                    tone="savings"
                    label="Tỷ lệ tiết kiệm TB"
                    icon={PiggyBank}
                    value={`${Number(trendData.avgSavingsRate ?? 0).toFixed(1)}%`}
                  />
                </StaggerItem>
                <StaggerItem>
                  <KpiCard
                    tone={trendData.trendDirection === 'increasing' ? 'expense' : 'income'}
                    label="Xu hướng chi tiêu"
                    icon={trendData.trendDirection === 'increasing' ? TrendingUp : TrendingDown}
                    value={
                      trendData.trendDirection === 'increasing'
                        ? 'Tăng'
                        : trendData.trendDirection === 'decreasing'
                          ? 'Giảm'
                          : 'Ổn định'
                    }
                  />
                </StaggerItem>
              </StaggerContainer>

              <div className="grid gap-6 lg:grid-cols-2">
                <Card variant="glass">
                  <CardHeader bordered>
                    <div>
                      <CardTitle>Xu hướng Thu - Chi ({trendPeriodCount} kỳ)</CardTitle>
                    </div>
                  </CardHeader>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={chartData}>
                        <defs>
                          <linearGradient id="trendIncomeFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#10b981" stopOpacity={0.35} />
                            <stop offset="100%" stopColor="#10b981" stopOpacity={0.02} />
                          </linearGradient>
                          <linearGradient id="trendExpenseFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#f43f5e" stopOpacity={0.32} />
                            <stop offset="100%" stopColor="#f43f5e" stopOpacity={0.02} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--app-border)" vertical={false} />
                        <XAxis
                          dataKey="periodLabel"
                          tick={{ fontSize: 12, fill: 'var(--app-text-muted)' }}
                          tickLine={false}
                          axisLine={{ stroke: 'var(--app-border)' }}
                        />
                        <YAxis
                          tick={{ fontSize: 12, fill: 'var(--app-text-muted)' }}
                          tickLine={false}
                          axisLine={false}
                          tickFormatter={formatAxisCompact}
                        />
                        <Tooltip content={<ChartTooltip valueFormatter={formatVND} />} />
                        <Legend />
                        <Area
                          type="monotone"
                          dataKey="income"
                          stroke="#10b981"
                          strokeWidth={2.5}
                          fill="url(#trendIncomeFill)"
                          name="Thu nhập"
                        />
                        <Area
                          type="monotone"
                          dataKey="expense"
                          stroke="#f43f5e"
                          strokeWidth={2.5}
                          fill="url(#trendExpenseFill)"
                          name="Chi tiêu"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </Card>

                <Card variant="glass">
                  <CardHeader bordered>
                    <div>
                      <CardTitle>Tiết kiệm ròng</CardTitle>
                    </div>
                  </CardHeader>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--app-border)" vertical={false} />
                        <XAxis
                          dataKey="periodLabel"
                          tick={{ fontSize: 12, fill: 'var(--app-text-muted)' }}
                          tickLine={false}
                          axisLine={{ stroke: 'var(--app-border)' }}
                        />
                        <YAxis
                          tick={{ fontSize: 12, fill: 'var(--app-text-muted)' }}
                          tickLine={false}
                          axisLine={false}
                          tickFormatter={formatAxisCompact}
                        />
                        <Tooltip content={<ChartTooltip valueFormatter={formatVND} />} />
                        <Legend />
                        <Line
                          type="monotone"
                          dataKey="savings"
                          stroke="#0ea5e9"
                          strokeWidth={3}
                          name="Tiết kiệm"
                          dot={{ fill: '#0ea5e9', strokeWidth: 2, r: 4 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </Card>
              </div>
            </>
          )}

          {(() => {
            const rawInsights = [
              ...(trendData?.insights || []),
              ...(monthlySummaryData?.insights || []),
            ];
            const seenExact = new Set();
            const seenTopics = new Set();
            const uniqueInsights = rawInsights.filter((text) => {
              const norm = String(text || '').trim().toLowerCase();
              if (!norm || seenExact.has(norm)) return false;
              seenExact.add(norm);
              if (norm.includes('tỷ lệ tiết kiệm')) {
                if (seenTopics.has('savings_rate')) return false;
                seenTopics.add('savings_rate');
              }
              if (norm.includes('so với kỳ trước') || norm.includes('so với tháng trước')) {
                if (seenTopics.has('mom_expense')) return false;
                seenTopics.add('mom_expense');
              }
              return true;
            });

            if (uniqueInsights.length === 0) return null;

            return (
              <Card variant="glass">
                <div className="flex items-start gap-3">
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
                    style={{
                      backgroundColor: 'var(--app-warning-soft)',
                      borderColor: 'var(--app-warning-border)',
                      color: 'var(--app-warning)',
                    }}
                  >
                    <Lightbulb className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-section-title text-app-text">
                      Nhận xét nổi bật (Tháng {month}/{year})
                    </h3>
                    <ul className="mt-2 space-y-1.5 text-sm text-app-text-secondary">
                      {uniqueInsights.map((insight, index) => (
                        <li key={index}>• {insight}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </Card>
            );
          })()}

          {monthlySummaryData &&
            (monthlySummaryData.momComparison || monthlySummaryData.yoyComparison) && (
              <div className="grid gap-6 md:grid-cols-2">
                {monthlySummaryData.momComparison && (
                  <Card variant="glass">
                    <CardHeader bordered>
                      <CardTitle>So sánh với tháng trước (MoM)</CardTitle>
                      <Badge variant="neutral">{monthlySummaryData.momComparison.period}</Badge>
                    </CardHeader>
                    <div className="space-y-2.5 text-sm">
                      <div className="flex justify-between">
                        <span className="text-app-muted">Thu nhập kỳ trước:</span>
                        <span className="font-semibold ds-tabular text-app-text">
                          {formatVND(monthlySummaryData.momComparison.income)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-app-muted">Chi tiêu kỳ trước:</span>
                        <span className="font-semibold ds-tabular text-app-text">
                          {formatVND(monthlySummaryData.momComparison.expense)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-app-muted">Thay đổi thu nhập:</span>
                        <span
                          className="font-semibold ds-tabular"
                          style={{
                            color:
                              monthlySummaryData.momComparison.incomeChangePercent >= 0
                                ? 'var(--app-income-text)'
                                : 'var(--app-expense-text)',
                          }}
                        >
                          {monthlySummaryData.momComparison.incomeChangePercent >= 0 ? '+' : ''}
                          {Number(monthlySummaryData.momComparison.incomeChangePercent ?? 0).toFixed(1)}%
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-app-muted">Thay đổi chi tiêu:</span>
                        <span
                          className="font-semibold ds-tabular"
                          style={{
                            color:
                              monthlySummaryData.momComparison.expenseChangePercent >= 0
                                ? 'var(--app-expense-text)'
                                : 'var(--app-income-text)',
                          }}
                        >
                          {monthlySummaryData.momComparison.expenseChangePercent >= 0 ? '+' : ''}
                          {Number(monthlySummaryData.momComparison.expenseChangePercent ?? 0).toFixed(1)}%
                        </span>
                      </div>
                    </div>
                  </Card>
                )}

                {monthlySummaryData.yoyComparison && (
                  <Card variant="glass">
                    <CardHeader bordered>
                      <CardTitle>So sánh cùng kỳ năm trước (YoY)</CardTitle>
                      <Badge variant="neutral">{monthlySummaryData.yoyComparison.period}</Badge>
                    </CardHeader>
                    <div className="space-y-2.5 text-sm">
                      <div className="flex justify-between">
                        <span className="text-app-muted">Thu nhập năm trước:</span>
                        <span className="font-semibold ds-tabular text-app-text">
                          {formatVND(monthlySummaryData.yoyComparison.income)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-app-muted">Chi tiêu năm trước:</span>
                        <span className="font-semibold ds-tabular text-app-text">
                          {formatVND(monthlySummaryData.yoyComparison.expense)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-app-muted">Thay đổi thu nhập:</span>
                        <span
                          className="font-semibold ds-tabular"
                          style={{
                            color:
                              monthlySummaryData.yoyComparison.incomeChangePercent >= 0
                                ? 'var(--app-income-text)'
                                : 'var(--app-expense-text)',
                          }}
                        >
                          {monthlySummaryData.yoyComparison.incomeChangePercent >= 0 ? '+' : ''}
                          {Number(monthlySummaryData.yoyComparison.incomeChangePercent ?? 0).toFixed(1)}%
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-app-muted">Thay đổi chi tiêu:</span>
                        <span
                          className="font-semibold ds-tabular"
                          style={{
                            color:
                              monthlySummaryData.yoyComparison.expenseChangePercent >= 0
                                ? 'var(--app-expense-text)'
                                : 'var(--app-income-text)',
                          }}
                        >
                          {monthlySummaryData.yoyComparison.expenseChangePercent >= 0 ? '+' : ''}
                          {Number(monthlySummaryData.yoyComparison.expenseChangePercent ?? 0).toFixed(1)}%
                        </span>
                      </div>
                    </div>
                  </Card>
                )}
              </div>
            )}

          {monthlySummaryData && (
            <div className="grid gap-6 lg:grid-cols-2">
              {(monthlySummaryData.topCategories || []).length > 0 && (
                <Card variant="glass">
                  <CardHeader bordered>
                    <CardTitle>Top 3 danh mục chi nhiều nhất</CardTitle>
                  </CardHeader>
                  <div className="space-y-3">
                    {monthlySummaryData.topCategories.map((cat, idx) => (
                      <div
                        key={cat.categoryId}
                        className="flex items-center justify-between gap-3 rounded-xl border border-app-border bg-app-soft/60 p-3.5"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Badge variant="primary" size="sm">
                            #{idx + 1}
                          </Badge>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-app-text">
                              {cat.categoryName}
                            </p>
                            <p className="text-xs text-app-muted">{cat.count} giao dịch</p>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <p
                            className="font-bold ds-tabular"
                            style={{ color: 'var(--app-expense-text)' }}
                          >
                            {formatVND(cat.amount)}
                          </p>
                          <p className="text-xs ds-tabular text-app-muted">
                            {Number(cat.percentage ?? 0).toFixed(1)}% tổng chi
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>
              )}

              <Card variant="glass">
                <CardHeader bordered>
                  <CardTitle>Tỷ trọng chi tiêu tháng {month}/{year}</CardTitle>
                </CardHeader>
                <div className="space-y-3.5">
                  {(monthlySummaryData.categoryBreakdown || []).map((cat) => (
                    <div key={cat.categoryId} className="space-y-1.5">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium text-app-text">{cat.categoryName}</span>
                        <span className="font-semibold ds-tabular text-app-text">
                          {formatVND(cat.amount)}{' '}
                          <span className="text-xs font-normal text-app-muted">
                            ({Number(cat.percentage ?? 0).toFixed(1)}%)
                          </span>
                        </span>
                      </div>
                      <ProgressBar
                        value={Number(cat.percentage ?? 0)}
                        max={100}
                        variant="primary"
                        size="sm"
                      />
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          )}

          {trendData?.budgetSummary && (
            <Card variant="glass" className="space-y-5">
              <CardHeader bordered>
                <div className="flex flex-wrap items-center justify-between gap-3 w-full">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <ShieldCheck className="h-5 w-5 text-app-primary" />
                      Phân tích tuân thủ & vượt ngân sách ({trendPeriodCount}{' '}
                      {trendPeriodType === 'month' ? 'tháng' : trendPeriodType === 'quarter' ? 'quý' : 'năm'} đến T
                      {month}/{year})
                    </CardTitle>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="success" size="sm" className="ds-tabular">
                      <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                      Tuân thủ: {trendData.budgetSummary.compliantCount}
                    </Badge>
                    <Badge variant="danger" size="sm" className="ds-tabular">
                      <AlertTriangle className="mr-1 h-3.5 w-3.5" />
                      Vượt mức: {trendData.budgetSummary.exceededCount}
                    </Badge>
                    <Badge variant="primary" size="sm" className="ds-tabular">
                      Sử dụng: {Number(trendData.budgetSummary.overallPercentUsed ?? 0).toFixed(1)}%
                    </Badge>
                  </div>
                </div>
              </CardHeader>

              <div className="grid gap-6 lg:grid-cols-2">
                <div>
                  <h4 className="mb-3 text-sm font-semibold text-app-text">
                    Ngân sách vs Thực chi theo danh mục
                  </h4>
                  {(trendData.budgetSummary.categoryBreakdown || []).length > 0 ? (
                    <div className="h-80">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={trendData.budgetSummary.categoryBreakdown}
                          margin={{ top: 8, right: 12, left: 0, bottom: 24 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="var(--app-border)" vertical={false} />
                          <XAxis
                            dataKey="categoryName"
                            tick={{ fontSize: 11, fill: 'var(--app-text-muted)' }}
                            tickLine={false}
                            axisLine={{ stroke: 'var(--app-border)' }}
                            interval={0}
                            angle={-20}
                            textAnchor="end"
                            height={55}
                          />
                          <YAxis
                            tick={{ fontSize: 11, fill: 'var(--app-text-muted)' }}
                            tickLine={false}
                            axisLine={false}
                            tickFormatter={formatAxisCompact}
                          />
                          <Tooltip content={<BudgetCategoryTooltip />} cursor={{ fill: 'var(--app-soft)', opacity: 0.45 }} />
                          <Legend />
                          <Bar dataKey="budget" name="Ngân sách" fill="#6366f1" radius={[6, 6, 0, 0]} />
                          <Bar dataKey="amount" name="Thực chi" radius={[6, 6, 0, 0]}>
                            {trendData.budgetSummary.categoryBreakdown.map((entry, idx) => {
                              const color = entry.exceeded
                                ? '#f43f5e'
                                : Number(entry.percentUsed) >= 80
                                  ? '#f59e0b'
                                  : '#10b981';
                              return <Cell key={`cell-cat-${idx}`} fill={color} />;
                            })}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <p className="py-12 text-center text-sm text-app-muted">
                      Chưa có dữ liệu ngân sách trong khoảng thời gian đã chọn.
                    </p>
                  )}
                </div>

                <div>
                  <h4 className="mb-3 text-sm font-semibold text-app-text">
                    Tuân thủ ngân sách theo kỳ ({trendPeriodCount} kỳ)
                  </h4>
                  {chartData.length > 0 ? (
                    <div className="h-80">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={chartData}
                          margin={{ top: 8, right: 12, left: 0, bottom: 24 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="var(--app-border)" vertical={false} />
                          <XAxis
                            dataKey="periodLabel"
                            tick={{ fontSize: 11, fill: 'var(--app-text-muted)' }}
                            tickLine={false}
                            axisLine={{ stroke: 'var(--app-border)' }}
                          />
                          <YAxis
                            tick={{ fontSize: 11, fill: 'var(--app-text-muted)' }}
                            tickLine={false}
                            axisLine={false}
                            tickFormatter={formatAxisCompact}
                          />
                          <Tooltip content={<BudgetHistoryTooltip />} cursor={{ fill: 'var(--app-soft)', opacity: 0.45 }} />
                          <Legend />
                          <Bar dataKey="totalBudget" name="Tổng ngân sách" fill="#6366f1" radius={[6, 6, 0, 0]} />
                          <Bar dataKey="budgetedExpense" name="Tổng thực chi" radius={[6, 6, 0, 0]}>
                            {chartData.map((entry, idx) => {
                              const budget = Number(entry.totalBudget || 0);
                              const spent = Number(entry.budgetedExpense ?? entry.expense ?? 0);
                              const exceeded = spent > budget && budget > 0;
                              return <Cell key={`cell-hist-${idx}`} fill={exceeded ? '#f43f5e' : '#10b981'} />;
                            })}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <p className="py-12 text-center text-sm text-app-muted">
                      Chưa có dữ liệu ngân sách theo kỳ.
                    </p>
                  )}
                </div>
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
