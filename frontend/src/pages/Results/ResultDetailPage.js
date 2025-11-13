import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Card,
  Descriptions,
  Button,
  Space,
  Modal,
  message,
  Spin,
  Tag,
  Divider,
  Typography,
  Row,
  Col,
  Statistic,
  Table,
  Progress,
  Image,
  Upload
} from 'antd';
import {
  ArrowLeftOutlined,
  DownloadOutlined,
  DeleteOutlined,
  BarChartOutlined,
  FileTextOutlined,
  ExperimentOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  ExclamationCircleOutlined,
  EyeOutlined,
  PictureOutlined
} from '@ant-design/icons';
import { predictionService } from '../../services/predictionService';

const { Title, Text, Paragraph } = Typography;

const ResultDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [resultData, setResultData] = useState(null);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [visualizationModalVisible, setVisualizationModalVisible] = useState(false);
  const [predictionDetails, setPredictionDetails] = useState([]);
  const [confidenceDistribution, setConfidenceDistribution] = useState([]);

  useEffect(() => {
    fetchResultDetail();
    fetchPredictionDetails();
    fetchConfidenceDistribution();
  }, [id]);

  const fetchResultDetail = async () => {
    try {
      setLoading(true);
      const response = await predictionService.getPrediction(id);
      setResultData(response);
    } catch (error) {
      message.error('获取预测结果详情失败');
    } finally {
      setLoading(false);
    }
  };

  const fetchPredictionDetails = async () => {
    try {
      // TODO: 实现预测详情获取API
      // const response = await predictionService.getPredictionDetails(id);
      // setPredictionDetails(response.data);
      setPredictionDetails([]);
    } catch (error) {
      console.error('获取预测详情失败:', error);
    }
  };

  const fetchConfidenceDistribution = async () => {
    try {
      // TODO: 实现置信度分布获取API
      // const response = await predictionService.getConfidenceDistribution(id);
      // setConfidenceDistribution(response.data);
      setConfidenceDistribution([]);
    } catch (error) {
      console.error('获取置信度分布失败:', error);
    }
  };

  const handleDelete = async () => {
    try {
      await predictionService.deletePrediction(id);
      message.success('预测结果删除成功');
      navigate('/results');
    } catch (error) {
      message.error('删除失败');
    }
  };

  const handleDownload = async () => {
    try {
      const blob = await predictionService.downloadPredictionResult(id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `prediction_result_${id}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      message.success('结果下载成功');
    } catch (error) {
      message.error('下载失败');
    }
  };

  const handleCreateNewPrediction = () => {
    navigate(`/predict/config?model_id=${resultData.model_id}`);
  };

  const getStatusColor = (status) => {
    const colors = {
      processing: 'processing',
      completed: 'success',
      failed: 'error'
    };
    return colors[status] || 'default';
  };

  const getStatusTag = (status) => {
    const statusMap = {
      processing: { color: 'processing', text: '处理中', icon: <ClockCircleOutlined /> },
      completed: { color: 'success', text: '已完成', icon: <CheckCircleOutlined /> },
      failed: { color: 'error', text: '失败', icon: <ExclamationCircleOutlined /> }
    };
    const config = statusMap[status] || statusMap.completed;
    
    return (
      <Tag color={config.color} icon={config.icon}>
        {config.text}
      </Tag>
    );
  };

  const getConfidenceTag = (confidence) => {
    if (!confidence) return <Tag>未知</Tag>;
    
    const value = parseFloat(confidence);
    if (value >= 0.8) {
      return <Tag color="green">高置信度 ({(value * 100).toFixed(1)}%)</Tag>;
    } else if (value >= 0.6) {
      return <Tag color="orange">中等置信度 ({(value * 100).toFixed(1)}%)</Tag>;
    } else {
      return <Tag color="red">低置信度 ({(value * 100).toFixed(1)}%)</Tag>;
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString();
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return '-';
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${(bytes / Math.pow(1024, i)).toFixed(2)} ${sizes[i]}`;
  };

  const formatDuration = (seconds) => {
    if (!seconds) return '0秒';
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    if (hours > 0) {
      return `${hours}小时${minutes}分钟${secs}秒`;
    } else if (minutes > 0) {
      return `${minutes}分钟${secs}秒`;
    } else {
      return `${secs}秒`;
    }
  };

  const predictionColumns = [
    {
      title: '样本ID',
      dataIndex: 'sample_id',
      key: 'sample_id',
      width: 120
    },
    {
      title: '预测结果',
      dataIndex: 'prediction',
      key: 'prediction',
      width: 120,
      render: (prediction) => (
        <Tag color={prediction === 'positive' ? 'green' : 'red'}>
          {prediction === 'positive' ? '阳性' : '阴性'}
        </Tag>
      )
    },
    {
      title: '置信度',
      dataIndex: 'confidence',
      key: 'confidence',
      width: 100,
      render: (confidence) => {
        const percent = (confidence * 100).toFixed(1);
        return (
          <div>
            <Progress 
              percent={parseFloat(percent)} 
              size="small" 
              showInfo={false} 
              strokeColor={confidence > 0.8 ? '#52c41a' : confidence > 0.6 ? '#faad14' : '#ff4d4f'}
            />
            <Text style={{ fontSize: 12 }}>{percent}%</Text>
          </div>
        );
      }
    },
    {
      title: '概率分数',
      dataIndex: 'probability',
      key: 'probability',
      width: 100,
      render: (probability) => probability?.toFixed(4) || '-'
    },
    {
      title: '特征重要性',
      key: 'features',
      width: 120,
      render: (_, record) => (
        <Button 
          type="link" 
          size="small" 
          icon={<EyeOutlined />}
          onClick={() => {/* TODO: 显示特征重要性详情 */}}
        >
          查看
        </Button>
      )
    }
  ];

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '400px' }}>
        <Spin size="large" />
      </div>
    );
  }

  if (!resultData) {
    return <div>预测结果不存在</div>;
  }

  return (
    <div style={{ padding: '24px' }}>
      <div style={{ marginBottom: '24px' }}>
        <Button 
          type="text" 
          icon={<ArrowLeftOutlined />} 
          onClick={() => navigate('/results')}
        >
          返回结果列表
        </Button>
      </div>

      <Card>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
          <Title level={3}>
            <BarChartOutlined style={{ marginRight: '8px' }} />
            {resultData.name || `预测结果 ${resultData.id}`}
          </Title>
          <Space>
            {resultData.status === 'completed' && (
              <>
                <Button 
                  icon={<BarChartOutlined />} 
                  onClick={() => setVisualizationModalVisible(true)}
                >
                  可视化分析
                </Button>
                <Button 
                  icon={<DownloadOutlined />} 
                  onClick={handleDownload}
                >
                  下载结果
                </Button>
              </>
            )}
            <Button 
              icon={<ExperimentOutlined />} 
              onClick={handleCreateNewPrediction}
            >
              创建新预测
            </Button>
            <Button 
              danger 
              icon={<DeleteOutlined />} 
              onClick={() => setDeleteModalVisible(true)}
            >
              删除
            </Button>
          </Space>
        </div>

        <Descriptions bordered column={2}>
          <Descriptions.Item label="结果ID">{resultData.id}</Descriptions.Item>
          <Descriptions.Item label="状态">
            {getStatusTag(resultData.status)}
          </Descriptions.Item>
          <Descriptions.Item label="使用模型">{resultData.model_name || '未知模型'}</Descriptions.Item>
          <Descriptions.Item label="预测样本数">
            {resultData.sample_count || 0}
          </Descriptions.Item>
          <Descriptions.Item label="整体置信度">
            {getConfidenceTag(resultData.confidence)}
          </Descriptions.Item>
          <Descriptions.Item label="结果大小">
            {formatFileSize(resultData.result_size)}
          </Descriptions.Item>
          <Descriptions.Item label="创建时间">
            {formatDate(resultData.created_at)}
          </Descriptions.Item>
          <Descriptions.Item label="完成时间">
            {resultData.completed_at ? formatDate(resultData.completed_at) : '-'}
          </Descriptions.Item>
          <Descriptions.Item label="处理时长">
            {formatDuration(resultData.processing_duration)}
          </Descriptions.Item>
          <Descriptions.Item label="输入数据集">
            {resultData.input_dataset_name || '-'}
          </Descriptions.Item>
          <Descriptions.Item label="描述" span={2}>
            {resultData.description || '无描述'}
          </Descriptions.Item>
        </Descriptions>

        {resultData.status === 'completed' && (
          <>
            <Divider orientation="left">
              <FileTextOutlined style={{ marginRight: '8px' }} />
              预测统计
            </Divider>

            <Row gutter={16} style={{ marginBottom: '24px' }}>
              <Col span={6}>
                <Statistic 
                  title="阳性预测" 
                  value={resultData.positive_count || 0}
                  valueStyle={{ color: '#52c41a' }}
                />
              </Col>
              <Col span={6}>
                <Statistic 
                  title="阴性预测" 
                  value={resultData.negative_count || 0}
                  valueStyle={{ color: '#1890ff' }}
                />
              </Col>
              <Col span={6}>
                <Statistic 
                  title="平均置信度" 
                  value={resultData.avg_confidence} 
                  precision={3}
                  suffix="%"
                />
              </Col>
              <Col span={6}>
                <Statistic 
                  title="处理成功率" 
                  value={resultData.success_rate} 
                  precision={2}
                  suffix="%"
                />
              </Col>
            </Row>

            <Divider orientation="left">预测详情</Divider>

            <Table
              columns={predictionColumns}
              dataSource={predictionDetails}
              rowKey="sample_id"
              pagination={{ 
                pageSize: 10,
                showSizeChanger: true,
                showQuickJumper: true,
                showTotal: (total, range) => `显示 ${range[0]}-${range[1]} 条，共 ${total} 条`
              }}
              size="small"
              scroll={{ x: 800 }}
            />
          </>
        )}

        {resultData.status === 'processing' && (
          <div style={{ textAlign: 'center', padding: '48px' }}>
            <Spin size="large" />
            <div style={{ marginTop: '16px' }}>
              <Text type="secondary">预测任务处理中，请稍候...</Text>
            </div>
            {resultData.progress && (
              <div style={{ marginTop: '16px', width: '300px', margin: '16px auto 0' }}>
                <Progress percent={resultData.progress} status="active" />
              </div>
            )}
          </div>
        )}

        {resultData.status === 'failed' && (
          <div style={{ textAlign: 'center', padding: '48px' }}>
            <ExclamationCircleOutlined style={{ fontSize: '48px', color: '#ff4d4f' }} />
            <div style={{ marginTop: '16px' }}>
              <Text type="danger">预测任务执行失败</Text>
            </div>
            {resultData.error_message && (
              <div style={{ marginTop: '8px' }}>
                <Text type="secondary">{resultData.error_message}</Text>
              </div>
            )}
            <div style={{ marginTop: '24px' }}>
              <Button 
                type="primary" 
                icon={<ExperimentOutlined />}
                onClick={handleCreateNewPrediction}
              >
                重新创建预测任务
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* 删除确认模态框 */}
      <Modal
        title="确认删除"
        open={deleteModalVisible}
        onCancel={() => setDeleteModalVisible(false)}
        onOk={handleDelete}
        okText="确认删除"
        cancelText="取消"
        okButtonProps={{ danger: true }}
      >
        <p>确定要删除预测结果 "{resultData.name || `结果 ${resultData.id}`}" 吗？</p>
        <p style={{ color: '#ff4d4f' }}>此操作将删除结果文件，无法撤销。</p>
      </Modal>

      {/* 可视化分析模态框 */}
      <Modal
        title="预测结果可视化"
        open={visualizationModalVisible}
        onCancel={() => setVisualizationModalVisible(false)}
        footer={null}
        width={900}
      >
        <div style={{ textAlign: 'center', padding: '48px' }}>
          <PictureOutlined style={{ fontSize: '48px', color: '#1890ff' }} />
          <div style={{ marginTop: '16px' }}>
            <Text>可视化功能开发中...</Text>
          </div>
          <div style={{ marginTop: '8px' }}>
            <Text type="secondary">
              将提供置信度分布图、ROC曲线、混淆矩阵等可视化分析
            </Text>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default ResultDetailPage;