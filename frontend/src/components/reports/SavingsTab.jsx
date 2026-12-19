import { Calendar as CalendarIcon, Lightbulb, PiggyBank, Sparkles, TrendingDown, TrendingUp } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatVND } from '../../utils/format.js';
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  ChartTooltip,
  EmptyState,
  Input,
  KpiCard,
  SkeletonCard,
  StaggerContainer,
  StaggerItem,
} from '../ui/index.js';
import {
  formatAxisCompact,
  getSuggestionActionText,
  getSuggestionBadgeMeta,
  getSuggestionDescription,
} from './reportHelpers.js';

export function SavingsTab({
  year,
  setYear,
  month,
  setMonth,
  loading,
  savingsData,
  onSelectSuggestion,
}) {
  const actionableSuggestions = (savingsData?.suggestions || [])
    .filter((s) => s.potentialSavings > 0)
    .sort((a, b) => b.potentialSavings - a.potentialSavings);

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
      ) : savingsData ? (
        <div className="space-y-6">
          {savingsData.totalIncome > 0 && (
            <StaggerContainer className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StaggerItem>
                <KpiCard
                  tone="income"
                  label="Thu nhập"
                  icon={TrendingUp}
                  value={formatVND(savingsData.totalIncome)}
                />
              </StaggerItem>
              <StaggerItem>
                <KpiCard
                  tone="expense"
                  label="Chi tiêu"
                  icon={TrendingDown}
                  value={formatVND(savingsData.totalExpense)}
                />
              </StaggerItem>
              <StaggerItem>
                <KpiCard
                  tone={savingsData.savings >= 0 ? 'income' : 'expense'}
                  label="Tiết kiệm"
                  icon={PiggyBank}
                  value={formatVND(savingsData.savings)}
                />
              </StaggerItem>
              <StaggerItem>
                <KpiCard
                  tone="savings"
                  label="Tỷ lệ tiết kiệm"
                  icon={TrendingUp}
                  value={`${Number(savingsData.savingsRate ?? 0).toFixed(1)}%`}
                />
              </StaggerItem>
            </StaggerContainer>
          )}

          {(savingsData.insights || []).length > 0 && (
            <Card variant="glass">
              <CardHeader bordered>
                <div className="flex items-center gap-3">
                  <Lightbulb className="h-5 w-5 text-app-warning" />
                  <div>
                    <CardTitle>Nhận xét tổng quan</CardTitle>
                    <CardDescription>Phân tích hành vi chi tiêu kỳ này</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <div className="space-y-2">
                {savingsData.insights.map((insight, index) => (
                  <p key={index} className="text-sm text-app-text-secondary">
                    • {insight.message}
                  </p>
                ))}
              </div>
            </Card>
          )}

          {savingsData.previousMonthAnalysis && (
            <Card variant="glass">
              <CardHeader bordered>
                <div className="flex items-center gap-3">
                  <CalendarIcon className="h-5 w-5 text-app-savings" />
                  <div>
                    <CardTitle>So sánh với tháng trước</CardTitle>
                    <CardDescription>Biến động chi tiêu và tỷ lệ tiết kiệm</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-app-border bg-app-soft/60 p-4">
                  <p className="text-xs text-app-muted">Chi tiêu tháng trước</p>
                  <p className="mt-1 text-lg font-bold ds-tabular text-app-text">
                    {formatVND(savingsData.previousMonthAnalysis.prevExpense)}
                  </p>
                </div>
                <div className="rounded-xl border border-app-border bg-app-soft/60 p-4">
                  <p className="text-xs text-app-muted">Chi tiêu tháng này</p>
                  <p className="mt-1 text-lg font-bold ds-tabular text-app-text">
                    {formatVND(savingsData.previousMonthAnalysis.currentExpense)}
                  </p>
                </div>
                <div className="rounded-xl border border-app-border bg-app-soft/60 p-4">
                  <p className="text-xs text-app-muted">Thay đổi chi tiêu</p>
                  <p
                    className="mt-1 text-lg font-bold ds-tabular"
                    style={{
                      color:
                        savingsData.previousMonthAnalysis.expenseChange >= 0
                          ? 'var(--app-expense-text)'
                          : 'var(--app-income-text)',
                    }}
                  >
                    {savingsData.previousMonthAnalysis.expenseChange >= 0 ? '+' : ''}
                    {Number(savingsData.previousMonthAnalysis.expenseChange ?? 0).toFixed(1)}%
                  </p>
                </div>
                <div className="rounded-xl border border-app-border bg-app-soft/60 p-4">
                  <p className="text-xs text-app-muted">Thay đổi tỷ lệ tiết kiệm</p>
                  <p
                    className="mt-1 text-lg font-bold ds-tabular"
                    style={{
                      color:
                        savingsData.previousMonthAnalysis.savingsRateChange >= 0
                          ? 'var(--app-income-text)'
                          : 'var(--app-expense-text)',
                    }}
                  >
                    {savingsData.previousMonthAnalysis.savingsRateChange >= 0 ? '+' : ''}
                    {Number(savingsData.previousMonthAnalysis.savingsRateChange ?? 0).toFixed(1)}%
                  </p>
                </div>
              </div>
            </Card>
          )}

          {savingsData.spendingHabits && (
            <div className="grid gap-6 lg:grid-cols-2">
              <Card variant="glass">
                <CardHeader bordered>
                  <CardTitle>Chi tiêu theo ngày trong tuần</CardTitle>
                </CardHeader>
                <div className="h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={Object.entries(
                        savingsData.spendingHabits.totalByDayOfWeek || {}
                      ).map(([day, amount]) => ({
                        day: ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][parseInt(day, 10)],
                        amount,
                      }))}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--app-border)" vertical={false} />
                      <XAxis
                        dataKey="day"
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
                      <Bar dataKey="amount" name="Chi tiêu" fill="#8b5cf6" radius={[5, 5, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>

              <Card variant="glass">
                <CardHeader bordered>
                  <CardTitle>Chi tiêu theo tuần trong tháng</CardTitle>
                </CardHeader>
                <div className="h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={Object.entries(
                        savingsData.spendingHabits.totalByWeek || {}
                      ).map(([week, amount]) => ({
                        week: `Tuần ${week}`,
                        amount,
                      }))}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--app-border)" vertical={false} />
                      <XAxis
                        dataKey="week"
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
                      <Bar dataKey="amount" name="Chi tiêu" fill="#ec4899" radius={[5, 5, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            </div>
          )}

          {/* Actionable Suggestions */}
          <Card variant="glass">
            <CardHeader bordered>
              <div>
                <CardTitle>Gợi ý tiết kiệm thông minh</CardTitle>
                <CardDescription>
                  {actionableSuggestions.length} đề xuất khả thi
                </CardDescription>
              </div>
              <div className="text-right">
                <p className="text-xs text-app-muted">Tiết kiệm tiềm năng</p>
                <p
                  className="text-xl font-bold ds-tabular"
                  style={{ color: 'var(--app-income-text)' }}
                >
                  {formatVND(savingsData.totalPotentialSavings)}
                </p>
              </div>
            </CardHeader>

            {actionableSuggestions.length === 0 ? (
              <EmptyState
                icon={Sparkles}
                title="Chưa có gợi ý tiết kiệm cho kỳ này"
                description="Chi tiêu của bạn đang được kiểm soát rất tốt!"
              />
            ) : (
              <div className="space-y-3">
                {actionableSuggestions.map((suggestion, index) => {
                  const badge = getSuggestionBadgeMeta(suggestion);
                  return (
                    <div
                      key={index}
                      className="flex flex-col gap-4 rounded-2xl border border-app-border bg-app-soft/60 p-4 transition-all hover:border-app-border-strong sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex items-start gap-3.5 min-w-0 flex-1">
                        <div
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
                          style={{
                            backgroundColor: 'var(--app-success-soft)',
                            borderColor: 'var(--app-success-border)',
                            color: 'var(--app-success)',
                          }}
                        >
                          <Sparkles className="h-5 w-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-bold text-app-text">
                              {getSuggestionActionText(suggestion)}
                            </p>
                            <Badge variant={badge.variant} size="sm">
                              {badge.text}
                            </Badge>
                          </div>
                          <p className="mt-1 text-xs text-app-muted">
                            {getSuggestionDescription(suggestion)}
                          </p>
                          <p className="mt-2 text-xs text-app-text-secondary">
                            Tiết kiệm dự kiến:{' '}
                            <strong
                              className="text-sm ds-tabular"
                              style={{ color: 'var(--app-income-text)' }}
                            >
                              {formatVND(suggestion.potentialSavings)}
                            </strong>
                          </p>
                        </div>
                      </div>
                      <Button
                        variant="success"
                        size="sm"
                        onClick={() => onSelectSuggestion(suggestion)}
                      >
                        Xem phân tích
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>
      ) : null}
    </div>
  );
}
