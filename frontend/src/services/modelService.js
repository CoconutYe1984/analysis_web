import api from './api';

export const modelService = {
  // 获取模型列表
  getModels: async (params = {}) => {
    const response = await api.get('/api/models/', { params });
    return response.data;
  },

  // 获取模型详情
  getModel: async (modelId) => {
    const response = await api.get(`/api/models/${modelId}`);
    return response.data;
  },

  // 更新模型
  updateModel: async (modelId, data) => {
    const response = await api.put(`/api/models/${modelId}`, data);
    return response.data;
  },

  // 删除模型
  deleteModel: async (modelId) => {
    const response = await api.delete(`/api/models/${modelId}`);
    return response.data;
  },

  // 下载模型
  downloadModel: async (modelId) => {
    const response = await api.get(`/api/models/${modelId}/download`, {
      responseType: 'blob'
    });
    return response.data;
  },

  // 训练任务相关
  getTrainingTasks: async (params = {}) => {
    const response = await api.get('/api/models/training-tasks', { params });
    return response.data;
  },

  getTrainingTask: async (taskId) => {
    const response = await api.get(`/api/models/training-tasks/${taskId}`);
    return response.data;
  },

  createTrainingTask: async (taskData) => {
    const response = await api.post('/api/models/training-tasks', taskData);
    return response.data;
  },

  cancelTrainingTask: async (taskId) => {
    const response = await api.post(`/api/models/training-tasks/${taskId}/cancel`);
    return response.data;
  }
};

// 向后兼容的导出
export const getModels = modelService.getModels;
export const getModelDetail = modelService.getModel;
export const updateModel = modelService.updateModel;
export const deleteModel = modelService.deleteModel;
export const downloadModel = modelService.downloadModel;
export const getTrainingTasks = modelService.getTrainingTasks;
export const getTrainingTask = modelService.getTrainingTask;
export const createTrainingTask = modelService.createTrainingTask;
export const cancelTrainingTask = modelService.cancelTrainingTask;
export const getAvailableModels = modelService.getModels;