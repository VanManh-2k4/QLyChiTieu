import { SlidersHorizontal, Sparkles } from 'lucide-react';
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
  const allSuggestions = savingsData?.suggestions || [];
  const actionableSavings = allSuggestions.filter(
    (s) => s.suggestionKind === 'savings' && s.potentialSavings > 0
  );
  const budgetAdjustments =
    savingsData?.budgetAdjustments ||
    allSuggestions.filter((s) => s.suggestionKind === 'budget_adjustment');

  return (
    <div className="space-y-6">
      <Card variant="glass" padding="sm">
        <div className="flex flex-wrap items-end gap-4">
          <div className="w-28">
            <Input
              label="Năm"
              type="number"
              min={2000}
              max={new Date().getFullYear()}
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
            />
          </div>
          <div className="w-24">
            <Input
              label="Tháng"
              type="number"
              min={1}
              max={Number(year) >= new Date().getFullYear() ? new Date().getMonth() + 1 : 12}
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
            />
          </div>
        </div>
      </Card>

      {loading ? (
        <SkeletonCard rows={5} />
      ) : savingsData ? (
        <div className="space-y-6">
          <Card variant="glass">
            <CardHeader bordered>
              <div>
                <CardTitle>Gợi ý tiết kiệm</CardTitle>
                <CardDescription>
                  {actionableSavings.length} đề xuất tháng {month}/{year}
                </CardDescription>
              </div>
              <div className="text-right">
                <p className="text-xs text-app-muted">Tiết kiệm khả thi</p>
                <p
                  className="text-xl font-bold ds-tabular"
                  style={{ color: 'var(--app-income-text)' }}
                >
                  {formatVND(savingsData.totalPotentialSavings)}
                </p>
              </div>
            </CardHeader>

            {actionableSavings.length === 0 ? (
              <EmptyState
                icon={Sparkles}
                title="Chưa có gợi ý cắt giảm trong kỳ này"
              />
            ) : (
              <div className="space-y-3">
                {actionableSavings.map((suggestion, index) => {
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
                            {suggestion.countsTowardTotal === false && (
                              <Badge variant="neutral" size="sm">
                                Không cộng trùng
                              </Badge>
                            )}
                          </div>
                          <p className="mt-1 text-xs text-app-muted">
                            {suggestion.basis || getSuggestionDescription(suggestion)}
                          </p>
                          {suggestion.formula && (
                            <p className="mt-1 text-xs font-medium text-app-text-secondary ds-tabular">
                              Công thức: {suggestion.formula}
                            </p>
                          )}
                          <p className="mt-2 text-xs text-app-text-secondary">
                            Tiết kiệm khả thi:{' '}
                            <strong
                              className="text-sm ds-tabular"
                              style={{ color: 'var(--app-income-text)' }}
                            >
                              {formatVND(suggestion.potentialSavings)}
                            </strong>
                            {suggestion.overlapNote && (
                              <span className="ml-2 text-[11px] text-app-muted">
                                ({suggestion.overlapNote})
                              </span>
                            )}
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

          {budgetAdjustments.length > 0 && (
            <Card variant="glass">
              <CardHeader bordered>
                <div>
                  <CardTitle>Điều chỉnh ngân sách</CardTitle>
                  <CardDescription>
                    Tách riêng khỏi khoản tiết kiệm thực tế
                  </CardDescription>
                </div>
                <Badge variant="neutral" size="sm">
                  {budgetAdjustments.length} đề xuất
                </Badge>
              </CardHeader>
              <div className="space-y-3">
                {budgetAdjustments.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex flex-col gap-4 rounded-2xl border border-app-border bg-app-soft/60 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                      <div
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
                        style={{
                          backgroundColor: 'var(--app-primary-soft)',
                          borderColor: 'var(--app-primary-border)',
                          color: 'var(--app-primary)',
                        }}
                      >
                        <SlidersHorizontal className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-app-text">
                          {getSuggestionActionText(item)}
                        </p>
                        {item.basis && (
                          <p className="mt-1 text-xs text-app-muted">{item.basis}</p>
                        )}
                        {item.formula && (
                          <p className="mt-1 text-xs font-medium text-app-text-secondary ds-tabular">
                            Số liệu: {item.formula}
                          </p>
                        )}
                      </div>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => onSelectSuggestion(item)}
                    >
                      Xem chi tiết
                    </Button>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      ) : null}
    </div>
  );
}
