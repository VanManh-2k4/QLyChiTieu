import * as notificationRepository from '../repositories/notificationRepository.js';
import { emitToUser } from '../utils/realtime.js';

export function list(userId, { limit = 20, offset = 0, type, isRead } = {}) {
  return notificationRepository.findByUserId(userId, { limit, offset, type, isRead });
}

export function getUnreadCount(userId) {
  return notificationRepository.countUnread(userId);
}

export function createNotification({ userId, type, title, message }) {
  const created = notificationRepository.create({ userId, type, title, message });
  emitToUser(userId, {
    type: 'notification:created',
    domains: ['notifications'],
    notification: created,
  });
  return created;
}

export function markAsRead(userId, notificationId) {
  const notification = notificationRepository.findById(notificationId);
  if (!notification) {
    const err = new Error('Không tìm thấy thông báo');
    err.status = 404;
    throw err;
  }
  if (notification.userId !== userId) {
    const err = new Error('Bạn không có quyền thực hiện thao tác này');
    err.status = 403;
    throw err;
  }
  return notificationRepository.markAsRead(notificationId);
}

export function markAllAsRead(userId) {
  notificationRepository.markAllAsRead(userId);
}

export function deleteNotification(userId, notificationId) {
  const notification = notificationRepository.findById(notificationId);
  if (!notification) {
    const err = new Error('Không tìm thấy thông báo');
    err.status = 404;
    throw err;
  }
  if (notification.userId !== userId) {
    const err = new Error('Bạn không có quyền thực hiện thao tác này');
    err.status = 403;
    throw err;
  }
  notificationRepository.deleteNotification(notificationId);
}

export function deleteAll(userId) {
  notificationRepository.deleteAll(userId);
}
