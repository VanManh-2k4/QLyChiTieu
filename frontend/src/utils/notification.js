import { AlertTriangle, Bell, PartyPopper, TrendingUp } from 'lucide-react';

/**
 * Parse percentage, amount, category and goal names from a notification message.
 * Preserves existing regex matching logic verbatim.
 */
export function parseNotificationDetails(notification) {
  const details = {
    type: notification.type,
    title: notification.title,
    message: notification.message,
    percentage: null,
    amount: null,
    categoryName: null,
    goalName: null,
  };

  const message = notification.message || '';

  const percentageMatch = message.match(/(\d+)%/);
  if (percentageMatch) {
    details.percentage = parseInt(percentageMatch[1], 10);
  }

  const amountMatch = message.match(/([\d.,]+)\s*(?:VNĐ|VND|₫)/i);
  if (amountMatch) {
    details.amount = amountMatch[1].replace(/[.,]/g, '');
  }

  const categoryMatch = message.match(/ngân sách\s+(.+?)\s+(?:đã|đã sử dụng)/i);
  if (categoryMatch) {
    details.categoryName = categoryMatch[1];
  }

  const goalMatch = message.match(/mục tiêu\s+(.+?)(?:\.|$)/i);
  if (goalMatch) {
    details.goalName = goalMatch[1];
  }

  return details;
}

const META_MAP = {
  budget_exceeded: {
    label: 'Vượt ngân sách',
    icon: AlertTriangle,
    badgeVariant: 'danger',
    progressVariant: 'danger',
    bgVar: 'var(--app-danger-soft)',
    borderVar: 'var(--app-danger-border)',
    colorVar: 'var(--app-danger)',
    textVar: 'var(--app-danger-text)',
    gradient: 'var(--app-gradient-expense)',
  },
  budget_warning: {
    label: 'Cảnh báo ngân sách',
    icon: AlertTriangle,
    badgeVariant: 'warning',
    progressVariant: 'warning',
    bgVar: 'var(--app-warning-soft)',
    borderVar: 'var(--app-warning-border)',
    colorVar: 'var(--app-warning)',
    textVar: 'var(--app-warning-text)',
    gradient: 'linear-gradient(135deg, #f59e0b 0%, #ea580c 100%)',
  },
  savings_progress: {
    label: 'Tiến độ tiết kiệm',
    icon: TrendingUp,
    badgeVariant: 'savings',
    progressVariant: 'savings',
    bgVar: 'var(--app-savings-soft)',
    borderVar: 'var(--app-savings-border)',
    colorVar: 'var(--app-savings)',
    textVar: 'var(--app-savings-text)',
    gradient: 'var(--app-gradient-savings)',
  },
  savings_completed: {
    label: 'Hoàn thành mục tiêu',
    icon: PartyPopper,
    badgeVariant: 'success',
    progressVariant: 'success',
    bgVar: 'var(--app-success-soft)',
    borderVar: 'var(--app-success-border)',
    colorVar: 'var(--app-success)',
    textVar: 'var(--app-success-text)',
    gradient: 'var(--app-gradient-income)',
  },
};

const DEFAULT_META = {
  label: 'Thông báo',
  icon: Bell,
  badgeVariant: 'neutral',
  progressVariant: 'primary',
  bgVar: 'var(--app-surface-soft)',
  borderVar: 'var(--app-border)',
  colorVar: 'var(--app-text-muted)',
  textVar: 'var(--app-text-secondary)',
  gradient: 'var(--app-gradient-primary)',
};

export function getNotificationMeta(type) {
  return META_MAP[type] || DEFAULT_META;
}
