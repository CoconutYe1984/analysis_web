import api from './api';

export const predictionService = {
  // 获取预测结果列表
  getPredictions: async (params = {}) => {
    const response = await api.get('/api/predictions/', { params });
    return response.data;
  },

  // 获取预测结果详情
  getPrediction: async (predictionId) => {
    const response = await api.get(`/api/predictions/${predictionId}`);
    return response.data;
  },

  // 删除预测结果
  deletePrediction: async (predictionId) => {
    const response = await api.delete(`/api/predictions/${predictionId}`);
    return response.data;
  },

  // 下载预测结果
  downloadPredictionResult: async (predictionId) => {
    const response = await api.get(`/api/predictions/${predictionId}/download`, {
      responseType: 'blob'
    });
    return response.data;
  },

  // 预测任务相关
  getPredictionTasks: async (params = {}) => {
    const response = await api.get('/api/predictions/tasks', { params });
    return response.data;
  },

  getPredictionTask: async (taskId) => {
    const response = await api.get(`/api/predictions/tasks/${taskId}`);
    return response.data;
  },

  createPredictionTask: async (taskData) => {
    const response = await api.post('/api/predictions/tasks', taskData);
    return response.data;
  },

  cancelPredictionTask: async (taskId) => {
    const response = await api.post(`/api/predictions/tasks/${taskId}/cancel`);
    return response.data;
  },

  // 获取可用模型列表（用于预测配置）
  getAvailableModels: async () => {
    const response = await api.get('/api/models/');
    return response.data;
  }
};

// 向后兼容的导出
export const createPrediction = predictionService.createPredictionTask;
export const getPredictionTaskStatus = predictionService.getPredictionTask;
export const cancelPredictionTask = predictionService.cancelPredictionTask;
export const getPredictionResult = predictionService.getPrediction;
export const downloadPredictionResult = predictionService.downloadPredictionResult;
export const getPredictions = predictionService.getPredictions;
export const deletePrediction = predictionService.deletePrediction;
export const getAvailableModels = predictionService.getAvailableModels;
export const getPredictionTasks = predictionService.getPredictionTasks;
export const getPredictionTask = predictionService.getPredictionTask;
export const createPredictionTask = predictionService.createPredictionTask;