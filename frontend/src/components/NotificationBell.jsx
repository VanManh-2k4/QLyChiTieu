import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Check,
  CheckCheck,
  PartyPopper,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import { notificationService } from '../services/notification.service.js';
import { formatRelativeTime, formatVND } from '../utils/format.js';
import { useRealtime } from '../hooks/useRealtime.jsx';
import {
  getNotificationMeta,
  parseNotificationDetails,
} from '../utils/notification.js';
import { Badge } from './ui/Badge.jsx';
import { Button } from './ui/Button.jsx';
import { Modal } from './ui/Modal.jsx';
import { LoadingSpinner, MOTION_EASE } from './ui/Motion.jsx';
import { ProgressBar } from './ui/ProgressBar.jsx';

export function NotificationBell() {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [selectedNotification, setSelectedNotification] = useState(null);
  const dropdownRef = useRef(null);

  useEffect(() => {
    fetchNotifications();
    fetchUnreadCount();

    const timeUpdateInterval = setInterval(() => {
      setNotifications((prev) => [...prev]);
    }, 30000);

    return () => {
      clearInterval(timeUpdateInterval);
    };
  }, []);

  useRealtime(['notifications'], () => {
    fetchUnreadCount();
    fetchNotifications();
  });

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setIsOpen(false);
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const data = await notificationService.getNotifications({ limit: 5, offset: 0 });
      setNotifications(data.rows || []);
    } catch (error) {
      console.error('Error fetching notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchUnreadCount = async () => {
    try {
      const count = await notificationService.getUnreadCount();
      setUnreadCount(count);
    } catch (error) {
      console.error('Error fetching unread count:', error);
    }
  };

  const handleMarkAsRead = async (id) => {
    try {
      await notificationService.markAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: 1 } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await notificationService.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: 1 })));
      setUnreadCount(0);
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
    }
  };

  const handleDelete = async (id) => {
    try {
      await notificationService.deleteNotification(id);
      const deleted = notifications.find((n) => n.id === id);
      setNotifications((prev) => prev.filter((n) => n.id !== id));
      if (deleted && !deleted.isRead) {
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }
    } catch (error) {
      console.error('Error deleting notification:', error);
    }
  };

  const handleDeleteAll = async () => {
    try {
      await notificationService.deleteAll();
      setNotifications([]);
      setUnreadCount(0);
    } catch (error) {
      console.error('Error deleting all notifications:', error);
    }
  };

  const handleToggle = () => {
    const next = !isOpen;
    setIsOpen(next);
    if (next) {
      fetchNotifications();
    }
  };

  const handleNotificationClick = async (notification) => {
    if (!notification.isRead) {
      await handleMarkAsRead(notification.id);
    }
    setSelectedNotification(notification);
    setIsOpen(false);
  };

  const selectedMeta = selectedNotification
    ? getNotificationMeta(selectedNotification.type)
    : null;
  const selectedDetails = selectedNotification
    ? parseNotificationDetails(selectedNotification)
    : null;

  return (
    <div className="relative" ref={dropdownRef} data-ds="">
      <button
        type="button"
        onClick={handleToggle}
        aria-label="Thông báo"
        aria-expanded={isOpen}
        className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-transparent text-app-text-secondary transition-all duration-200 hover:border-app-border hover:bg-app-soft/80 hover:text-app-text ds-focus-ring"
      >
        <Bell className="h-[19px] w-[19px]" />
        {unreadCount > 0 && (
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="absolute -right-0.5 -top-0.5 flex h-5 min-w-[20px] items-center justify-center rounded-full px-1 text-[10px] font-bold text-white shadow-ds-sm ds-tabular"
            style={{ backgroundImage: 'var(--app-gradient-expense)' }}
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </motion.span>
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={{ duration: 0.18, ease: MOTION_EASE }}
            className="fixed left-3 right-3 top-[72px] z-50 overflow-hidden rounded-2xl ds-glass-strong shadow-ds-lg sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-[400px]"
          >
            <div className="flex items-center justify-between gap-2 border-b border-app-border px-4 py-3">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-app-text">Thông báo</h3>
                {unreadCount > 0 && (
                  <Badge variant="primary" size="sm">
                    {unreadCount} mới
                  </Badge>
                )}
              </div>
              <div className="flex items-center gap-1">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllAsRead}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-app-muted transition-colors hover:bg-app-soft hover:text-app-text"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Đọc tất cả</span>
                  </button>
                )}
                {notifications.length > 0 && (
                  <button
                    type="button"
                    onClick={handleDeleteAll}
                    title="Xóa tất cả thông báo"
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium transition-colors hover:opacity-80"
                    style={{ color: 'var(--app-danger-text)' }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Đóng"
                  className="rounded-lg p-1 text-app-muted transition-colors hover:bg-app-soft hover:text-app-text"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="max-h-[380px] overflow-y-auto ds-scrollbar">
              {loading ? (
                <div className="flex items-center justify-center py-10">
                  <LoadingSpinner size="sm" label="Đang tải thông báo..." />
                </div>
              ) : notifications.length === 0 ? (
                <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
                  <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-app-soft border border-app-border text-app-subtle">
                    <Bell className="h-5 w-5" />
                  </div>
                  <p className="text-sm font-medium text-app-text">
                    Không có thông báo mới
                  </p>
                  <p className="mt-0.5 text-xs text-app-muted">
                    Các cảnh báo ngân sách và mục tiêu sẽ xuất hiện ở đây.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-app-border">
                  {notifications.map((notification) => {
                    const meta = getNotificationMeta(notification.type);
                    const Icon = meta.icon;
                    return (
                      <div
                        key={notification.id}
                        onClick={() => handleNotificationClick(notification)}
                        className="group relative flex cursor-pointer items-start gap-3 px-4 py-3.5 transition-colors duration-150 hover:bg-app-soft/75"
                        style={
                          !notification.isRead
                            ? { backgroundColor: 'var(--app-primary-soft)' }
                            : undefined
                        }
                      >
                        <div
                          className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border"
                          style={{
                            backgroundColor: meta.bgVar,
                            borderColor: meta.borderVar,
                            color: meta.colorVar,
                          }}
                        >
                          <Icon className="h-4 w-4" />
                        </div>

                        <div className="min-w-0 flex-1 pr-12">
                          <div className="flex items-center gap-2">
                            <h4 className="truncate text-sm font-semibold text-app-text">
                              {notification.title}
                            </h4>
                            {!notification.isRead && (
                              <span
                                className="h-2 w-2 shrink-0 rounded-full"
                                style={{ backgroundColor: 'var(--app-primary)' }}
                              />
                            )}
                          </div>
                          <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-app-muted">
                            {notification.message}
                          </p>
                          <p className="mt-1 text-[11px] font-medium text-app-subtle">
                            {formatRelativeTime(notification.createdAt)}
                          </p>
                        </div>

                        <div className="absolute right-3 top-3 flex items-center gap-1 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100">
                          {!notification.isRead && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleMarkAsRead(notification.id);
                              }}
                              title="Đánh dấu đã đọc"
                              className="flex h-7 w-7 items-center justify-center rounded-lg bg-app-surface border border-app-border text-app-muted shadow-ds-sm transition-colors hover:text-app-primary"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDelete(notification.id);
                            }}
                            title="Xóa thông báo"
                            className="flex h-7 w-7 items-center justify-center rounded-lg bg-app-surface border border-app-border text-app-muted shadow-ds-sm transition-colors hover:text-app-danger"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {notifications.length > 0 && (
              <div className="border-t border-app-border bg-app-soft/50 p-2">
                <Button
                  variant="ghost"
                  size="sm"
                  fullWidth
                  rightIcon={ArrowRight}
                  onClick={() => {
                    navigate('/notifications');
                    setIsOpen(false);
                  }}
                >
                  Xem tất cả thông báo
                </Button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Notification Detail Modal */}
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
                      Đã vượt {Math.round(selectedDetails.percentage - 100)}% so với hạn mức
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
                }}
              >
                <div
                  className="flex items-center gap-2 text-sm font-semibold"
                  style={{ color: 'var(--app-danger-text)' }}
                >
                  <AlertTriangle className="h-4 w-4" />
                  Vượt ngân sách
                </div>
                <p
                  className="mt-1 text-xs ds-tabular"
                  style={{ color: 'var(--app-danger-text)' }}
                >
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
                    Còn {100 - selectedDetails.percentage}% để hoàn thành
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
    </div>
  );
}
