import React, { useState, useEffect } from 'react';
import {
  Typography, Card, Table, Space, Button, Tag, Input, Select, 
  Tabs, Statistic, Row, Col, Tooltip, Progress, Modal, message,
  Empty, Spin
} from 'antd';
import {
  SearchOutlined, ReloadOutlined, PlayCircleOutlined,
  PauseCircleOutlined, StopOutlined, EyeOutlined,
  ExperimentOutlined, BarChartOutlined, ClockCircleOutlined,
  CheckCircleOutlined, ExclamationCircleOutlined
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { taskService } from '../../services/taskService';

const { Title, Text } = Typography;
const { Search } = Input;
const { Option } = Select;
const { TabPane } = Tabs;
const { confirm } = Modal;

const TasksPage = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('all');
  const [trainingTasks, setTrainingTasks] = useState([]);
  const [predictionTasks, setPredictionTasks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [statusFilter, setStatusFilter] = useState(null);
  const [stats, setStats] = useState({
    total: 0,
    running: 0,
    completed: 0,
    failed: 0
  });

  useEffect(() => {
    fetchTasks();
    // 设置自动刷新
    const interval = setInterval(fetchTasks, 30000); // 30秒刷新一次
    return () => clearInterval(interval);
  }, [searchText, statusFilter]);

  const fetchTasks = async () => {
    setLoading(true);
    try {
      const params = {};
      if (searchText) params.search = searchText;
      if (statusFilter) params.status = statusFilter;

      const [trainingResponse, predictionResponse] = await Promise.all([
        taskService.getTrainingTasks(params),
        taskService.getPredictionTasks(params)
      ]);

      setTrainingTasks(trainingResponse.tasks || []);
      setPredictionTasks(predictionResponse.tasks || []);
      
      // 计算统计信息
      const allTasks = [
        ...(trainingResponse.tasks || []),
        ...(predictionResponse.tasks || [])
      ];
      const total = allTasks.length;
      const running = allTasks.filter(t => t.status === 'running').length;
      const completed = allTasks.filter(t => t.status === 'completed').length;
      const failed = allTasks.filter(t => t.status === 'failed').length;
      
      setStats({ total, running, completed, failed });

    } catch (error) {
      message.error('获取任务列表失败');
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetails = (record, type) => {
    const path = type === 'training' 
      ? `/train/execute?taskId=${record.id}` 
      : `/predict/execute?taskId=${record.id}`;
    navigate(path);
  };

  const handleCancelTask = (record, type) => {
    confirm({
      title: '确认取消任务',
      content: `确定要取消任务 "${record.name}" 吗？`,
      okText: '取消任务',
      okType: 'danger',
      cancelText: '返回',
      onOk: async () => {
        try {
          if (type === 'training') {
            await taskService.cancelTrainingTask(record.id);
          } else {
            await taskService.cancelPredictionTask(record.id);
          }
          message.success('任务已取消');
          fetchTasks();
        } catch (error) {
          message.error('取消任务失败');
        }
      },
    });
  };

  const getStatusTag = (status) => {
    const statusMap = {
      pending: { color: 'default', text: '等待中', icon: <ClockCircleOutlined /> },
      running: { color: 'processing', text: '运行中', icon: <PlayCircleOutlined /> },
      completed: { color: 'success', text: '已完成', icon: <CheckCircleOutlined /> },
      failed: { color: 'error', text: '失败', icon: <ExclamationCircleOutlined /> },
      cancelled: { color: 'default', text: '已取消', icon: <StopOutlined /> }
    };
    const config = statusMap[status] || statusMap.pending;
    
    return (
      <Tag color={config.color} icon={config.icon}>
        {config.text}
      </Tag>
    );
  };

  const formatDuration = (startTime, endTime) => {
    if (!startTime) return '-';
    
    const start = new Date(startTime);
    const end = endTime ? new Date(endTime) : new Date();
    const duration = Math.floor((end - start) / 1000); // 秒
    
    if (duration < 60) return `${duration}秒`;
    if (duration < 3600) return `${Math.floor(duration / 60)}分钟`;
    return `${Math.floor(duration / 3600)}小时${Math.floor((duration % 3600) / 60)}分钟`;
  };

  const trainingColumns = [
    {
      title: '任务名称',
      dataIndex: 'name',
      key: 'name',
      render: (text, record) => (
        <div>
          <div style={{ fontWeight: 500 }}>{text}</div>
          <Text type="secondary" style={{ fontSize: 12 }}>
            ID: {record.id}
          </Text>
        </div>
      ),
    },
    {
      title: '算法',
      dataIndex: 'algorithm',
      key: 'algorithm',
      width: 120,
      render: (algorithm) => {
        const algorithmMap = {
          random_forest: '随机森林',
          logistic_regression: '逻辑回归',
          svm: '支持向量机',
          neural_network: '神经网络',
          xgboost: 'XGBoost'
        };
        return algorithmMap[algorithm] || algorithm;
      },
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status) => getStatusTag(status),
    },
    {
      title: '进度',
      key: 'progress',
      width: 120,
      render: (_, record) => {
        if (record.status === 'completed') {
          return <Progress percent={100} size="small" status="success" />;
        } else if (record.status === 'running') {
          return <Progress percent={65} size="small" status="active" />;
        } else if (record.status === 'failed') {
          return <Progress percent={30} size="small" status="exception" />;
        }
        return <Progress percent={0} size="small" />;
      },
    },
    {
      title: '耗时',
      key: 'duration',
      width: 100,
      render: (_, record) => formatDuration(record.started_at, record.completed_at),
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 160,
      render: (date) => new Date(date).toLocaleString(),
    },
    {
      title: '操作',
      key: 'action',
      width: 150,
      render: (_, record) => (
        <Space size="small">
          <Tooltip title="查看详情">
            <Button 
              type="link" 
              icon={<EyeOutlined />} 
              onClick={() => handleViewDetails(record, 'training')}
            />
          </Tooltip>
          {(record.status === 'running' || record.status === 'pending') && (
            <Tooltip title="取消任务">
              <Button 
                type="link" 
                danger 
                icon={<StopOutlined />} 
                onClick={() => handleCancelTask(record, 'training')}
              />
            </Tooltip>
          )}
        </Space>
      ),
    },
  ];

  const predictionColumns = [
    {
      title: '任务名称',
      dataIndex: 'name',
      key: 'name',
      render: (text, record) => (
        <div>
          <div style={{ fontWeight: 500 }}>{text}</div>
          <Text type="secondary" style={{ fontSize: 12 }}>
            ID: {record.id}
          </Text>
        </div>
      ),
    },
    {
      title: '模型',
      dataIndex: 'model_name',
      key: 'model_name',
      width: 150,
      render: (text) => text || '未知模型',
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status) => getStatusTag(status),
    },
    {
      title: '进度',
      key: 'progress',
      width: 120,
      render: (_, record) => {
        if (record.status === 'completed') {
          return <Progress percent={100} size="small" status="success" />;
        } else if (record.status === 'running') {
          return <Progress percent={80} size="small" status="active" />;
        } else if (record.status === 'failed') {
          return <Progress percent={20} size="small" status="exception" />;
        }
        return <Progress percent={0} size="small" />;
      },
    },
    {
      title: '耗时',
      key: 'duration',
      width: 100,
      render: (_, record) => formatDuration(record.started_at, record.completed_at),
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 160,
      render: (date) => new Date(date).toLocaleString(),
    },
    {
      title: '操作',
      key: 'action',
      width: 150,
      render: (_, record) => (
        <Space size="small">
          <Tooltip title="查看详情">
            <Button 
              type="link" 
              icon={<EyeOutlined />} 
              onClick={() => handleViewDetails(record, 'prediction')}
            />
          </Tooltip>
          {(record.status === 'running' || record.status === 'pending') && (
            <Tooltip title="取消任务">
              <Button 
                type="link" 
                danger 
                icon={<StopOutlined />} 
                onClick={() => handleCancelTask(record, 'prediction')}
              />
            </Tooltip>
          )}
        </Space>
      ),
    },
  ];

  const getAllTasks = () => {
    return [
      ...trainingTasks.map(task => ({ ...task, type: 'training' })),
      ...predictionTasks.map(task => ({ ...task, type: 'prediction' }))
    ].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  };

  const allTaskColumns = [
    {
      title: '任务名称',
      dataIndex: 'name',
      key: 'name',
      render: (text, record) => (
        <div>
          <Space>
            {record.type === 'training' ? 
              <ExperimentOutlined style={{ color: '#1890ff' }} /> : 
              <BarChartOutlined style={{ color: '#52c41a' }} />
            }
            <div>
              <div style={{ fontWeight: 500 }}>{text}</div>
              <Text type="secondary" style={{ fontSize: 12 }}>
                {record.type === 'training' ? '模型训练' : '预测分析'}
              </Text>
            </div>
          </Space>
        </div>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status) => getStatusTag(status),
    },
    {
      title: '进度',
      key: 'progress',
      width: 120,
      render: (_, record) => {
        const percent = record.status === 'completed' ? 100 : 
                      record.status === 'running' ? 70 :
                      record.status === 'failed' ? 25 : 0;
        const status = record.status === 'completed' ? 'success' :
                     record.status === 'running' ? 'active' :
                     record.status === 'failed' ? 'exception' : 'normal';
        return <Progress percent={percent} size="small" status={status} />;
      },
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 160,
      render: (date) => new Date(date).toLocaleString(),
    },
    {
      title: '操作',
      key: 'action',
      width: 150,
      render: (_, record) => (
        <Space size="small">
          <Tooltip title="查看详情">
            <Button 
              type="link" 
              icon={<EyeOutlined />} 
              onClick={() => handleViewDetails(record, record.type)}
            />
          </Tooltip>
          {(record.status === 'running' || record.status === 'pending') && (
            <Tooltip title="取消任务">
              <Button 
                type="link" 
                danger 
                icon={<StopOutlined />} 
                onClick={() => handleCancelTask(record, record.type)}
              />
            </Tooltip>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <Title level={2}>任务中心</Title>
        <Text type="secondary">
          统一管理和监控所有训练任务和预测任务
        </Text>
      </div>

      {/* 统计卡片 */}
      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={6}>
          <Card>
            <Statistic
              title="总任务数"
              value={stats.total}
              prefix={<ClockCircleOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="运行中"
              value={stats.running}
              valueStyle={{ color: '#1890ff' }}
              prefix={<PlayCircleOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="已完成"
              value={stats.completed}
              valueStyle={{ color: '#52c41a' }}
              prefix={<CheckCircleOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="失败"
              value={stats.failed}
              valueStyle={{ color: '#f5222d' }}
              prefix={<ExclamationCircleOutlined />}
            />
          </Card>
        </Col>
      </Row>

      {/* 操作工具栏 */}
      <Card style={{ marginBottom: 16 }}>
        <Row justify="space-between" align="middle">
          <Col>
            <Space>
              <Search
                placeholder="搜索任务名称"
                allowClear
                enterButton={<SearchOutlined />}
                size="middle"
                onSearch={setSearchText}
                style={{ width: 250 }}
              />
              <Select
                placeholder="筛选状态"
                allowClear
                onChange={setStatusFilter}
                style={{ width: 120 }}
              >
                <Option value="pending">等待中</Option>
                <Option value="running">运行中</Option>
                <Option value="completed">已完成</Option>
                <Option value="failed">失败</Option>
                <Option value="cancelled">已取消</Option>
              </Select>
            </Space>
          </Col>
          <Col>
            <Button 
              icon={<ReloadOutlined />} 
              onClick={fetchTasks}
              loading={loading}
            >
              刷新
            </Button>
          </Col>
        </Row>
      </Card>

      {/* 任务列表 */}
      <Card>
        <Tabs activeKey={activeTab} onChange={setActiveTab}>
          <TabPane 
            tab={<span><ClockCircleOutlined />全部任务</span>} 
            key="all"
          >
            {getAllTasks().length === 0 ? (
              <Empty 
                description="暂无任务" 
                style={{ padding: '60px 0' }}
              />
            ) : (
              <Table
                columns={allTaskColumns}
                dataSource={getAllTasks()}
                loading={loading}
                rowKey="id"
                pagination={{
                  pageSize: 10,
                  showSizeChanger: true,
                  showQuickJumper: true,
                  showTotal: (total, range) =>
                    `显示 ${range[0]}-${range[1]} 条，共 ${total} 条`,
                }}
              />
            )}
          </TabPane>
          
          <TabPane 
            tab={<span><ExperimentOutlined />模型训练</span>} 
            key="training"
          >
            {trainingTasks.length === 0 ? (
              <Empty 
                description="暂无训练任务" 
                style={{ padding: '60px 0' }}
              />
            ) : (
              <Table
                columns={trainingColumns}
                dataSource={trainingTasks}
                loading={loading}
                rowKey="id"
                pagination={{
                  pageSize: 10,
                  showSizeChanger: true,
                  showQuickJumper: true,
                  showTotal: (total, range) =>
                    `显示 ${range[0]}-${range[1]} 条，共 ${total} 条`,
                }}
              />
            )}
          </TabPane>
          
          <TabPane 
            tab={<span><BarChartOutlined />预测分析</span>} 
            key="prediction"
          >
            {predictionTasks.length === 0 ? (
              <Empty 
                description="暂无预测任务" 
                style={{ padding: '60px 0' }}
              />
            ) : (
              <Table
                columns={predictionColumns}
                dataSource={predictionTasks}
                loading={loading}
                rowKey="id"
                pagination={{
                  pageSize: 10,
                  showSizeChanger: true,
                  showQuickJumper: true,
                  showTotal: (total, range) =>
                    `显示 ${range[0]}-${range[1]} 条，共 ${total} 条`,
                }}
              />
            )}
          </TabPane>
        </Tabs>
      </Card>
    </div>
  );
};

export default TasksPage;