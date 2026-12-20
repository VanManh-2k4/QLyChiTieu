import { AlertTriangle, CheckCircle2 } from 'lucide-react';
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
import { getCurrentYear, getMaxMonthForYear } from '../../utils/dateLimit.js';
import {
  Badge,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  ChartTooltip,
  EmptyState,
  Input,
  SkeletonCard,
} from '../ui/index.js';
import { formatAxisCompact } from './reportHelpers.js';

const SEVERITY_BADGE = {
  high: { variant: 'danger', label: 'Mức cao' },
  medium: { variant: 'warning', label: 'Trung bình' },
  low: { variant: 'neutral', label: 'Thấp' },
};

export function HabitsAnomaliesTab({
  year,
  setYear,
  month,
  setMonth,
  loading,
  monthlySummaryData,
  savingsData,
  anomaliesData,
}) {
  const heatmap = monthlySummaryData?.heatmapData || [];
  const maxHeatmap = heatmap.length > 0 ? Math.max(...heatmap.map((d) => d.amount || 0)) : 0;
  const anomalies = anomaliesData?.anomalies || [];

  return (
    <div className="space-y-6">
      <Card variant="glass" padding="sm">
        <div className="flex flex-wrap items-end gap-4">
          <div className="w-28">
            <Input
              label="Năm"
              type="number"
              min={2000}
              max={getCurrentYear()}
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
            />
          </div>
          <div className="w-24">
            <Input
              label="Tháng"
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
          <SkeletonCard rows={4} />
          <div className="grid gap-6 lg:grid-cols-2">
            <SkeletonCard rows={4} />
            <SkeletonCard rows={4} />
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {heatmap.length > 0 && (() => {
            const firstWeekdayOffset = (new Date(year, month - 1, 1).getDay() + 6) % 7;
            return (
              <Card variant="glass">
                <CardHeader bordered>
                  <div>
                    <CardTitle>Bản đồ nhiệt chi tiêu theo ngày</CardTitle>
                    <CardDescription>
                      Mật độ chi tiêu theo lịch thực tế tháng {month}/{year}
                    </CardDescription>
                  </div>
                </CardHeader>
                <div className="mb-2 grid grid-cols-7 gap-2 text-center text-[11px] font-semibold uppercase tracking-wider text-app-muted">
                  <span>T2</span>
                  <span>T3</span>
                  <span>T4</span>
                  <span>T5</span>
                  <span>T6</span>
                  <span>T7</span>
                  <span>CN</span>
                </div>
                <div className="grid grid-cols-7 gap-2">
                  {Array.from({ length: firstWeekdayOffset }).map((_, idx) => (
                    <div key={`empty-${idx}`} className="rounded-xl p-2" />
                  ))}
                  {heatmap.map((day) => {
                    const intensity = maxHeatmap > 0 ? day.amount / maxHeatmap : 0;
                    const opacity =
                      day.amount <= 0 ? 0.08 : Math.min(0.18 + intensity * 0.68, 0.86);

                    return (
                      <div
                        key={day.day}
                        title={`Ngày ${day.day}/${month}/${year}: ${formatVND(day.amount)} (${day.count} giao dịch)`}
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
            );
          })()}

          {savingsData?.spendingHabits && (
            <div className="grid gap-6 lg:grid-cols-2">
              <Card variant="glass">
                <CardHeader bordered>
                  <div>
                    <CardTitle>Chi tiêu theo ngày trong tuần</CardTitle>
                  </div>
                </CardHeader>
                <div className="h-56">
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
                  <div>
                    <CardTitle>Chi tiêu theo tuần trong tháng</CardTitle>
                  </div>
                </CardHeader>
                <div className="h-56">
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

          <Card variant="glass">
            <CardHeader bordered>
              <div>
                <CardTitle>Phát hiện chi tiêu bất thường</CardTitle>
                <CardDescription>
                  Các khoản chi vượt ngưỡng trung bình hoặc đột biến trong tháng {month}/{year}
                </CardDescription>
              </div>
              {anomaliesData && (
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={anomalies.length > 0 ? 'warning' : 'success'} size="sm">
                    {anomaliesData.totalAnomalies} cảnh báo
                  </Badge>
                  {anomaliesData.highSeverityCount > 0 && (
                    <Badge variant="danger" size="sm">
                      {anomaliesData.highSeverityCount} mức cao
                    </Badge>
                  )}
                </div>
              )}
            </CardHeader>

            {anomalies.length === 0 ? (
              <EmptyState
                icon={CheckCircle2}
                title="Không phát hiện chi tiêu bất thường"
                description="Các giao dịch trong tháng này đều nằm trong biên độ ổn định."
              />
            ) : (
              <div className="space-y-3">
                {anomalies.map((item, idx) => {
                  const meta = SEVERITY_BADGE[item.severity] || SEVERITY_BADGE.low;
                  return (
                    <div
                      key={idx}
                      className="flex flex-col gap-2 rounded-2xl border border-app-border bg-app-soft/60 p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border"
                          style={{
                            backgroundColor:
                              item.severity === 'high'
                                ? 'var(--app-danger-soft)'
                                : 'var(--app-warning-soft)',
                            borderColor:
                              item.severity === 'high'
                                ? 'var(--app-danger-border)'
                                : 'var(--app-warning-border)',
                            color:
                              item.severity === 'high'
                                ? 'var(--app-danger)'
                                : 'var(--app-warning)',
                          }}
                        >
                          <AlertTriangle className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant={meta.variant} size="sm">
                              {meta.label}
                            </Badge>
                            {item.categoryName && (
                              <Badge variant="neutral" size="sm">
                                {item.categoryName}
                              </Badge>
                            )}
                            {item.date && (
                              <span className="text-xs text-app-muted ds-tabular">
                                {new Date(item.date).toLocaleDateString('vi-VN')}
                              </span>
                            )}
                          </div>
                          <p className="mt-1.5 text-sm font-medium text-app-text">
                            {item.message}
                          </p>
                          {item.basis && (
                            <p className="mt-0.5 text-xs text-app-muted">Căn cứ: {item.basis}</p>
                          )}
                          {item.note && (
                            <p className="mt-0.5 text-xs text-app-muted">Ghi chú: {item.note}</p>
                          )}
                        </div>
                      </div>
                      {(item.amount != null || item.value != null) && (
                        <p
                          className="shrink-0 text-base font-bold ds-tabular"
                          style={{ color: 'var(--app-expense-text)' }}
                        >
                          {formatVND(item.amount ?? item.value)}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
