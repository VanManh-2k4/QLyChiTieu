import { Sparkles } from 'lucide-react';
import { formatVND } from '../../utils/format.js';
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  SkeletonCard,
} from '../ui/index.js';
import {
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
        <SkeletonCard rows={5} />
      ) : savingsData ? (
        <Card variant="glass">
          <CardHeader bordered>
            <div>
              <CardTitle>Gợi ý tiết kiệm thông minh</CardTitle>
              <CardDescription>
                {actionableSuggestions.length} đề xuất khả thi giúp tối ưu chi tiêu tháng {month}/{year}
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
      ) : null}
    </div>
  );
}
