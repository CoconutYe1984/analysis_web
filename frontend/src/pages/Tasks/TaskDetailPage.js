import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  Card, 
  Typography, 
  Space, 
  Descriptions, 
  Timeline,
  Button, 
  Alert, 
  Spin, 
  Tag,
  Progress,
  Row,
  Col,
  Statistic,
  Modal,
  message,
  Tabs,
  Table
} from 'antd';
import {
  PlayCircleOutlined,
  PauseCircleOutlined,
  StopOutlined,
  ReloadOutlined,
  DownloadOutlined,
  DeleteOutlined,
  ExclamationCircleOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  BugOutlined
} from '@ant-design/icons';
import * as taskService from '../../services/taskService';

const { Title, Text, Paragraph } = Typography;
const { TabPane } = Tabs;

const TaskDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [logs, setLogs] = useState([]);
  const [logsLoading, setLogsLoading] = useState(false);

  useEffect(() => {
    fetchTaskDetail();
    fetchTaskLogs();
  }, [id]);

  const fetchTaskDetail = async () => {
    try {
      setLoading(true);
      const data = await taskService.getTaskDetail(id);
      setTask(data);
    } catch (error) {
      console.error('获取任务详情失败:', error);
      setError(error.message || '获取任务详情失败');
      message.error('获取任务详情失败');
    } finally {
      setLoading(false);
    }
  };

  const fetchTaskLogs = async () => {
    try {
      setLogsLoading(true);
      const logs = await taskService.getTaskLogs(id);
      setLogs(logs);
    } catch (error) {
      console.error('获取任务日志失败:', error);
    } finally {
      setLogsLoading(false);
    }
  };

  const handleRetryTask = () => {
    Modal.confirm({
      title: '确认重新执行',
      content: '确定要重新执行这个任务吗？',
      okText: '确认执行',
      cancelText: '取消',
      onOk: async () => {
        try {
          await taskService.retryTask(id);
          message.success('任务重新执行成功');
          fetchTaskDetail();
          navigate('/tasks/center');
        } catch (error) {
          message.error('重新执行失败');
        }
      }
    });
  };

  const handleCancelTask = () => {
    Modal.confirm({
      title: '确认取消任务',
      content: '确定要取消这个任务吗？此操作不可撤销。',
      okText: '确认取消',
      cancelText: '继续执行',
      okType: 'danger',
      onOk: async () => {
        try {
          await taskService.cancelTask(id);
          message.success('任务已取消');
          fetchTaskDetail();
        } catch (error) {
          message.error('取消任务失败');
        }
      }
    });
  };

  const handleDeleteTask = () => {
    Modal.confirm({
      title: '确认删除任务',
      content: '确定要删除这个任务吗？任务数据将被永久删除。',
      okText: '确认删除',
      cancelText: '取消',
      okType: 'danger',
      onOk: async () => {
        try {
          await taskService.deleteTask(id);
          message.success('任务已删除');
          navigate('/tasks/center');
        } catch (error) {
          message.error('删除任务失败');
        }
      }
    });
  };

  const handleDownloadLogs = async () => {
    try {
      const blob = await taskService.downloadTaskLogs(id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `task_${id}_logs.txt`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      message.success('日志下载成功');
    } catch (error) {
      message.error('日志下载失败');
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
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

  const getStatusColor = (status) => {
    switch (status) {
      case 'running': return 'processing';
      case 'completed': return 'success';
      case 'failed': return 'error';
      case 'cancelled': return 'warning';
      default: return 'default';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'pending': return '等待执行';
      case 'running': return '执行中';
      case 'completed': return '已完成';
      case 'failed': return '执行失败';
      case 'cancelled': return '已取消';
      default: return '未知状态';
    }
  };

  const getTaskTypeText = (type) => {
    switch (type) {
      case 'training': return '模型训练';
      case 'prediction': return '预测分析';
      case 'data_upload': return '数据上传';
      default: return '其他';
    }
  };

  const stepColumns = [
    {
      title: '步骤',
      dataIndex: 'step',
      key: 'step',
      width: 80,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status) => (
        <Tag color={getStatusColor(status)}>
          {getStatusText(status)}
        </Tag>
      ),
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
    },
    {
      title: '开始时间',
      dataIndex: 'start_time',
      key: 'start_time',
      width: 160,
      render: (time) => time ? new Date(time).toLocaleString() : '-',
    },
    {
      title: '结束时间',
      dataIndex: 'end_time',
      key: 'end_time',
      width: 160,
      render: (time) => time ? new Date(time).toLocaleString() : '-',
    },
    {
      title: '耗时',
      dataIndex: 'duration',
      key: 'duration',
      width: 80,
      render: (duration) => duration ? `${duration}s` : '-',
    }
  ];

  if (loading) {
    return (
      <div style={{ padding: 24, textAlign: 'center' }}>
        <Spin size="large" />
        <Paragraph style={{ marginTop: 16 }}>正在加载任务详情...</Paragraph>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: 24 }}>
        <Alert
          message="加载失败"
          description={error}
          type="error"
          showIcon
          action={
            <Button size="small" onClick={fetchTaskDetail}>
              重试
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div style={{ padding: 24 }}>
      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        <div>
          <Title level={2}>任务详情</Title>
          <Text type="secondary">查看任务执行详情和日志</Text>
        </div>

        {/* 任务状态概览 */}
        <Card>
          <Row gutter={[16, 16]}>
            <Col span={6}>
              <Space direction="vertical" align="center" style={{ width: '100%' }}>
                {getStatusIcon(task?.status)}
                <Statistic 
                  title="任务状态" 
                  value={getStatusText(task?.status)}
                />
              </Space>
            </Col>
            <Col span={6}>
              <Statistic 
                title="任务类型" 
                value={getTaskTypeText(task?.task_type)}
              />
            </Col>
            <Col span={6}>
              <Statistic 
                title="进度" 
                value={task?.progress || 0}
                suffix="%"
              />
            </Col>
            <Col span={6}>
              <Statistic 
                title="执行时间" 
                value={task?.execution_time || 0}
                suffix="秒"
                precision={2}
              />
            </Col>
          </Row>
        </Card>

        {/* 基本信息 */}
        <Card title="基本信息">
          <Descriptions column={3} size="small">
            <Descriptions.Item label="任务ID">
              {task?.id}
            </Descriptions.Item>
            <Descriptions.Item label="任务名称">
              {task?.name || '-'}
            </Descriptions.Item>
            <Descriptions.Item label="任务类型">
              <Tag color="blue">{getTaskTypeText(task?.task_type)}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="创建时间">
              {new Date(task?.created_at).toLocaleString()}
            </Descriptions.Item>
            <Descriptions.Item label="开始时间">
              {task?.started_at ? new Date(task.started_at).toLocaleString() : '-'}
            </Descriptions.Item>
            <Descriptions.Item label="完成时间">
              {task?.completed_at ? new Date(task.completed_at).toLocaleString() : '-'}
            </Descriptions.Item>
            <Descriptions.Item label="创建用户">
              {task?.created_by_username || '-'}
            </Descriptions.Item>
            <Descriptions.Item label="优先级">
              <Tag color={task?.priority === 'high' ? 'red' : task?.priority === 'medium' ? 'orange' : 'default'}>
                {task?.priority || 'normal'}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="重试次数">
              {task?.retry_count || 0}
            </Descriptions.Item>
          </Descriptions>
          
          {task?.description && (
            <>
              <Title level={5} style={{ marginTop: 16 }}>任务描述</Title>
              <Paragraph>{task.description}</Paragraph>
            </>
          )}
        </Card>

        {/* 进度状态 */}
        {task?.status === 'running' && (
          <Card title="执行进度">
            <Progress 
              percent={task.progress} 
              status="active"
              showInfo
            />
            {task?.current_step && (
              <Text type="secondary" style={{ marginTop: 8, display: 'block' }}>
                当前步骤: {task.current_step}
              </Text>
            )}
          </Card>
        )}

        {/* 错误信息 */}
        {task?.status === 'failed' && task?.error_message && (
          <Alert
            message="执行失败"
            description={task.error_message}
            type="error"
            showIcon
            icon={<BugOutlined />}
          />
        )}

        {/* 详细信息标签页 */}
        <Card>
          <Tabs defaultActiveKey="logs">
            <TabPane tab="执行日志" key="logs">
              <div style={{ marginBottom: 16 }}>
                <Button 
                  icon={<DownloadOutlined />}
                  onClick={handleDownloadLogs}
                  size="small"
                >
                  下载日志
                </Button>
              </div>
              
              <div 
                style={{ 
                  maxHeight: 400, 
                  overflowY: 'auto',
                  background: '#f5f5f5',
                  padding: 16,
                  border: '1px solid #d9d9d9',
                  borderRadius: 4
                }}
              >
                {logsLoading ? (
                  <div style={{ textAlign: 'center' }}>
                    <Spin />
                    <Text style={{ marginLeft: 8 }}>加载日志中...</Text>
                  </div>
                ) : logs.length > 0 ? (
                  <Timeline>
                    {logs.map((log, index) => (
                      <Timeline.Item key={index}>
                        <Text code style={{ fontSize: 12 }}>
                          {log.timestamp}
                        </Text>
                        <br />
                        <Text style={{ fontSize: 13 }}>
                          {log.message}
                        </Text>
                        {log.level === 'ERROR' && (
                          <Tag color="red" size="small" style={{ marginLeft: 8 }}>
                            错误
                          </Tag>
                        )}
                      </Timeline.Item>
                    ))}
                  </Timeline>
                ) : (
                  <Text type="secondary">暂无日志信息</Text>
                )}
              </div>
            </TabPane>

            <TabPane tab="执行步骤" key="steps">
              <Table
                columns={stepColumns}
                dataSource={task?.steps || []}
                rowKey="step"
                pagination={false}
                size="small"
              />
            </TabPane>

            <TabPane tab="配置参数" key="config">
              <Card size="small">
                <pre style={{ 
                  background: '#f5f5f5', 
                  padding: 16, 
                  borderRadius: 4,
                  fontSize: 12,
                  overflow: 'auto'
                }}>
                  {JSON.stringify(task?.config || {}, null, 2)}
                </pre>
              </Card>
            </TabPane>
          </Tabs>
        </Card>

        {/* 操作按钮 */}
        <Card>
          <Space>
            {(task?.status === 'failed' || task?.status === 'cancelled') && (
              <Button 
                type="primary"
                icon={<ReloadOutlined />}
                onClick={handleRetryTask}
              >
                重新执行
              </Button>
            )}

            {task?.status === 'running' && (
              <Button 
                danger
                icon={<StopOutlined />}
                onClick={handleCancelTask}
              >
                取消任务
              </Button>
            )}

            {(task?.status === 'completed' || task?.status === 'failed' || task?.status === 'cancelled') && (
              <Button 
                danger
                icon={<DeleteOutlined />}
                onClick={handleDeleteTask}
              >
                删除任务
              </Button>
            )}

            <Button onClick={() => navigate('/tasks/center')}>
              返回任务中心
            </Button>

            {task?.task_type === 'training' && task?.status === 'completed' && (
              <Button onClick={() => navigate('/models/management')}>
                查看模型
              </Button>
            )}

            {task?.task_type === 'prediction' && task?.status === 'completed' && (
              <Button onClick={() => navigate('/results/management')}>
                查看结果
              </Button>
            )}
          </Space>
        </Card>
      </Space>
    </div>
  );
};

export default TaskDetailPage;