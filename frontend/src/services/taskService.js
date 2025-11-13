import api from './api';

export const taskService = {
  // 训练任务
  getTrainingTasks: async (params = {}) => {
    const response = await api.get('/api/models/training-tasks', { params });
    return response.data;
  },

  getTrainingTask: async (taskId) => {
    const response = await api.get(`/api/models/training-tasks/${taskId}`);
    return response.data;
  },

  cancelTrainingTask: async (taskId) => {
    const response = await api.post(`/api/models/training-tasks/${taskId}/cancel`);
    return response.data;
  },

  // 预测任务
  getPredictionTasks: async (params = {}) => {
    const response = await api.get('/api/predictions/tasks', { params });
    return response.data;
  },

  getPredictionTask: async (taskId) => {
    const response = await api.get(`/api/predictions/tasks/${taskId}`);
    return response.data;
  },

  cancelPredictionTask: async (taskId) => {
    const response = await api.post(`/api/predictions/tasks/${taskId}/cancel`);
    return response.data;
  },

  // 统一任务API
  getAllTasks: async (params = {}) => {
    const response = await api.get('/api/tasks/', { params });
    return response.data;
  },

  getTaskDetail: async (taskId) => {
    const response = await api.get(`/api/tasks/${taskId}`);
    return response.data;
  },

  // 任务统计
  getTaskStats: async () => {
    try {
      const [trainingResponse, predictionResponse] = await Promise.all([
        api.get('/api/models/training-tasks'),
        api.get('/api/predictions/tasks')
      ]);
      
      const trainingTasks = trainingResponse.data.tasks || [];
      const predictionTasks = predictionResponse.data.tasks || [];
      const allTasks = [...trainingTasks, ...predictionTasks];
      
      return {
        total: allTasks.length,
        running: allTasks.filter(t => t.status === 'running').length,
        completed: allTasks.filter(t => t.status === 'completed').length,
        failed: allTasks.filter(t => t.status === 'failed').length,
        pending: allTasks.filter(t => t.status === 'pending').length,
        cancelled: allTasks.filter(t => t.status === 'cancelled').length
      };
    } catch (error) {
      throw error;
    }
  },

  // 任务日志
  getTaskLogs: async (taskId) => {
    try {
      const response = await api.get(`/api/tasks/${taskId}/logs`);
      return response.data;
    } catch (error) {
      // 如果没有统一的日志接口，返回空数组
      return [];
    }
  },

  // 重试任务
  retryTask: async (taskId) => {
    try {
      const response = await api.post(`/api/tasks/${taskId}/retry`);
      return response.data;
    } catch (error) {
      throw new Error('重试任务功能暂未实现');
    }
  },

  // 取消任务（通用）
  cancelTask: async (taskId, taskType = 'unknown') => {
    try {
      if (taskType === 'training') {
        return await taskService.cancelTrainingTask(taskId);
      } else if (taskType === 'prediction') {
        return await taskService.cancelPredictionTask(taskId);
      } else {
        // 尝试通用取消接口
        const response = await api.post(`/api/tasks/${taskId}/cancel`);
        return response.data;
      }
    } catch (error) {
      throw error;
    }
  },

  // 删除任务
  deleteTask: async (taskId) => {
    try {
      const response = await api.delete(`/api/tasks/${taskId}`);
      return response.data;
    } catch (error) {
      throw new Error('删除任务功能暂未实现');
    }
  },

  // 下载任务日志
  downloadTaskLogs: async (taskId) => {
    try {
      const response = await api.get(`/api/tasks/${taskId}/logs/download`, {
        responseType: 'blob'
      });
      return response.data;
    } catch (error) {
      throw new Error('下载日志功能暂未实现');
    }
  }
};

// 向后兼容的导出
export const getTasks = taskService.getAllTasks;
export const getTaskDetail = taskService.getTaskDetail;
export const getTrainingTasks = taskService.getTrainingTasks;
export const getPredictionTasks = taskService.getPredictionTasks;
export const cancelTrainingTask = taskService.cancelTrainingTask;
export const cancelPredictionTask = taskService.cancelPredictionTask;
export const getTaskStats = taskService.getTaskStats;
export const getTaskLogs = taskService.getTaskLogs;
export const retryTask = taskService.retryTask;
export const cancelTask = taskService.cancelTask;
export const deleteTask = taskService.deleteTask;
export const downloadTaskLogs = taskService.downloadTaskLogs;