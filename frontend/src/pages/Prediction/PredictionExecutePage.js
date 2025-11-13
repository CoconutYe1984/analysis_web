import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
  Card, 
  Progress, 
  Typography, 
  Space, 
  Spin, 
  Alert, 
  Button, 
  Descriptions,
  Timeline,
  Modal,
  message
} from 'antd';
import {
  PlayCircleOutlined,
  PauseCircleOutlined,
  StopOutlined,
  ReloadOutlined,
  CheckCircleOutlined,
  ExclamationCircleOutlined,
  ClockCircleOutlined
} from '@ant-design/icons';
import * as predictionService from '../../services/predictionService';

const { Title, Text, Paragraph } = Typography;

const PredictionExecutePage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [predictionData, setPredictionData] = useState(location.state?.predictionData || null);
  const [taskId, setTaskId] = useState(location.state?.taskId || null);
  const [taskStatus, setTaskStatus] = useState('pending');
  const [progress, setProgress] = useState(0);
  const [logs, setLogs] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const intervalRef = useRef(null);

  useEffect(() => {
    if (taskId) {
      startPolling();
    } else if (predictionData) {
      startPrediction();
    } else {
      message.error('缺少预测配置数据');
      navigate('/predict/config');
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [taskId, predictionData]);

  const startPrediction = async () => {
    try {
      setLoading(true);
      const response = await predictionService.createPrediction(predictionData);
      setTaskId(response.task_id);
      setTaskStatus('running');
      message.success('预测任务已启动');
      startPolling();
    } catch (error) {
      console.error('启动预测失败:', error);
      setError(error.message || '启动预测失败');
      message.error('启动预测失败');
    } finally {
      setLoading(false);
    }
  };

  const startPolling = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }

    intervalRef.current = setInterval(async () => {
      try {
        const status = await predictionService.getPredictionTaskStatus(taskId);
        setTaskStatus(status.status);
        setProgress(status.progress || 0);
        
        if (status.logs) {
          setLogs(prev => [...prev, ...status.logs]);
        }

        if (status.status === 'completed') {
          clearInterval(intervalRef.current);
          message.success('预测任务完成');
          setTimeout(() => {
            navigate(`/results/${status.prediction_id}`);
          }, 2000);
        } else if (status.status === 'failed') {
          clearInterval(intervalRef.current);
          setError(status.error_message || '预测任务失败');
          message.error('预测任务失败');
        }
      } catch (error) {
        console.error('获取任务状态失败:', error);
      }
    }, 2000);
  };

  const handleCancelTask = () => {
    Modal.confirm({
      title: '确认取消任务',
      content: '确定要取消当前预测任务吗？此操作不可撤销。',
      okText: '确认取消',
      cancelText: '继续执行',
      okType: 'danger',
      onOk: async () => {
        try {
          await predictionService.cancelPredictionTask(taskId);
          setTaskStatus('cancelled');
          if (intervalRef.current) {
            clearInterval(intervalRef.current);
          }
          message.success('任务已取消');
          navigate('/tasks/center');
        } catch (error) {
          message.error('取消任务失败');
        }
      }
    });
  };

  const handleRetry = () => {
    setError(null);
    setLogs([]);
    setProgress(0);
    setTaskStatus('pending');
    startPrediction();
  };

  const getStatusIcon = () => {
    switch (taskStatus) {
      case 'running':
        return <PlayCircleOutlined style={{ color: '#1890ff' }} />;
      case 'completed':
        return <CheckCircleOutlined style={{ color: '#52c41a' }} />;
      case 'failed':
        return <ExclamationCircleOutlined style={{ color: '#ff4d4f' }} />;
      case 'cancelled':
        return <StopOutlined style={{ color: '#faad14' }} />;
      default:
        return <ClockCircleOutlined style={{ color: '#8c8c8c' }} />;
    }
  };

  const getStatusText = () => {
    switch (taskStatus) {
      case 'pending': return '等待开始';
      case 'running': return '执行中';
      case 'completed': return '已完成';
      case 'failed': return '执行失败';
      case 'cancelled': return '已取消';
      default: return '未知状态';
    }
  };

  return (
    <div style={{ padding: 24 }}>
      <Card>
        <Space direction="vertical" size="large" style={{ width: '100%' }}>
          <div>
            <Title level={2}>预测任务执行</Title>
            <Text type="secondary">监控预测任务执行状态</Text>
          </div>

          {/* 任务状态卡片 */}
          <Card size="small" title="任务状态">
            <Space direction="vertical" size="middle" style={{ width: '100%' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {getStatusIcon()}
                <Text strong style={{ fontSize: 16 }}>{getStatusText()}</Text>
                {taskId && (
                  <Text type="secondary">任务ID: {taskId}</Text>
                )}
              </div>

              {(taskStatus === 'running' || taskStatus === 'pending') && (
                <div>
                  <Progress 
                    percent={progress} 
                    status={taskStatus === 'running' ? 'active' : 'normal'}
                    showInfo
                  />
                  {loading && (
                    <div style={{ textAlign: 'center', marginTop: 16 }}>
                      <Spin size="large" />
                      <Paragraph style={{ marginTop: 8 }}>正在处理预测请求...</Paragraph>
                    </div>
                  )}
                </div>
              )}

              {error && (
                <Alert
                  message="执行错误"
                  description={error}
                  type="error"
                  showIcon
                  action={
                    <Button size="small" danger onClick={handleRetry}>
                      重试
                    </Button>
                  }
                />
              )}
            </Space>
          </Card>

          {/* 预测配置信息 */}
          {predictionData && (
            <Card size="small" title="预测配置">
              <Descriptions column={2} size="small">
                <Descriptions.Item label="选择模型">
                  {predictionData.model_name || predictionData.model_id}
                </Descriptions.Item>
                <Descriptions.Item label="数据文件">
                  {predictionData.file_name || '未指定'}
                </Descriptions.Item>
                <Descriptions.Item label="创建时间">
                  {new Date().toLocaleString()}
                </Descriptions.Item>
                <Descriptions.Item label="任务类型">
                  预测分析
                </Descriptions.Item>
              </Descriptions>
            </Card>
          )}

          {/* 执行日志 */}
          <Card size="small" title="执行日志">
            <div style={{ maxHeight: 300, overflowY: 'auto' }}>
              {logs.length > 0 ? (
                <Timeline>
                  {logs.map((log, index) => (
                    <Timeline.Item key={index}>
                      <Text code>{log.timestamp}</Text>
                      <br />
                      <Text>{log.message}</Text>
                    </Timeline.Item>
                  ))}
                </Timeline>
              ) : (
                <Text type="secondary">暂无日志信息</Text>
              )}
            </div>
          </Card>

          {/* 操作按钮 */}
          <Space>
            {(taskStatus === 'running' || taskStatus === 'pending') && (
              <Button 
                danger 
                icon={<StopOutlined />}
                onClick={handleCancelTask}
              >
                取消任务
              </Button>
            )}
            
            {taskStatus === 'failed' && (
              <Button 
                type="primary" 
                icon={<ReloadOutlined />}
                onClick={handleRetry}
              >
                重新执行
              </Button>
            )}

            <Button onClick={() => navigate('/predict/config')}>
              返回配置
            </Button>

            <Button onClick={() => navigate('/tasks/center')}>
              查看任务中心
            </Button>
          </Space>
        </Space>
      </Card>
    </div>
  );
};

export default PredictionExecutePage;