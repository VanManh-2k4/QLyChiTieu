import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Check,
  CheckCheck,
  PartyPopper,
  Target,
  Trash2,
} from 'lucide-react';
import { notificationService } from '../services/notification.service.js';
import { formatRelativeTime, formatVND } from '../utils/format.js';
import {
  getNotificationMeta,
  parseNotificationDetails,
} from '../utils/notification.js';
import { useConfirm } from '../hooks/useConfirm.jsx';
import { useRealtime } from '../hooks/useRealtime.jsx';
import { useToast } from '../components/Toast.jsx';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  LoadingSpinner,
  Modal,
  PageHeader,
  ProgressBar,
  Tabs,
} from '../components/ui/index.js';

const FILTER_TABS = [
  { value: 'all', label: 'Tất cả' },
  { value: 'unread', label: 'Chưa đọc' },
  { value: 'budget', label: 'Ngân sách' },
  { value: 'savings', label: 'Tiết kiệm' },
];

export function Notifications() {
  const { confirm, confirmModal } = useConfirm();
  const { showSuccess, showError } = useToast();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState('all');
  const [selectedNotification, setSelectedNotification] = useState(null);

  useEffect(() => {
    fetchNotifications();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  useEffect(() => {
    const interval = setInterval(() => {
      setNotifications((prev) => [...prev]);
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  useRealtime(['notifications'], () => {
    fetchNotifications();
  });

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const params = { limit: 50, offset: 0 };
      if (filter === 'unread') {
        params.isRead = 0;
      } else if (filter === 'budget') {
        params.type = 'budget_warning,budget_exceeded';
      } else if (filter === 'savings') {
        params.type = 'savings_progress,savings_completed';
      }

      const data = await notificationService.getNotificationsFiltered(params);
      setNotifications(data.rows || []);
    } catch (error) {
      console.error('Error fetching notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsRead = async (id) => {
    try {
      await notificationService.markAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: 1 } : n))
      );
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await notificationService.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: 1 })));
      showSuccess('Đã đánh dấu tất cả thông báo là đã đọc!');
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
      showError('Không thể đánh dấu tất cả thông báo là đã đọc');
    }
  };

  const handleDelete = async (id) => {
    try {
      await notificationService.deleteNotification(id);
      setNotifications((prev) => prev.filter((n) => n.id !== id));
      showSuccess('Đã xóa thông báo thành công!');
    } catch (error) {
      console.error('Error deleting notification:', error);
      showError('Không thể xóa thông báo');
    }
  };

  const handleDeleteAll = async () => {
    const ok = await confirm({
      title: 'Xóa tất cả thông báo',
      message: 'Bạn có chắc chắn muốn xóa toàn bộ thông báo?',
      confirmText: 'Xóa tất cả',
      variant: 'danger',
    });
    if (!ok) return;
    try {
      await notificationService.deleteAll();
      setNotifications([]);
      showSuccess('Đã xóa tất cả thông báo thành công!');
    } catch (error) {
      console.error('Error deleting all notifications:', error);
      showError('Không thể xóa tất cả thông báo');
    }
  };

  const handleNotificationClick = async (notification) => {
    if (!notification.isRead) {
      await handleMarkAsRead(notification.id);
    }
    setSelectedNotification(notification);
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const selectedMeta = selectedNotification
    ? getNotificationMeta(selectedNotification.type)
    : null;
  const selectedDetails = selectedNotification
    ? parseNotificationDetails(selectedNotification)
    : null;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title="Thông báo"
        description={
          unreadCount > 0
            ? `${unreadCount} thông báo chưa đọc`
            : 'Không có thông báo chưa đọc'
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {unreadCount > 0 && (
              <Button
                variant="secondary"
                size="sm"
                leftIcon={CheckCheck}
                onClick={handleMarkAllAsRead}
              >
                Đọc tất cả
              </Button>
            )}
            {notifications.length > 0 && (
              <Button
                variant="danger-soft"
                size="sm"
                leftIcon={Trash2}
                onClick={handleDeleteAll}
              >
                Xóa tất cả
              </Button>
            )}
          </div>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          items={FILTER_TABS}
          value={filter}
          onChange={setFilter}
          layoutId="notifications-filter-tabs"
        />
        <Badge variant="neutral" className="ds-tabular">
          {notifications.length} thông báo
        </Badge>
      </div>

      {loading ? (
        <Card variant="glass" className="flex items-center justify-center py-14">
          <LoadingSpinner label="Đang tải thông báo..." />
        </Card>
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="Không có thông báo"
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((notification) => {
            const meta = getNotificationMeta(notification.type);
            const Icon = meta.icon;
            return (
              <Card
                key={notification.id}
                variant="glass"
                padding="sm"
                hoverable
                onClick={() => handleNotificationClick(notification)}
                style={
                  !notification.isRead
                    ? { borderColor: 'var(--app-primary-border)' }
                    : undefined
                }
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
                    style={{
                      backgroundColor: meta.bgVar,
                      borderColor: meta.borderVar,
                      color: meta.colorVar,
                    }}
                  >
                    <Icon className="h-5 w-5" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-app-text">
                        {notification.title}
                      </h3>
                      <Badge variant={meta.badgeVariant} size="sm">
                        {meta.label}
                      </Badge>
                      {!notification.isRead && (
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: 'var(--app-primary)' }}
                        />
                      )}
                    </div>
                    <p className="mt-1 text-sm text-app-text-secondary">
                      {notification.message}
                    </p>
                    <p className="mt-1.5 text-xs font-medium text-app-subtle">
                      {formatRelativeTime(notification.createdAt)}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {!notification.isRead && (
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        title="Đánh dấu đã đọc"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleMarkAsRead(notification.id);
                        }}
                      >
                        <Check className="h-4 w-4" />
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      title="Xóa thông báo"
                      className="text-app-muted hover:text-app-danger"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(notification.id);
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(selectedNotification)}
        onClose={() => setSelectedNotification(null)}
        size="sm"
        title={selectedNotification?.title}
        description={
          selectedNotification
            ? formatRelativeTime(selectedNotification.createdAt)
            : undefined
        }
        footer={
          <Button variant="secondary" onClick={() => setSelectedNotification(null)}>
            Đóng
          </Button>
        }
      >
        {selectedDetails && selectedMeta && (
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
                style={{
                  backgroundColor: selectedMeta.bgVar,
                  borderColor: selectedMeta.borderVar,
                  color: selectedMeta.colorVar,
                }}
              >
                <selectedMeta.icon className="h-5 w-5" />
              </div>
              <Badge variant={selectedMeta.badgeVariant}>{selectedMeta.label}</Badge>
            </div>

            <p className="text-sm leading-relaxed text-app-text-secondary">
              {selectedDetails.message}
            </p>

            {selectedDetails.percentage !== null && (
              <div className="rounded-xl border border-app-border bg-app-soft/70 p-4">
                <ProgressBar
                  value={selectedDetails.percentage}
                  max={100}
                  variant={selectedMeta.progressVariant}
                  size="lg"
                  showValue
                  label={
                    selectedDetails.type.includes('budget')
                      ? 'Tiến độ ngân sách'
                      : 'Tiến độ mục tiêu'
                  }
                />
                {selectedDetails.type === 'budget_exceeded' &&
                  selectedDetails.percentage > 100 && (
                    <p
                      className="mt-2 text-xs font-semibold"
                      style={{ color: 'var(--app-danger-text)' }}
                    >
                      Đã vượt {Math.round(selectedDetails.percentage - 100)}% so với ngân sách
                    </p>
                  )}
              </div>
            )}

            {selectedDetails.amount && (
              <div
                className="rounded-xl border p-3.5"
                style={{
                  backgroundColor: 'var(--app-danger-soft)',
                  borderColor: 'var(--app-danger-border)',
                  color: 'var(--app-danger-text)',
                }}
              >
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <AlertTriangle className="h-4 w-4" />
                  Vượt ngân sách
                </div>
                <p className="mt-1 text-xs ds-tabular">
                  Bạn đã vượt quá {formatVND(selectedDetails.amount)}
                </p>
              </div>
            )}

            {(selectedDetails.categoryName || selectedDetails.goalName) && (
              <div className="flex flex-wrap gap-2">
                {selectedDetails.categoryName && (
                  <Badge variant="neutral">
                    Danh mục: {selectedDetails.categoryName}
                  </Badge>
                )}
                {selectedDetails.goalName && (
                  <Badge variant="primary">
                    Mục tiêu: {selectedDetails.goalName}
                  </Badge>
                )}
              </div>
            )}

            {selectedDetails.type === 'savings_progress' &&
              selectedDetails.percentage !== null &&
              selectedDetails.percentage < 100 && (
                <div
                  className="rounded-xl border p-3.5"
                  style={{
                    backgroundColor: 'var(--app-savings-soft)',
                    borderColor: 'var(--app-savings-border)',
                    color: 'var(--app-savings-text)',
                  }}
                >
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <Target className="h-4 w-4" />
                    Còn {100 - selectedDetails.percentage}% để hoàn thành mục tiêu
                  </div>
                </div>
              )}

            {selectedDetails.type === 'savings_completed' && (
              <div
                className="rounded-xl border p-3.5"
                style={{
                  backgroundColor: 'var(--app-success-soft)',
                  borderColor: 'var(--app-success-border)',
                  color: 'var(--app-success-text)',
                }}
              >
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <PartyPopper className="h-4 w-4" />
                  Chúc mừng bạn đã hoàn thành mục tiêu tiết kiệm!
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      {confirmModal}
    </div>
  );
}
