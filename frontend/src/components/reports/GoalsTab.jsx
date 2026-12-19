import { AlertCircle, CheckCircle2, Lightbulb, Target, TrendingUp } from 'lucide-react';
import {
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
  EmptyState,
  KpiCard,
  ProgressBar,
  SkeletonCard,
  StaggerContainer,
  StaggerItem,
} from '../ui/index.js';
import { REPORT_COLORS, formatAxisCompact } from './reportHelpers.js';

export function GoalsTab({ loading, goalsData }) {
  // Merge historicalProgress across goals by label so multi-line chart connects cleanly
  const goalsWithHistory = (goalsData?.goals || []).filter(
    (g) => g.historicalProgress && g.historicalProgress.length > 0
  );
  const mergedHistoryMap = new Map();
  goalsWithHistory.forEach((goal) => {
    goal.historicalProgress.forEach((hp) => {
      const existing = mergedHistoryMap.get(hp.label) || { label: hp.label };
      existing[`goal_${goal.id}`] = hp.amount;
      mergedHistoryMap.set(hp.label, existing);
    });
  });
  const mergedHistoryData = Array.from(mergedHistoryMap.values());

  return (
    <div className="space-y-6">
      {loading ? (
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <SkeletonCard key={i} rows={1} />
            ))}
          </div>
          <SkeletonCard rows={4} />
        </div>
      ) : goalsData ? (
        <div className="space-y-6">
          <StaggerContainer className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StaggerItem>
              <KpiCard
                tone="primary"
                label="Tổng mục tiêu"
                icon={Target}
                value={goalsData.summary.totalGoals}
              />
            </StaggerItem>
            <StaggerItem>
              <KpiCard
                tone="income"
                label="Đã hoàn thành"
                icon={CheckCircle2}
                value={goalsData.summary.completedGoals}
              />
            </StaggerItem>
            <StaggerItem>
              <KpiCard
                tone="savings"
                label="Đang thực hiện"
                icon={TrendingUp}
                value={goalsData.summary.activeGoals}
              />
            </StaggerItem>
            <StaggerItem>
              <KpiCard
                tone={goalsData.summary.offTrackGoals > 0 ? 'expense' : 'income'}
                label="Cần chú ý"
                icon={AlertCircle}
                value={goalsData.summary.offTrackGoals}
              />
            </StaggerItem>
          </StaggerContainer>

          <Card variant="glass">
            <CardHeader bordered>
              <div className="flex items-center gap-3">
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
                  style={{
                    backgroundColor: 'var(--app-success-soft)',
                    borderColor: 'var(--app-success-border)',
                    color: 'var(--app-success)',
                  }}
                >
                  <Target className="h-5 w-5" />
                </div>
                <div>
                  <CardTitle>Tổng tiến độ mục tiêu</CardTitle>
                  <CardDescription className="ds-tabular">
                    {formatVND(goalsData.summary.totalCurrentAmount)} /{' '}
                    {formatVND(goalsData.summary.totalTargetAmount)}
                  </CardDescription>
                </div>
              </div>
              <Badge variant="success" className="ds-tabular">
                {Number(goalsData.summary.overallProgress ?? 0).toFixed(1)}%
              </Badge>
            </CardHeader>
            <ProgressBar
              value={Number(goalsData.summary.overallProgress ?? 0)}
              max={100}
              variant="success"
              size="lg"
            />
          </Card>

          {goalsData.goals.length === 0 ? (
            <EmptyState
              icon={Target}
              title="Chưa có mục tiêu tiết kiệm nào"
              description="Tạo mục tiêu ở trang Tiết kiệm để theo dõi phân tích tiến độ tại đây."
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {goalsData.goals.map((goal) => (
                <Card key={goal.id} variant="glass" className="ds-hover-lift">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h4 className="truncate text-base font-bold text-app-text">
                        {goal.name}
                      </h4>
                      <p className="text-xs text-app-muted">{goal.walletName}</p>
                    </div>
                    <Badge
                      variant={
                        goal.status === 'completed'
                          ? 'success'
                          : goal.status === 'active'
                            ? 'primary'
                            : 'danger'
                      }
                      size="sm"
                      dot
                    >
                      {goal.status === 'completed'
                        ? 'Đã hoàn thành'
                        : goal.status === 'active'
                          ? 'Đang thực hiện'
                          : 'Quá hạn'}
                    </Badge>
                  </div>

                  <div className="mt-4">
                    <p className="text-2xl font-bold ds-tabular text-app-text">
                      {formatVND(goal.currentAmount)}
                    </p>
                    <p className="text-xs ds-tabular text-app-muted">
                      / {formatVND(goal.targetAmount)}
                    </p>
                  </div>

                  <div className="mt-4">
                    <ProgressBar
                      value={Number(goal.progress ?? 0)}
                      max={100}
                      variant={goal.progress >= 100 ? 'success' : 'primary'}
                      size="md"
                      showValue
                      label="Tiến độ"
                    />
                  </div>

                  <div className="mt-4 space-y-1.5 rounded-xl border border-app-border bg-app-soft/60 p-3 text-xs">
                    <div className="flex justify-between">
                      <span className="text-app-muted">Còn thiếu:</span>
                      <span
                        className="font-semibold ds-tabular"
                        style={{ color: 'var(--app-expense-text)' }}
                      >
                        {formatVND(goal.remainingAmount)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-app-muted">Ngày còn lại:</span>
                      <span className="font-semibold ds-tabular text-app-text">
                        {goal.daysUntilTarget} ngày
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-app-muted">Tốc độ hiện tại:</span>
                      <span className="font-semibold ds-tabular text-app-text">
                        {formatVND(goal.dailySavingsRate)}/ngày
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-app-muted">Cần tiết kiệm:</span>
                      <span
                        className="font-semibold ds-tabular"
                        style={{
                          color: goal.onTrack
                            ? 'var(--app-income-text)'
                            : 'var(--app-expense-text)',
                        }}
                      >
                        {formatVND(goal.requiredDailyRate)}/ngày
                      </span>
                    </div>
                    {goal.estimatedCompletionDate && (
                      <div className="flex justify-between">
                        <span className="text-app-muted">Dự kiến hoàn thành:</span>
                        <span className="font-semibold ds-tabular text-app-text">
                          {new Date(goal.estimatedCompletionDate).toLocaleDateString('vi-VN')}
                        </span>
                      </div>
                    )}
                  </div>

                  {!goal.onTrack && goal.status === 'active' && (
                    <div
                      className="mt-3 rounded-xl border px-3 py-2 text-xs font-semibold"
                      style={{
                        backgroundColor: 'var(--app-warning-soft)',
                        borderColor: 'var(--app-warning-border)',
                        color: 'var(--app-warning-text)',
                      }}
                    >
                      Cần tăng tốc độ tiết kiệm để đạt mục tiêu đúng hạn.
                    </div>
                  )}
                </Card>
              ))}
            </div>
          )}

          {(goalsData.insights || []).length > 0 && (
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
                <div className="flex-1 space-y-2">
                  <h3 className="text-section-title text-app-text">Phân tích mục tiêu</h3>
                  {goalsData.insights.map((insight, index) => (
                    <p key={index} className="text-sm text-app-text-secondary">
                      • {insight.message}
                    </p>
                  ))}
                </div>
              </div>
            </Card>
          )}

          {(goalsData.recommendations || []).length > 0 && (
            <Card variant="glass">
              <CardHeader bordered>
                <div>
                  <CardTitle>Gợi ý ưu tiên</CardTitle>
                  <CardDescription>Các mục tiêu cần chú ý nhất</CardDescription>
                </div>
              </CardHeader>
              <div className="space-y-2.5">
                {goalsData.recommendations.map((rec, index) => (
                  <div
                    key={index}
                    className="flex items-start gap-3 rounded-xl border p-3.5"
                    style={{
                      backgroundColor: 'var(--app-primary-soft)',
                      borderColor: 'var(--app-primary-border)',
                    }}
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full ds-bg-primary-gradient text-xs font-bold text-white">
                      {index + 1}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-app-text">{rec.goalName}</p>
                      <p className="text-xs text-app-text-secondary">{rec.message}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {mergedHistoryData.length > 0 && (
            <Card variant="glass">
              <CardHeader bordered>
                <div>
                  <CardTitle>Lịch sử tiến độ</CardTitle>
                  <CardDescription>Tiến độ tiết kiệm 6 tháng gần nhất</CardDescription>
                </div>
              </CardHeader>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={mergedHistoryData}>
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
                      tickFormatter={formatAxisCompact}
                    />
                    <Tooltip content={<ChartTooltip valueFormatter={formatVND} />} />
                    <Legend />
                    {goalsWithHistory.map((goal, index) => (
                      <Line
                        key={goal.id}
                        type="monotone"
                        dataKey={`goal_${goal.id}`}
                        stroke={REPORT_COLORS[index % REPORT_COLORS.length]}
                        strokeWidth={2.5}
                        name={goal.name}
                        dot={{ r: 3 }}
                        connectNulls
                      />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>
          )}
        </div>
      ) : null}
    </div>
  );
}
