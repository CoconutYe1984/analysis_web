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
  Progress
} from 'antd';
import {
  ArrowLeftOutlined,
  DownloadOutlined,
  DeleteOutlined,
  PlayCircleOutlined,
  LineChartOutlined,
  FileTextOutlined,
  ExperimentOutlined
} from '@ant-design/icons';
import { Line, Bar } from '@ant-design/plots';
import { getModelDetail, deleteModel, downloadModel } from '../../services/modelService';

const { Title, Text, Paragraph } = Typography;

const ModelDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [modelData, setModelData] = useState(null);
  const [trainingReport, setTrainingReport] = useState(null);
  const [performanceMetrics, setPerformanceMetrics] = useState(null);
  const [featureImportance, setFeatureImportance] = useState([]);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [reportModalVisible, setReportModalVisible] = useState(false);

  useEffect(() => {
    fetchModelDetail();
    fetchTrainingReport();
    fetchPerformanceMetrics();
    fetchFeatureImportance();
  }, [id]);

  const fetchModelDetail = async () => {
    try {
      setLoading(true);
      const response = await getModelDetail(id);
      setModelData(response.data);
    } catch (error) {
      message.error('获取模型详情失败');
    } finally {
      setLoading(false);
    }
  };

  const fetchTrainingReport = async () => {
    try {
      // TODO: 实现训练报告获取API
      // const response = await getTrainingReport(id);
      // setTrainingReport(response.data);
      setTrainingReport(null);
    } catch (error) {
      console.error('获取训练报告失败:', error);
    }
  };

  const fetchPerformanceMetrics = async () => {
    try {
      // TODO: 实现性能指标获取API
      // const response = await getPerformanceMetrics(id);
      // setPerformanceMetrics(response.data);
      setPerformanceMetrics(null);
    } catch (error) {
      console.error('获取性能指标失败:', error);
    }
  };

  const fetchFeatureImportance = async () => {
    try {
      // TODO: 实现特征重要性获取API
      // const response = await getFeatureImportance(id);
      // setFeatureImportance(response.data);
      setFeatureImportance([]);
    } catch (error) {
      console.error('获取特征重要性失败:', error);
    }
  };

  const handleDelete = async () => {
    try {
      await deleteModel(id);
      message.success('模型删除成功');
      navigate('/models/management');
    } catch (error) {
      message.error('删除失败');
    }
  };

  const handleDownload = async () => {
    try {
      await downloadModel(id);
      message.success('下载开始');
    } catch (error) {
      message.error('下载失败');
    }
  };

  const handleUsePrediction = () => {
    navigate(`/predict/config?model_id=${id}`);
  };

  const handleRetrain = () => {
    navigate(`/train/config?base_model_id=${id}`);
  };

  const getStatusColor = (status) => {
    const colors = {
      training: 'processing',
      completed: 'success',
      failed: 'error'
    };
    return colors[status] || 'default';
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString();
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

  const featureImportanceColumns = [
    {
      title: '特征名称',
      dataIndex: 'feature_name',
      key: 'feature_name'
    },
    {
      title: '重要性分数',
      dataIndex: 'importance',
      key: 'importance',
      render: (value) => value.toFixed(4),
      sorter: (a, b) => a.importance - b.importance
    },
    {
      title: '重要性',
      dataIndex: 'importance',
      key: 'importance_bar',
      render: (value) => {
        const maxImportance = Math.max(...featureImportance.map(f => f.importance));
        const percent = (value / maxImportance) * 100;
        return <Progress percent={percent} size="small" showInfo={false} />;
      }
    }
  ];

  // 准确率趋势图配置
  const accuracyTrendConfig = {
    data: performanceMetrics?.accuracy_trend || [],
    xField: 'epoch',
    yField: 'accuracy',
    point: {
      size: 3,
      shape: 'circle'
    },
    label: {
      style: {
        fill: '#aaa'
      }
    }
  };

  // 混淆矩阵热力图配置
  const confusionMatrixConfig = {
    data: performanceMetrics?.confusion_matrix || [],
    xField: 'predicted',
    yField: 'actual',
    colorField: 'count',
    color: ['#BAE7FF', '#1890FF', '#0050B3']
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '400px' }}>
        <Spin size="large" />
      </div>
    );
  }

  if (!modelData) {
    return <div>模型不存在</div>;
  }

  return (
    <div style={{ padding: '24px' }}>
      <div style={{ marginBottom: '24px' }}>
        <Button 
          type="text" 
          icon={<ArrowLeftOutlined />} 
          onClick={() => navigate('/models/management')}
        >
          返回模型管理
        </Button>
      </div>

      <Card>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
          <Title level={3}>
            <ExperimentOutlined style={{ marginRight: '8px' }} />
            {modelData.name}
          </Title>
          <Space>
            <Button 
              type="primary" 
              icon={<PlayCircleOutlined />} 
              onClick={handleUsePrediction}
            >
              用于预测
            </Button>
            <Button icon={<LineChartOutlined />} onClick={handleRetrain}>
              重新训练
            </Button>
            <Button icon={<DownloadOutlined />} onClick={handleDownload}>
              下载模型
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
          <Descriptions.Item label="模型ID">{modelData.id}</Descriptions.Item>
          <Descriptions.Item label="状态">
            <Tag color={getStatusColor(modelData.status)}>
              {modelData.status === 'completed' ? '训练完成' : 
               modelData.status === 'training' ? '训练中' : '训练失败'}
            </Tag>
          </Descriptions.Item>
          <Descriptions.Item label="算法">{modelData.algorithm}</Descriptions.Item>
          <Descriptions.Item label="训练时长">
            {formatDuration(modelData.training_duration)}
          </Descriptions.Item>
          <Descriptions.Item label="创建时间">
            {formatDate(modelData.created_at)}
          </Descriptions.Item>
          <Descriptions.Item label="完成时间">
            {modelData.completed_at ? formatDate(modelData.completed_at) : '-'}
          </Descriptions.Item>
          <Descriptions.Item label="数据集">
            {modelData.dataset_names?.join(', ') || '-'}
          </Descriptions.Item>
          <Descriptions.Item label="样本数量">
            {modelData.sample_count || 0}
          </Descriptions.Item>
          <Descriptions.Item label="描述" span={2}>
            {modelData.description || '无描述'}
          </Descriptions.Item>
        </Descriptions>

        <Divider orientation="left">
          <LineChartOutlined style={{ marginRight: '8px' }} />
          性能指标
        </Divider>

        <Row gutter={16} style={{ marginBottom: '24px' }}>
          <Col span={6}>
            <Statistic 
              title="准确率" 
              value={modelData.metrics?.accuracy} 
              precision={4}
              suffix="%"
            />
          </Col>
          <Col span={6}>
            <Statistic 
              title="精确率" 
              value={modelData.metrics?.precision} 
              precision={4}
            />
          </Col>
          <Col span={6}>
            <Statistic 
              title="召回率" 
              value={modelData.metrics?.recall} 
              precision={4}
            />
          </Col>
          <Col span={6}>
            <Statistic 
              title="F1分数" 
              value={modelData.metrics?.f1_score} 
              precision={4}
            />
          </Col>
        </Row>

        {performanceMetrics?.accuracy_trend && (
          <>
            <Divider orientation="left">准确率趋势</Divider>
            <div style={{ height: '300px', marginBottom: '24px' }}>
              <Line {...accuracyTrendConfig} />
            </div>
          </>
        )}

        <Divider orientation="left">特征重要性</Divider>

        <Table
          columns={featureImportanceColumns}
          dataSource={featureImportance}
          rowKey="feature_name"
          pagination={{ pageSize: 10 }}
          size="small"
        />

        <div style={{ marginTop: '24px', textAlign: 'center' }}>
          <Button 
            type="link" 
            icon={<FileTextOutlined />}
            onClick={() => setReportModalVisible(true)}
          >
            查看完整训练报告
          </Button>
        </div>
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
        <p>确定要删除模型 "{modelData.name}" 吗？</p>
        <p style={{ color: '#ff4d4f' }}>此操作不可撤销，请谨慎操作。</p>
      </Modal>

      {/* 训练报告模态框 */}
      <Modal
        title="训练报告"
        open={reportModalVisible}
        onCancel={() => setReportModalVisible(false)}
        footer={null}
        width={800}
      >
        {trainingReport && (
          <div>
            <Paragraph>
              <strong>训练概述：</strong>
              {trainingReport.summary}
            </Paragraph>
            <Paragraph>
              <strong>数据预处理：</strong>
              {trainingReport.preprocessing}
            </Paragraph>
            <Paragraph>
              <strong>模型参数：</strong>
              <pre style={{ background: '#f5f5f5', padding: '10px', borderRadius: '4px' }}>
                {JSON.stringify(trainingReport.parameters, null, 2)}
              </pre>
            </Paragraph>
            <Paragraph>
              <strong>交叉验证结果：</strong>
              {trainingReport.cv_results}
            </Paragraph>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default ModelDetailPage;