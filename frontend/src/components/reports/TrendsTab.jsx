import { Lightbulb, PiggyBank, TrendingDown, TrendingUp } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatVND } from '../../utils/format.js';
import {
  Badge,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  ChartTooltip,
  KpiCard,
  Select,
  SkeletonCard,
  StaggerContainer,
  StaggerItem,
} from '../ui/index.js';
import { formatAxisCompact } from './reportHelpers.js';

export function TrendsTab({
  trendPeriodType,
  setTrendPeriodType,
  trendPeriodCount,
  setTrendPeriodCount,
  loading,
  trendData,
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
              label="Loại kỳ"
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
      ) : trendData ? (
        <div className="space-y-6">
          {/* Health Score */}
          <Card variant="glass">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="text-section-title text-app-text">Điểm sức khỏe tài chính</h3>
                <p className="mt-1 text-sm text-app-muted">
                  Đánh giá tổng quan dựa trên tỷ lệ tiết kiệm, xu hướng chi và tuân thủ ngân sách.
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

          {/* 4 KPIs */}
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

          {/* Insights */}
          {(trendData.insights || []).length > 0 && (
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
                  <h3 className="text-section-title text-app-text">Nhận xét nhanh</h3>
                  <ul className="mt-2 space-y-1.5 text-sm text-app-text-secondary">
                    {trendData.insights.map((insight, index) => (
                      <li key={index}>• {insight}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </Card>
          )}

          {/* Area Chart */}
          <Card variant="glass">
            <CardHeader bordered>
              <div>
                <CardTitle>Xu hướng Thu nhập - Chi tiêu</CardTitle>
                <CardDescription>So sánh thu nhập và chi tiêu qua các kỳ</CardDescription>
              </div>
            </CardHeader>
            <div className="h-80">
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

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Savings Trend Chart */}
            <Card variant="glass">
              <CardHeader bordered>
                <div>
                  <CardTitle>Xu hướng Tiết kiệm</CardTitle>
                  <CardDescription>Theo dõi số tiền tiết kiệm qua các kỳ</CardDescription>
                </div>
              </CardHeader>
              <div className="h-64">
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

            {/* Budget Compliance Chart */}
            <Card variant="glass">
              <CardHeader bordered>
                <div>
                  <CardTitle>Tuân thủ Ngân sách</CardTitle>
                  <CardDescription>So sánh ngân sách kế hoạch với chi tiêu thực tế</CardDescription>
                </div>
              </CardHeader>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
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
                    <Tooltip
                      cursor={{ fill: 'var(--app-primary-soft)' }}
                      content={<ChartTooltip valueFormatter={formatVND} />}
                    />
                    <Legend />
                    <Bar
                      dataKey="totalBudget"
                      fill="#6366f1"
                      name="Ngân sách"
                      radius={[5, 5, 0, 0]}
                    />
                    <Bar
                      dataKey="expense"
                      fill="#f43f5e"
                      name="Thực tế"
                      radius={[5, 5, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          {/* YoY Comparison */}
          {(trendData.yoyComparison || []).length > 0 && (
            <Card variant="glass">
              <CardHeader bordered>
                <CardTitle>So sánh cùng kỳ năm trước (YoY)</CardTitle>
              </CardHeader>
              <div className="grid gap-4 md:grid-cols-2">
                {trendData.yoyComparison.map((yoy, index) => (
                  <div
                    key={index}
                    className="rounded-xl border border-app-border bg-app-soft/70 p-4 space-y-2 text-sm"
                  >
                    <p className="font-semibold text-app-text">Kỳ: {yoy.period}</p>
                    <div className="flex justify-between">
                      <span className="text-app-muted">Chi tiêu năm trước:</span>
                      <span className="font-semibold ds-tabular text-app-text">
                        {formatVND(yoy.expense)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-app-muted">Thay đổi chi tiêu:</span>
                      <span
                        className="font-semibold ds-tabular"
                        style={{
                          color:
                            yoy.expenseChangePercent >= 0
                              ? 'var(--app-expense-text)'
                              : 'var(--app-income-text)',
                        }}
                      >
                        {yoy.expenseChangePercent >= 0 ? '+' : ''}
                        {Number(yoy.expenseChangePercent ?? 0).toFixed(1)}%
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-app-muted">Thay đổi thu nhập:</span>
                      <span
                        className="font-semibold ds-tabular"
                        style={{
                          color:
                            yoy.incomeChangePercent >= 0
                              ? 'var(--app-income-text)'
                              : 'var(--app-expense-text)',
                        }}
                      >
                        {yoy.incomeChangePercent >= 0 ? '+' : ''}
                        {Number(yoy.incomeChangePercent ?? 0).toFixed(1)}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Category Trends */}
          <Card variant="glass">
            <CardHeader bordered>
              <CardTitle>Xu hướng theo danh mục</CardTitle>
            </CardHeader>
            <div className="divide-y divide-app-border">
              {(trendData.categoryTrendAnalysis || []).map((cat) => (
                <div
                  key={cat.categoryId}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-app-text">{cat.categoryName}</p>
                    <p className="text-xs ds-tabular text-app-muted">
                      {formatVND(cat.firstAmount)} → {formatVND(cat.lastAmount)} (TB:{' '}
                      {formatVND(cat.avgAmount)})
                    </p>
                  </div>
                  <Badge
                    variant={
                      cat.trend === 'increasing'
                        ? 'danger'
                        : cat.trend === 'decreasing'
                          ? 'success'
                          : 'neutral'
                    }
                    className="ds-tabular"
                  >
                    {cat.trend === 'increasing'
                      ? 'Tăng'
                      : cat.trend === 'decreasing'
                        ? 'Giảm'
                        : 'Ổn định'}{' '}
                    ({Math.abs(Number(cat.changePercent ?? 0)).toFixed(1)}%)
                  </Badge>
                </div>
              ))}
            </div>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
