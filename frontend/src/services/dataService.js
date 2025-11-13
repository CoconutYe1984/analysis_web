import api from './api';

export const dataService = {
  // 数据集管理
  getDatasets: async (params = {}) => {
    const response = await api.get('/api/datasets/', { params });
    return response.data;
  },

  getDataset: async (id) => {
    const response = await api.get(`/api/datasets/${id}`);
    return response.data;
  },

  updateDataset: async (id, data) => {
    const response = await api.put(`/api/datasets/${id}`, data);
    return response.data;
  },

  deleteDataset: async (id) => {
    const response = await api.delete(`/api/datasets/${id}`);
    return response.data;
  },

  // 文件上传
  uploadSequenceData: async (formData) => {
    const response = await api.post('/api/datasets/upload/sequence', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  uploadPhenotypeData: async (formData) => {
    const response = await api.post('/api/datasets/upload/phenotype', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  createDatasetFromOSS: async (data) => {
    const response = await api.post('/api/datasets/upload/oss', data);
    return response.data;
  },

  // 表型数据
  getPhenotypeData: async (datasetId) => {
    const response = await api.get(`/api/datasets/${datasetId}/phenotype`);
    return response.data;
  },

  // 根据类型获取数据集
  getSequenceDatasets: async (params = {}) => {
    const response = await api.get('/api/datasets/', { 
      params: { ...params, dataset_type: 'sequence' }
    });
    console.log('Sequence datasets API call with params:', { ...params, dataset_type: 'sequence' });
    console.log('Sequence datasets API response:', response);
    // 如果后端过滤不工作，在前端过滤（统一使用小写进行比较）
    const datasets = response.data?.datasets || response.datasets || [];
    const filteredDatasets = datasets.filter(dataset => {
      const datasetType = (dataset.dataset_type || '').toLowerCase();
      return datasetType === 'sequence';
    });
    console.log('Filtered sequence datasets:', filteredDatasets);
    return {
      ...response.data || response,
      datasets: filteredDatasets,
      total: filteredDatasets.length
    };
  },

  getPhenotypeDatasets: async (params = {}) => {
    const response = await api.get('/api/datasets/', { 
      params: { ...params, dataset_type: 'phenotype' }
    });
    console.log('Phenotype datasets API call with params:', { ...params, dataset_type: 'phenotype' });
    console.log('Phenotype datasets API response:', response);
    // 如果后端过滤不工作，在前端过滤（统一使用小写进行比较）
    const datasets = response.data?.datasets || response.datasets || [];
    const filteredDatasets = datasets.filter(dataset => {
      const datasetType = (dataset.dataset_type || '').toLowerCase();
      return datasetType === 'phenotype';
    });
    console.log('Filtered phenotype datasets:', filteredDatasets);
    return {
      ...response.data || response,
      datasets: filteredDatasets,
      total: filteredDatasets.length
    };
  },

  // 表型数据详情相关方法（使用通用数据集API）
  getPhenotypeDetail: async (id) => {
    const response = await api.get(`/api/datasets/${id}`);
    return response;
  },

  getPhenotypeSampleData: async (datasetId) => {
    const response = await api.get(`/api/datasets/${datasetId}/phenotype`);
    return response;
  },

  getPhenotypeStatistics: async (datasetId) => {
    // 从表型数据中计算统计信息
    const response = await api.get(`/api/datasets/${datasetId}/phenotype`);
    const data = response.data || [];
    
    if (data.length === 0) {
      return { data: { total_samples: 0, mean_value: 0, min_value: 0, max_value: 0 } };
    }

    // 按样本ID分组
    const samples = {};
    data.forEach(item => {
      if (!samples[item.sample_id]) {
        samples[item.sample_id] = [];
      }
      const value = parseFloat(item.trait_value);
      if (!isNaN(value)) {
        samples[item.sample_id].push(value);
      }
    });

    // 计算统计信息
    const allValues = data
      .map(item => parseFloat(item.trait_value))
      .filter(val => !isNaN(val));

    const total_samples = Object.keys(samples).length;
    const mean_value = allValues.length > 0 ? allValues.reduce((a, b) => a + b, 0) / allValues.length : 0;
    const min_value = allValues.length > 0 ? Math.min(...allValues) : 0;
    const max_value = allValues.length > 0 ? Math.max(...allValues) : 0;

    return {
      data: {
        total_samples,
        mean_value,
        min_value,
        max_value
      }
    };
  },

  updatePhenotypeMetadata: async (id, data) => {
    const response = await api.put(`/api/datasets/${id}`, data);
    return response;
  },

  deletePhenotype: async (id) => {
    const response = await api.delete(`/api/datasets/${id}`);
    return response;
  },

  downloadPhenotype: async (id) => {
    const response = await api.get(`/api/datasets/${id}`, { responseType: 'blob' });
    return response;
  },

  getAssociatedSequences: async (phenotypeId) => {
    // 获取关联的测序数据（暂时返回空数组，后续可以实现）
    return { data: [] };
  },

  // 测序数据详情相关方法
  getSequenceDetail: async (id) => {
    const response = await api.get(`/api/datasets/${id}`);
    return response;
  },

  getSequenceUsageHistory: async (sequenceId) => {
    // 获取使用历史（暂时返回空数组，后续可以实现）
    return { data: [] };
  },

  getAssociatedPhenotypes: async (sequenceId) => {
    // 获取关联的表型数据（暂时返回空数组，后续可以实现）
    return { data: [] };
  },

  updateSequenceMetadata: async (id, data) => {
    const response = await api.put(`/api/datasets/${id}`, data);
    return response;
  },

  deleteSequence: async (id) => {
    const response = await api.delete(`/api/datasets/${id}`);
    return response;
  },

  downloadSequence: async (id) => {
    const response = await api.get(`/api/datasets/${id}`, { responseType: 'blob' });
    return response;
  },
};

// 向后兼容的导出
export const getDatasets = dataService.getDatasets;
export const getDataset = dataService.getDataset;
export const updateDataset = dataService.updateDataset;
export const deleteDataset = dataService.deleteDataset;
export const uploadSequenceData = dataService.uploadSequenceData;
export const uploadPhenotypeData = dataService.uploadPhenotypeData;
export const createDatasetFromOSS = dataService.createDatasetFromOSS;
export const getPhenotypeData = dataService.getPhenotypeData;
export const getSequenceDatasets = dataService.getSequenceDatasets;
export const getPhenotypeDatasets = dataService.getPhenotypeDatasets;