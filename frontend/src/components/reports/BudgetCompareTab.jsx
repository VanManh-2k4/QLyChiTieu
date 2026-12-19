import { AlertTriangle, BarChart3, Lightbulb, TrendingUp, Wallet } from 'lucide-react';
import {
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
import {
  Badge,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  ChartTooltip,
  Input,
  ProgressBar,
  SkeletonCard,
} from '../ui/index.js';
import { formatAxisCompact } from './reportHelpers.js';

export function BudgetCompareTab({ year, setYear, month, setMonth, loading, budgetCompareData }) {
  const chartCategories = (budgetCompareData?.categoryBreakdown || []).filter(
    (c) => c.budget > 0
  );

  return (
    <div className="space-y-6">
      <Card variant="glass" padding="sm">
        <div className="flex flex-wrap items-end gap-4">
          <div className="w-28">
            <Input
              label="Năm"
              type="number"
              min={2000}
              max={2100}
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
            />
          </div>
          <div className="w-24">
            <Input
              label="Tháng"
              type="number"
              min={1}
              max={12}
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
            />
          </div>
        </div>
      </Card>

      {loading ? (
        <div className="space-y-6">
          <SkeletonCard rows={2} />
          <SkeletonCard rows={6} />
        </div>
      ) : budgetCompareData ? (
        <div className="space-y-6">
          {/* Remaining Budget */}
          <Card variant="glass">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
                  style={{
                    backgroundColor: 'var(--app-savings-soft)',
                    borderColor: 'var(--app-savings-border)',
                    color: 'var(--app-savings)',
                  }}
                >
                  <Wallet className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-section-title text-app-text">Ngân sách còn lại</h3>
                  <p className="text-xs text-app-muted ds-tabular">
                    Đã sử dụng {Number(budgetCompareData.totalPercentUsed ?? 0).toFixed(1)}%
                    ngân sách tháng {month}/{year}
                  </p>
                </div>
              </div>
              <p
                className="text-2xl font-bold ds-tabular"
                style={{
                  color:
                    budgetCompareData.totalRemaining >= 0
                      ? 'var(--app-income-text)'
                      : 'var(--app-expense-text)',
                }}
              >
                {formatVND(budgetCompareData.totalRemaining)}
              </p>
            </div>
            <div className="mt-4">
              <ProgressBar
                value={Number(budgetCompareData.totalPercentUsed ?? 0)}
                max={100}
                variant={
                  budgetCompareData.totalPercentUsed <= 100
                    ? 'success'
                    : budgetCompareData.totalPercentUsed <= 110
                      ? 'warning'
                      : 'danger'
                }
                size="lg"
              />
            </div>
          </Card>

          {/* Overspending Alerts */}
          {(budgetCompareData.overspendingAlerts || []).length > 0 && (
            <Card
              variant="glass"
              style={{
                backgroundColor: 'var(--app-danger-soft)',
                borderColor: 'var(--app-danger-border)',
              }}
            >
              <CardHeader>
                <div className="flex items-center gap-3">
                  <AlertTriangle
                    className="h-5 w-5 shrink-0"
                    style={{ color: 'var(--app-danger)' }}
                  />
                  <div>
                    <CardTitle>Cảnh báo vượt ngân sách</CardTitle>
                    <CardDescription>
                      {budgetCompareData.overspendingAlerts.length} danh mục vượt hạn mức
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <div className="space-y-2.5">
                {budgetCompareData.overspendingAlerts.map((alert, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between gap-3 rounded-xl border border-app-border bg-app-surface/90 px-4 py-3"
                  >
                    <div className="flex items-center gap-3">
                      <Badge variant="danger" size="sm">
                        #{index + 1}
                      </Badge>
                      <span className="text-sm font-semibold text-app-text">
                        {alert.categoryName}
                      </span>
                    </div>
                    <span
                      className="text-sm font-bold ds-tabular"
                      style={{ color: 'var(--app-danger-text)' }}
                    >
                      Vượt {formatVND(alert.overspent)} (
                      {Number(alert.overspentPercent ?? 0).toFixed(1)}%)
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Budget vs Actual Chart */}
          <Card variant="glass">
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
                  <BarChart3 className="h-5 w-5" />
                </div>
                <div>
                  <CardTitle>Ngân sách vs Thực tế</CardTitle>
                  <CardDescription>So sánh ngân sách và chi tiêu theo danh mục</CardDescription>
                </div>
              </div>
            </CardHeader>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartCategories}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--app-border)" vertical={false} />
                  <XAxis
                    dataKey="categoryName"
                    tick={{ fontSize: 11, fill: 'var(--app-text-muted)' }}
                    tickLine={false}
                    axisLine={{ stroke: 'var(--app-border)' }}
                    angle={-30}
                    textAnchor="end"
                    height={75}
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
                    dataKey="budget"
                    name="Ngân sách"
                    fill="#8b5cf6"
                    radius={[5, 5, 0, 0]}
                  />
                  <Bar dataKey="amount" name="Thực tế" radius={[5, 5, 0, 0]}>
                    {chartCategories.map((entry, index) => (
                      <Cell
                        key={`cell-${entry.categoryId || index}`}
                        fill={entry.exceeded ? '#f43f5e' : '#10b981'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* Budget History Chart */}
          {(budgetCompareData.budgetHistory || []).length > 0 && (
            <Card variant="glass">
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
                    <TrendingUp className="h-5 w-5" />
                  </div>
                  <div>
                    <CardTitle>Lịch sử tuân thủ ngân sách</CardTitle>
                    <CardDescription>6 tháng gần nhất</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={budgetCompareData.budgetHistory}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--app-border)" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 12, fill: 'var(--app-text-muted)' }}
                      tickLine={false}
                      axisLine={{ stroke: 'var(--app-border)' }}
                    />
                    <YAxis
                      tick={{ fontSize: 12, fill: 'var(--app-text-muted)' }}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(v) => `${Number(v ?? 0).toFixed(0)}%`}
                    />
                    <Tooltip
                      content={
                        <ChartTooltip
                          valueFormatter={(v) => `${Number(v ?? 0).toFixed(1)}%`}
                        />
                      }
                    />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="percentUsed"
                      stroke="#06b6d4"
                      strokeWidth={2.5}
                      name="% Đã sử dụng"
                      dot={{ fill: '#06b6d4', strokeWidth: 2, r: 3.5 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>
          )}

          {/* Insights */}
          {(budgetCompareData.insights || []).length > 0 && (
            <Card variant="glass">
              <CardHeader bordered>
                <div className="flex items-center gap-3">
                  <Lightbulb className="h-5 w-5 text-app-warning" />
                  <CardTitle>Phân tích ngân sách</CardTitle>
                </div>
              </CardHeader>
              <div className="space-y-2">
                {budgetCompareData.insights.map((insight, index) => (
                  <p key={index} className="text-sm text-app-text-secondary">
                    • {insight.message}
                  </p>
                ))}
              </div>
            </Card>
          )}

          {/* Category Breakdown */}
          <Card variant="glass">
            <CardHeader bordered>
              <CardTitle>Chi tiết theo danh mục</CardTitle>
            </CardHeader>
            <div className="space-y-3">
              {(budgetCompareData.categoryBreakdown || []).map((cat) => (
                <div
                  key={cat.categoryId}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-app-border bg-app-soft/50 p-3.5"
                >
                  <div className="min-w-[200px] flex-1 space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-semibold text-app-text">
                        {cat.categoryName}
                      </span>
                      <span className="text-xs text-app-muted">
                        {cat.count} giao dịch
                      </span>
                    </div>
                    <ProgressBar
                      value={Number(cat.percentUsed ?? 0)}
                      max={100}
                      variant={cat.exceeded ? 'danger' : 'success'}
                      size="sm"
                    />
                  </div>
                  <div className="text-right shrink-0">
                    <p
                      className="text-sm font-bold ds-tabular"
                      style={{
                        color: cat.exceeded
                          ? 'var(--app-expense-text)'
                          : 'var(--app-text)',
                      }}
                    >
                      {formatVND(cat.amount)}
                    </p>
                    {cat.budget > 0 && (
                      <p
                        className="text-xs font-medium ds-tabular"
                        style={{
                          color: cat.exceeded
                            ? 'var(--app-expense-text)'
                            : 'var(--app-income-text)',
                        }}
                      >
                        {cat.exceeded ? 'Vượt ' : 'Còn '}
                        {formatVND(Math.abs(cat.remaining))} (
                        {Number(cat.percentUsed ?? 0).toFixed(0)}%)
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
