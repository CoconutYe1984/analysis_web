import api from './api';

// 获取用户信息
export const getUserProfile = async () => {
  const response = await api.get('/users/me');
  return response.data;
};

// 更新用户信息
export const updateProfile = async (profileData) => {
  const response = await api.put('/users/me', profileData);
  return response.data;
};

// 修改密码
export const changePassword = async (passwordData) => {
  const response = await api.post('/users/change-password', passwordData);
  return response.data;
};

// 上传头像
export const uploadAvatar = async (formData) => {
  const response = await api.post('/users/avatar', formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  });
  return response.data;
};

// 获取用户设置
export const getUserSettings = async () => {
  const response = await api.get('/users/settings');
  return response.data;
};

// 更新用户设置
export const updateSettings = async (settings) => {
  const response = await api.put('/users/settings', settings);
  return response.data;
};

// 删除账户
export const deleteAccount = async () => {
  const response = await api.delete('/users/me');
  return response.data;
};

// 获取用户活动日志
export const getUserActivityLogs = async (params = {}) => {
  const response = await api.get('/users/activity-logs', { params });
  return response.data;
};

// 验证邮箱
export const verifyEmail = async (token) => {
  const response = await api.post('/users/verify-email', { token });
  return response.data;
};

// 重置密码请求
export const requestPasswordReset = async (email) => {
  const response = await api.post('/users/password-reset-request', { email });
  return response.data;
};

// 重置密码
export const resetPassword = async (token, newPassword) => {
  const response = await api.post('/users/password-reset', { 
    token, 
    new_password: newPassword 
  });
  return response.data;
};