import { Lightbulb, PiggyBank, TrendingDown, TrendingUp } from 'lucide-react';
import {
  Area,
  AreaChart,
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
        </div>
      )}
    </div>
  );
}
