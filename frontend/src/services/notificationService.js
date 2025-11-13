import api from './api';

// 获取通知列表
export const getNotifications = async (params = {}) => {
  const response = await api.get('/notifications', { params });
  return response.data;
};

// 获取通知统计
export const getNotificationStats = async () => {
  const response = await api.get('/notifications/stats');
  return response.data;
};

// 标记通知为已读
export const markAsRead = async (notificationId) => {
  const response = await api.patch(`/notifications/${notificationId}/read`);
  return response.data;
};

// 标记所有通知为已读
export const markAllAsRead = async () => {
  const response = await api.patch('/notifications/read-all');
  return response.data;
};

// 删除通知
export const deleteNotification = async (notificationId) => {
  const response = await api.delete(`/notifications/${notificationId}`);
  return response.data;
};

// 批量标记为已读
export const batchMarkAsRead = async (notificationIds) => {
  const response = await api.patch('/notifications/batch/read', {
    notification_ids: notificationIds
  });
  return response.data;
};

// 批量删除通知
export const batchDelete = async (notificationIds) => {
  const response = await api.delete('/notifications/batch', {
    data: { notification_ids: notificationIds }
  });
  return response.data;
};

// 创建通知（管理员功能）
export const createNotification = async (notificationData) => {
  const response = await api.post('/notifications', notificationData);
  return response.data;
};

// 获取通知详情
export const getNotificationDetail = async (notificationId) => {
  const response = await api.get(`/notifications/${notificationId}`);
  return response.data;
};

// 获取未读通知数量
export const getUnreadCount = async () => {
  const response = await api.get('/notifications/unread-count');
  return response.data;
};