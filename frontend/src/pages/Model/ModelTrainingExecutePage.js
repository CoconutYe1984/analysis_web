import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  Card,
  Progress,
  Typography,
  Space,
  Button,
  Alert,
  Descriptions,
  Tag,
  Timeline,
  Modal,
  message,
  Row,
  Col,
  Statistic,
  Divider
} from 'antd';
import {
  PlayCircleOutlined,
  PauseCircleOutlined,
  StopOutlined,
  ReloadOutlined,
  EyeOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  ClockCircleOutlined,
  LineChartOutlined
} from '@ant-design/icons';
import { getTrainingTask, cancelTrainingTask } from '../../services/modelService';

const { Title, Text, Paragraph } = Typography;

const ModelTrainingExecutePage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const taskId = searchParams.get('task_id');
  
  const [taskData, setTaskData] = useState(null);
  const [taskLogs, setTaskLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [logModalVisible, setLogModalVisible] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (taskId) {
      fetchTaskData();
      const interval = setInterval(fetchTaskData, 3000); // 每3秒刷新一次
      return () => clearInterval(interval);
    }
  }, [taskId]);

  const fetchTaskData = async () => {
    try {
      const response = await getTrainingTask(taskId);
      setTaskData(response.data);
      
      // 如果任务完成或失败，停止轮询
      if (['completed', 'failed', 'cancelled'].includes(response.data.status)) {
        setLoading(false);
      }
    } catch (error) {
      message.error('获取任务信息失败');
      setLoading(false);
    }
  };

  const fetchTaskLogs = async () => {
    try {
      // TODO: 实现获取训练日志API
      // const response = await getTrainingLogs(taskId);
      const response = { data: [] };
      setTaskLogs(response.data);
    } catch (error) {
      message.error('获取任务日志失败');
    }
  };

  const handleCancelTask = async () => {
    try {
      await cancelTrainingTask(taskId);
      message.success('任务已取消');
      fetchTaskData();
    } catch (error) {
      message.error('取消任务失败');
    }
  };

  const handleRetryTask = async () => {
    try {
      // TODO: 实现重试任务API
      // const response = await retryTrainingTask(taskId);
      message.info('功能开发中');
      return;
      message.success('任务已重新启动');
      navigate(`/train/execute?task_id=${response.id}`);
    } catch (error) {
      message.error('重试任务失败');
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchTaskData();
    setRefreshing(false);
  };

  const handleViewLogs = () => {
    fetchTaskLogs();
    setLogModalVisible(true);
  };

  const handleViewResult = () => {
    if (taskData?.model_id) {
      navigate(`/models/${taskData.model_id}`);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: 'default',
      running: 'processing',
      completed: 'success',
      failed: 'error',
      cancelled: 'warning'
    };
    return colors[status] || 'default';
  };

  const getStatusIcon = (status) => {
    const icons = {
      pending: <ClockCircleOutlined />,
      running: <PlayCircleOutlined />,
      completed: <CheckCircleOutlined />,
      failed: <CloseCircleOutlined />,
      cancelled: <PauseCircleOutlined />
    };
    return icons[status] || <ClockCircleOutlined />;
  };

  const getProgressPercent = () => {
    if (!taskData) return 0;
    
    switch (taskData.status) {
      case 'pending': return 0;
      case 'running': return taskData.progress || 50;
      case 'completed': return 100;
      case 'failed': return taskData.progress || 0;
      case 'cancelled': return taskData.progress || 0;
      default: return 0;
    }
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

  if (!taskData) {
    return (
      <div style={{ padding: '24px', textAlign: 'center' }}>
        <Title level={3}>加载中...</Title>
      </div>
    );
  }

  return (
    <div style={{ padding: '24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <Title level={2}>模型训练执行</Title>
        <Space>
          <Button icon={<ReloadOutlined />} onClick={handleRefresh} loading={refreshing}>
            刷新
          </Button>
          <Button icon={<EyeOutlined />} onClick={handleViewLogs}>
            查看日志
          </Button>
          {taskData.status === 'running' && (
            <Button danger icon={<StopOutlined />} onClick={handleCancelTask}>
              取消任务
            </Button>
          )}
          {taskData.status === 'failed' && (
            <Button icon={<ReloadOutlined />} onClick={handleRetryTask}>
              重试
            </Button>
          )}
          {taskData.status === 'completed' && taskData.model_id && (
            <Button type="primary" icon={<LineChartOutlined />} onClick={handleViewResult}>
              查看结果
            </Button>
          )}
        </Space>
      </div>

      <Row gutter={24}>
        <Col span={16}>
          <Card title="训练进度" style={{ marginBottom: '24px' }}>
            <div style={{ marginBottom: '16px' }}>
              <Space align="center">
                {getStatusIcon(taskData.status)}
                <Tag color={getStatusColor(taskData.status)}>
                  {taskData.status === 'pending' && '等待中'}
                  {taskData.status === 'running' && '训练中'}
                  {taskData.status === 'completed' && '已完成'}
                  {taskData.status === 'failed' && '失败'}
                  {taskData.status === 'cancelled' && '已取消'}
                </Tag>
                <Text type="secondary">任务ID: {taskData.id}</Text>
              </Space>
            </div>
            
            <Progress
              percent={getProgressPercent()}
              status={taskData.status === 'failed' ? 'exception' : 'normal'}
              strokeColor={taskData.status === 'completed' ? '#52c41a' : undefined}
              style={{ marginBottom: '16px' }}
            />

            {taskData.current_step && (
              <Text>当前步骤: {taskData.current_step}</Text>
            )}

            {taskData.status === 'completed' && (
              <Alert
                message="训练完成"
                description="模型训练已成功完成，您可以查看训练结果和模型详情。"
                type="success"
                showIcon
                style={{ marginTop: '16px' }}
              />
            )}

            {taskData.status === 'failed' && (
              <Alert
                message="训练失败"
                description={taskData.error_message || "训练过程中发生错误，请查看日志了解详情。"}
                type="error"
                showIcon
                style={{ marginTop: '16px' }}
              />
            )}
          </Card>

          <Card title="任务详情">
            <Descriptions bordered column={2}>
              <Descriptions.Item label="模型名称">{taskData.model_name}</Descriptions.Item>
              <Descriptions.Item label="算法">{taskData.algorithm}</Descriptions.Item>
              <Descriptions.Item label="开始时间">
                {new Date(taskData.created_at).toLocaleString()}
              </Descriptions.Item>
              <Descriptions.Item label="结束时间">
                {taskData.completed_at ? new Date(taskData.completed_at).toLocaleString() : '-'}
              </Descriptions.Item>
              <Descriptions.Item label="运行时长">
                {formatDuration(taskData.duration || 0)}
              </Descriptions.Item>
              <Descriptions.Item label="数据集数量">
                {taskData.dataset_count || 0}
              </Descriptions.Item>
              <Descriptions.Item label="描述" span={2}>
                {taskData.description || '无描述'}
              </Descriptions.Item>
            </Descriptions>
          </Card>
        </Col>

        <Col span={8}>
          <Card title="实时统计" style={{ marginBottom: '24px' }}>
            <Row gutter={[16, 16]}>
              <Col span={12}>
                <Statistic 
                  title="训练样本数" 
                  value={taskData.train_samples || 0}
                />
              </Col>
              <Col span={12}>
                <Statistic 
                  title="测试样本数" 
                  value={taskData.test_samples || 0}
                />
              </Col>
              <Col span={12}>
                <Statistic 
                  title="特征数量" 
                  value={taskData.feature_count || 0}
                />
              </Col>
              <Col span={12}>
                <Statistic 
                  title="CV折数" 
                  value={taskData.cv_folds || 0}
                />
              </Col>
            </Row>
          </Card>

          {taskData.metrics && (
            <Card title="训练指标">
              <Row gutter={[16, 16]}>
                <Col span={24}>
                  <Statistic 
                    title="准确率" 
                    value={taskData.metrics.accuracy} 
                    precision={4}
                    suffix="%"
                  />
                </Col>
                <Col span={12}>
                  <Statistic 
                    title="精确率" 
                    value={taskData.metrics.precision} 
                    precision={4}
                  />
                </Col>
                <Col span={12}>
                  <Statistic 
                    title="召回率" 
                    value={taskData.metrics.recall} 
                    precision={4}
                  />
                </Col>
              </Row>
            </Card>
          )}
        </Col>
      </Row>

      {/* 日志模态框 */}
      <Modal
        title="训练日志"
        open={logModalVisible}
        onCancel={() => setLogModalVisible(false)}
        footer={null}
        width={800}
      >
        <div style={{ maxHeight: '400px', overflow: 'auto' }}>
          <Timeline>
            {taskLogs.map((log, index) => (
              <Timeline.Item 
                key={index}
                color={log.level === 'error' ? 'red' : log.level === 'warning' ? 'orange' : 'blue'}
              >
                <div>
                  <Text type="secondary">{new Date(log.timestamp).toLocaleString()}</Text>
                  <br />
                  <Text>{log.message}</Text>
                </div>
              </Timeline.Item>
            ))}
          </Timeline>
        </div>
      </Modal>
    </div>
  );
};

export default ModelTrainingExecutePage;