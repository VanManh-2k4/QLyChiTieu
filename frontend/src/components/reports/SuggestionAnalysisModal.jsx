import { useNavigate } from 'react-router-dom';
import { AlertCircle, BarChart3, Target, Wallet, Zap } from 'lucide-react';
import { formatVND } from '../../utils/format.js';
import { Badge, Button, Modal, Skeleton } from '../ui/index.js';
import {
  getSuggestionActionText,
  getSuggestionBadgeMeta,
  getSuggestionDescription,
} from './reportHelpers.js';

export function SuggestionAnalysisModal({
  open,
  data,
  loadingTransactions,
  categoryTransactions,
  onClose,
}) {
  const navigate = useNavigate();

  if (!data) return null;

  const badge = getSuggestionBadgeMeta(data);
  const actionText = getSuggestionActionText(data);
  const isBudgetAdjustment = data.suggestionKind === 'budget_adjustment';
  const transactionsToShow =
    data.relatedTransactions && data.relatedTransactions.length > 0
      ? data.relatedTransactions
      : categoryTransactions || [];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isBudgetAdjustment ? 'Chi tiết đề xuất ngân sách' : 'Phân tích gợi ý tiết kiệm'}
      size="lg"
      footer={
        <>
          {(data.action === 'adjust_budget' || data.action === 'create_budget') && (
            <Button
              leftIcon={Zap}
              onClick={() => {
                onClose();
                navigate('/budget');
              }}
            >
              {data.action === 'create_budget' ? 'Tạo ngân sách' : 'Điều chỉnh ngân sách'}
            </Button>
          )}
          {(data.action === 'review_category' ||
            data.action === 'review_transactions' ||
            data.action === 'review_subscription') && (
            <Button
              leftIcon={Wallet}
              onClick={() => {
                onClose();
                navigate('/transactions');
              }}
            >
              {data.actionLabel || 'Mở trang Giao dịch'}
            </Button>
          )}
          <Button variant="secondary" onClick={onClose}>
            Đóng
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={badge.variant}>{badge.text}</Badge>
          <span className="text-xs font-medium text-app-muted">
            {data.priority === 'high'
              ? 'Ưu tiên cao'
              : data.priority === 'medium'
                ? 'Ưu tiên trung bình'
                : 'Ưu tiên thấp'}
          </span>
        </div>

        <div
          className="rounded-2xl border p-4"
          style={{
            backgroundColor: 'var(--app-success-soft)',
            borderColor: 'var(--app-success-border)',
          }}
        >
          <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-app-text">
            <Target className="h-4 w-4" style={{ color: 'var(--app-success)' }} />
            Tổng quan gợi ý
          </div>
          <p className="text-sm font-medium text-app-text-secondary">{actionText}</p>
          <div className="mt-3 flex items-center justify-between rounded-xl border border-app-border bg-app-surface/90 p-3.5">
            <div>
              <p className="text-xs text-app-muted">
                {isBudgetAdjustment ? 'Ảnh hưởng khoản tiết kiệm thực tế' : 'Tiết kiệm khả thi'}
              </p>
              <p
                className="text-xl font-bold ds-tabular"
                style={{
                  color: isBudgetAdjustment ? 'var(--app-text)' : 'var(--app-income-text)',
                }}
              >
                {formatVND(data.potentialSavings || 0)}
              </p>
              {data.overlapNote && (
                <p className="mt-1 text-[11px] text-app-muted">{data.overlapNote}</p>
              )}
            </div>
            <Badge variant={badge.variant}>
              {data.priority === 'high'
                ? 'Cao'
                : data.priority === 'medium'
                  ? 'Trung bình'
                  : 'Thấp'}
            </Badge>
          </div>
        </div>

        <div className="rounded-2xl border border-app-border bg-app-soft/60 p-4 space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-app-text">
            <AlertCircle className="h-4 w-4 text-app-info" />
            Căn cứ &amp; Lý do đề xuất
          </div>
          <p className="text-sm text-app-text-secondary">{data.reason || data.suggestion}</p>
          {data.basis && (
            <p className="text-xs text-app-muted">
              <strong>Căn cứ dữ liệu:</strong> {data.basis}
            </p>
          )}
          {data.formula && (
            <p className="text-xs text-app-muted ds-tabular">
              <strong>Công thức tính:</strong> {data.formula}
            </p>
          )}
          {!data.basis && (
            <p className="text-xs text-app-muted">
              <strong>Chi tiết:</strong> {getSuggestionDescription(data)}
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-app-border bg-app-soft/60 p-4 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-app-text">
            <BarChart3 className="h-4 w-4 text-app-primary" />
            So sánh thực tế &amp; mốc đối chiếu
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-app-border bg-app-surface p-3">
              <p className="text-xs text-app-muted">Chi tiêu thực tế</p>
              <p className="mt-1 text-base font-bold ds-tabular text-app-text">
                {data.currentAmount != null
                  ? formatVND(data.currentAmount)
                  : data.spent != null
                    ? formatVND(data.spent)
                    : data.amount != null
                      ? formatVND(data.amount)
                      : '—'}
              </p>
            </div>
            <div className="rounded-xl border border-app-border bg-app-surface p-3">
              <p className="text-xs text-app-muted">
                {data.baselineLabel || 'Ngân sách / Mức đối chiếu'}
              </p>
              <p className="mt-1 text-base font-bold ds-tabular text-app-text">
                {data.type === 'subscription'
                  ? `${data.count || 0} lần (tổng ${formatVND(data.totalAmount || 0)})`
                  : data.baselineAmount != null
                    ? formatVND(data.baselineAmount)
                    : data.budget != null
                      ? formatVND(data.budget)
                      : data.prevAmount != null
                        ? formatVND(data.prevAmount)
                        : data.prevExpense != null
                          ? formatVND(data.prevExpense)
                          : 'Chưa thiết lập'}
              </p>
            </div>
          </div>

          {data.overspent && (
            <p className="text-xs font-semibold" style={{ color: 'var(--app-danger-text)' }}>
              Vượt ngân sách: {formatVND(data.overspent)}
            </p>
          )}
          {data.changePercent !== undefined && data.changePercent !== null && (
            <p className="text-xs font-semibold" style={{ color: 'var(--app-warning-text)' }}>
              Thay đổi: {data.changePercent > 0 ? '+' : ''}
              {Number(data.changePercent).toFixed(1)}%
            </p>
          )}
          {data.expenseChange !== undefined && data.expenseChange !== null && (
            <p className="text-xs font-semibold" style={{ color: 'var(--app-warning-text)' }}>
              Thay đổi chi tiêu: {data.expenseChange > 0 ? '+' : ''}
              {Number(data.expenseChange).toFixed(1)}%
            </p>
          )}
        </div>

        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-app-text">
            <Wallet className="h-4 w-4 text-app-primary" />
            Giao dịch liên quan
          </div>
          {loadingTransactions ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-12 w-full" rounded="rounded-xl" />
              ))}
            </div>
          ) : transactionsToShow.length > 0 ? (
            <div className="max-h-56 space-y-2 overflow-y-auto ds-scrollbar pr-1">
              {transactionsToShow.slice(0, 10).map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-app-border bg-app-surface px-3.5 py-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-app-text">
                      {t.note || t.description || 'Không có ghi chú'}
                    </p>
                    <p className="text-xs text-app-muted">
                      {new Date(t.date).toLocaleDateString('vi-VN')}
                    </p>
                  </div>
                  <p
                    className="text-sm font-bold ds-tabular shrink-0"
                    style={{ color: 'var(--app-expense-text)' }}
                  >
                    {formatVND(t.amount)}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="rounded-xl border border-dashed border-app-border py-6 text-center text-xs text-app-muted">
              Không có giao dịch liên quan trong kỳ này.
            </p>
          )}
        </div>
      </div>
    </Modal>
  );
}
