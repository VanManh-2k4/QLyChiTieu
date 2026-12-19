import { Lightbulb, PiggyBank, TrendingDown, TrendingUp } from 'lucide-react';
import { formatVND } from '../../utils/format.js';
import {
  Badge,
  Card,
  CardHeader,
  CardTitle,
  Input,
  KpiCard,
  ProgressBar,
  SkeletonCard,
  StaggerContainer,
  StaggerItem,
} from '../ui/index.js';

export function SummaryTab({ year, setYear, month, setMonth, loading, monthlySummaryData }) {
  const heatmap = monthlySummaryData?.heatmapData || [];
  const maxHeatmap = heatmap.length > 0 ? Math.max(...heatmap.map((d) => d.amount || 0)) : 0;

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
          <div className="grid gap-4 md:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <SkeletonCard key={i} rows={1} />
            ))}
          </div>
          <SkeletonCard rows={5} />
        </div>
      ) : monthlySummaryData ? (
        <div className="space-y-6">
          <StaggerContainer className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StaggerItem>
              <KpiCard
                tone="income"
                label="Thu nhập"
                icon={TrendingUp}
                value={formatVND(monthlySummaryData.summary.income)}
              />
            </StaggerItem>
            <StaggerItem>
              <KpiCard
                tone="expense"
                label="Chi tiêu"
                icon={TrendingDown}
                value={formatVND(monthlySummaryData.summary.expense)}
              />
            </StaggerItem>
            <StaggerItem>
              <KpiCard
                tone={monthlySummaryData.summary.netSavings >= 0 ? 'income' : 'expense'}
                label="Tiết kiệm ròng"
                icon={PiggyBank}
                value={formatVND(monthlySummaryData.summary.netSavings)}
              />
            </StaggerItem>
            <StaggerItem>
              <KpiCard
                tone="savings"
                label="Tỷ lệ tiết kiệm"
                icon={TrendingUp}
                value={`${monthlySummaryData.summary.savingsRate}%`}
              />
            </StaggerItem>
          </StaggerContainer>

          {(monthlySummaryData.insights || []).length > 0 && (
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
                  <h3 className="text-section-title text-app-text">Insights tháng {month}/{year}</h3>
                  <ul className="mt-2 space-y-1.5 text-sm text-app-text-secondary">
                    {monthlySummaryData.insights.map((insight, index) => (
                      <li key={index}>• {insight}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </Card>
          )}

          {/* MoM & YoY side-by-side */}
          {(monthlySummaryData.momComparison || monthlySummaryData.yoyComparison) && (
            <div className="grid gap-6 md:grid-cols-2">
              {monthlySummaryData.momComparison && (
                <Card variant="glass">
                  <CardHeader bordered>
                    <CardTitle>So sánh với tháng trước (MoM)</CardTitle>
                    <Badge variant="neutral">{monthlySummaryData.momComparison.period}</Badge>
                  </CardHeader>
                  <div className="space-y-2.5 text-sm">
                    <div className="flex justify-between">
                      <span className="text-app-muted">Thu nhập:</span>
                      <span className="font-semibold ds-tabular text-app-text">
                        {formatVND(monthlySummaryData.momComparison.income)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-app-muted">Chi tiêu:</span>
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

          {/* Top 3 + Breakdown */}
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
                <CardTitle>Chi tiêu theo danh mục</CardTitle>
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

          {/* Heatmap */}
          {heatmap.length > 0 && (
            <Card variant="glass">
              <CardHeader bordered>
                <CardTitle>Bản đồ nhiệt chi tiêu theo ngày</CardTitle>
              </CardHeader>
              <div className="grid grid-cols-7 gap-2">
                {heatmap.map((day) => {
                  const intensity = maxHeatmap > 0 ? day.amount / maxHeatmap : 0;
                  const opacity =
                    day.amount <= 0 ? 0.08 : Math.min(0.18 + intensity * 0.68, 0.86);

                  return (
                    <div
                      key={day.day}
                      title={`Ngày ${day.day}: ${formatVND(day.amount)} (${day.count} giao dịch)`}
                      className="rounded-xl border border-app-border p-2 text-center transition-transform hover:scale-[1.03]"
                      style={{
                        backgroundColor:
                          day.amount > 0
                            ? `rgba(16, 185, 129, ${opacity})`
                            : 'var(--app-surface-soft)',
                      }}
                    >
                      <p className="text-xs font-bold ds-tabular text-app-text">{day.day}</p>
                      <p className="mt-0.5 truncate text-[10px] font-medium ds-tabular text-app-text-secondary">
                        {day.amount > 0 ? formatVND(day.amount) : '—'}
                      </p>
                    </div>
                  );
                })}
              </div>
            </Card>
          )}
        </div>
      ) : null}
    </div>
  );
}
