export const REPORT_COLORS = [
  '#6366f1',
  '#8b5cf6',
  '#ec4899',
  '#f97316',
  '#14b8a6',
  '#22c55e',
  '#eab308',
  '#06b6d4',
];

export function formatAxisCompact(v) {
  const num = Number(v || 0);
  if (num >= 1e6) return `${(num / 1e6).toFixed(1)}M`;
  if (num >= 1e3) return `${(num / 1e3).toFixed(0)}k`;
  return String(num);
}

export function getSuggestionActionText(suggestion) {
  if (!suggestion) return 'Gợi ý tiết kiệm';
  switch (suggestion.type) {
    case 'high_spending':
      return `Giảm chi tiêu trong "${suggestion.categoryName}"`;
    case 'large_transactions':
      return `Xem xét lại các giao dịch lớn trong "${suggestion.categoryName}"`;
    case 'budget_exceeded':
      return `Cắt giảm chi tiêu "${suggestion.categoryName}" đã vượt ngân sách`;
    case 'subscription':
      return suggestion.cycleType === 'monthly'
        ? `Hủy bỏ khoản định kỳ hàng tháng: "${suggestion.note}"`
        : suggestion.cycleType === 'weekly'
          ? `Hủy bỏ khoản định kỳ hàng tuần: "${suggestion.note}"`
          : suggestion.cycleType === 'quarterly'
            ? `Hủy bỏ khoản định kỳ hàng quý: "${suggestion.note}"`
            : suggestion.cycleType === 'yearly'
              ? `Hủy bỏ khoản định kỳ hàng năm: "${suggestion.note}"`
              : suggestion.cycleType === 'regular'
                ? `Hủy bỏ khoản định kỳ (${suggestion.cycleDescription}): "${suggestion.note}"`
                : `Hủy bỏ khoản lặp lại: "${suggestion.note}"`;
    case 'trend_increasing':
      return `Kiểm soát chi tiêu "${suggestion.categoryName}" đang tăng ${Number(suggestion.changePercent ?? 0).toFixed(1)}%`;
    case 'trend_decreasing':
      return `Tiếp tục duy trì "${suggestion.categoryName}" đang giảm ${Math.abs(Number(suggestion.changePercent ?? 0)).toFixed(1)}%`;
    case 'budget_increase':
      return `Tăng ngân sách cho "${suggestion.categoryName}"`;
    case 'budget_decrease':
      return `Giảm ngân sách cho "${suggestion.categoryName}"`;
    case 'no_budget':
      return `Tạo ngân sách cho "${suggestion.categoryName}"`;
    case 'outlier':
      return `Kiểm tra ${suggestion.outlierCount} giao dịch bất thường trong "${suggestion.categoryName}"`;
    case 'month_over_month_increase':
      return 'Kiểm soát chi tiêu tăng so với tháng trước';
    case 'month_over_month_decrease':
      return 'Tiếp tục duy trì chi tiêu giảm';
    case 'savings_rate_decrease':
      return 'Tăng tỷ lệ tiết kiệm';
    case 'weekend_spending_high':
      return 'Lập kế hoạch chi tiêu cuối tuần';
    case 'high_spending_week':
      return 'Kiểm soát chi tiêu tuần cao nhất';
    case 'reduce_discretionary':
      return 'Giảm chi tiêu không cần thiết';
    case 'optimize_flexible_spending':
      return 'Tối ưu hóa chi tiêu linh hoạt';
    default:
      return suggestion.suggestion || 'Gợi ý tiết kiệm';
  }
}

export function getSuggestionDescription(suggestion) {
  if (!suggestion) return 'Gợi ý tiết kiệm';
  switch (suggestion.type) {
    case 'high_spending':
      return 'Danh mục này có khoản chi cao bất thường';
    case 'large_transactions':
      return 'Có giao dịch lớn cần xem xét';
    case 'budget_exceeded':
      return 'Đã vượt quá ngân sách định trước';
    case 'subscription':
      return 'Phát hiện khoản chi định kỳ';
    case 'trend_increasing':
      return `Chi tiêu tăng ${Number(suggestion.changePercent ?? 0).toFixed(1)}%`;
    case 'trend_decreasing':
      return `Chi tiêu giảm ${Math.abs(Number(suggestion.changePercent ?? 0)).toFixed(1)}%`;
    case 'budget_increase':
      return 'Thường xuyên vượt ngân sách';
    case 'budget_decrease':
      return 'Thường xuyên dư ngân sách';
    case 'no_budget':
      return 'Chưa có ngân sách';
    case 'outlier':
      return 'Phát hiện giao dịch bất thường';
    case 'month_over_month_increase':
      return `Chi tiêu tăng ${suggestion.suggestion?.match(/\d+\.?\d*/)?.[0] || ''}% so với tháng trước`;
    case 'month_over_month_decrease':
      return 'Chi tiêu giảm tích cực';
    case 'savings_rate_decrease':
      return 'Tỷ lệ tiết kiệm giảm';
    case 'weekend_spending_high':
      return 'Chi tiêu cuối tuần cao';
    case 'high_spending_week':
      return 'Tuần có chi tiêu cao nhất';
    case 'reduce_discretionary':
      return 'Chi tiêu không cần thiết cao';
    case 'optimize_flexible_spending':
      return 'Có thể tối ưu hóa chi tiêu';
    default:
      return 'Gợi ý tiết kiệm';
  }
}

export function getSuggestionBadgeMeta(suggestion) {
  if (suggestion?.priority === 'high') {
    return { text: 'Ưu tiên cao', variant: 'danger' };
  }
  if (suggestion?.priority === 'medium') {
    return { text: 'Theo dõi', variant: 'warning' };
  }
  if (
    suggestion?.type === 'subscription' ||
    suggestion?.type === 'large_transactions' ||
    suggestion?.type === 'outlier'
  ) {
    return { text: 'Giao dịch lớn', variant: 'info' };
  }
  return { text: 'Có thể tiết kiệm', variant: 'success' };
}
