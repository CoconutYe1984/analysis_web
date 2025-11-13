import React, { useState, useEffect } from 'react';
import { Row, Col, Card, Statistic, Typography, Button, Space, List, Avatar, Spin, message } from 'antd';
import { 
  DatabaseOutlined, 
  ExperimentOutlined, 
  BarChartOutlined, 
  ClockCircleOutlined,
  PlusOutlined,
  FileTextOutlined
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { dataService } from '../../services/dataService';
import { modelService } from '../../services/modelService';
import { predictionService } from '../../services/predictionService';
import { taskService } from '../../services/taskService';

const { Title, Text } = Typography;

const DashboardPage = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    datasets: 0,
    models: 0,
    predictions: 0,
    runningTasks: 0
  });
  const [recentActivities, setRecentActivities] = useState([]);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      // 并行获取所有数据
      const [datasetsRes, modelsRes, predictionsRes, tasksRes] = await Promise.all([
        dataService.getDatasets({ limit: 1 }), // 只获取总数，不需要数据
        modelService.getModels({ limit: 1 }),
        predictionService.getPredictions({ limit: 1 }),
        taskService.getAllTasks({ limit: 10, status: 'running' })
      ]);

      // 计算统计数据
      const datasetsTotal = datasetsRes.total || 0;
      const modelsTotal = modelsRes.total || 0;
      const predictionsTotal = predictionsRes.total || 0;
      const runningTasksCount = (tasksRes.training_tasks || []).filter(t => t.status === 'running').length + 
                                (tasksRes.prediction_tasks || []).filter(t => t.status === 'running').length;

      setStats({
        datasets: datasetsTotal,
        models: modelsTotal,
        predictions: predictionsTotal,
        runningTasks: runningTasksCount
      });

      // 获取最近活动（从任务和数据集获取）
      const [allTasksRes, recentDatasetsRes] = await Promise.all([
        taskService.getAllTasks({ limit: 10 }),
        dataService.getDatasets({ limit: 5 }) // 获取最近上传的数据集
      ]);
      
      const activities = generateRecentActivities(allTasksRes, recentDatasetsRes);
      setRecentActivities(activities);
    } catch (error) {
      console.error('获取仪表板数据失败:', error);
      message.error('获取仪表板数据失败');
    } finally {
      setLoading(false);
    }
  };

  const generateRecentActivities = (tasksData, datasetsData) => {
    const activities = [];
    
    // 处理训练任务
    if (tasksData.training_tasks) {
      tasksData.training_tasks.forEach(task => {
        activities.push({
          id: `training_${task.id}`,
          action: getTaskAction(task.status, 'training'),
          target: task.name || `训练任务 #${task.id}`,
          time: formatTime(task.created_at),
          createdAt: task.created_at, // 保存原始时间用于排序
          status: task.status
        });
      });
    }

    // 处理预测任务
    if (tasksData.prediction_tasks) {
      tasksData.prediction_tasks.forEach(task => {
        activities.push({
          id: `prediction_${task.id}`,
          action: getTaskAction(task.status, 'prediction'),
          target: task.name || `预测任务 #${task.id}`,
          time: formatTime(task.created_at),
          createdAt: task.created_at, // 保存原始时间用于排序
          status: task.status
        });
      });
    }

    // 处理最近上传的数据集
    if (datasetsData && datasetsData.datasets) {
      datasetsData.datasets.forEach(dataset => {
        const datasetType = (dataset.dataset_type || '').toLowerCase();
        const actionText = datasetType === 'sequence' ? '上传测序数据' : '上传表型数据';
        activities.push({
          id: `dataset_${dataset.id}`,
          action: actionText,
          target: dataset.file_name || dataset.name,
          time: formatTime(dataset.created_at),
          createdAt: dataset.created_at,
          status: 'completed'
        });
      });
    }

    // 按创建时间排序（最新的在前），取最近5条
    return activities
      .sort((a, b) => {
        const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return timeB - timeA;
      })
      .slice(0, 5);
  };

  const getTaskAction = (status, taskType) => {
    const typeMap = {
      training: {
        pending: '创建训练任务',
        running: '训练进行中',
        completed: '完成模型训练',
        failed: '训练任务失败',
        cancelled: '取消训练任务'
      },
      prediction: {
        pending: '创建预测任务',
        running: '预测进行中',
        completed: '完成预测任务',
        failed: '预测任务失败',
        cancelled: '取消预测任务'
      }
    };
    return typeMap[taskType]?.[status] || '任务更新';
  };

  const formatTime = (dateString) => {
    if (!dateString) return '未知时间';
    const date = new Date(dateString);
    const now = new Date();
    const diff = now - date;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (minutes < 1) return '刚刚';
    if (minutes < 60) return `${minutes}分钟前`;
    if (hours < 24) return `${hours}小时前`;
    if (days < 7) return `${days}天前`;
    return date.toLocaleDateString();
  };

  const quickActions = [
    {
      title: '上传测序数据',
      description: '上传新的测序数据文件',
      icon: <DatabaseOutlined />,
      path: '/upload/sequence',
      color: '#1890ff'
    },
    {
      title: '训练模型',
      description: '配置并开始模型训练',
      icon: <ExperimentOutlined />,
      path: '/train/config',
      color: '#52c41a'
    },
    {
      title: '执行预测',
      description: '使用训练好的模型预测',
      icon: <BarChartOutlined />,
      path: '/predict/config',
      color: '#faad14'
    },
    {
      title: '查看任务',
      description: '监控正在执行的任务',
      icon: <ClockCircleOutlined />,
      path: '/tasks/center',
      color: '#f5222d'
    }
  ];

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '400px' }}>
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <Title level={2}>仪表板</Title>
        <Text type="secondary">欢迎回到测序数据分析系统</Text>
      </div>

      {/* 统计卡片 */}
      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={6}>
          <Card>
            <Statistic
              title="数据集"
              value={stats.datasets}
              prefix={<DatabaseOutlined />}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="训练模型"
              value={stats.models}
              prefix={<ExperimentOutlined />}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="预测结果"
              value={stats.predictions}
              prefix={<BarChartOutlined />}
              valueStyle={{ color: '#faad14' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="运行中任务"
              value={stats.runningTasks}
              prefix={<ClockCircleOutlined />}
              valueStyle={{ color: '#f5222d' }}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={16}>
        {/* 快速操作 */}
        <Col span={16}>
          <Card title="快速操作" style={{ marginBottom: 24 }}>
            <Row gutter={16}>
              {quickActions.map(action => (
                <Col span={12} key={action.path} style={{ marginBottom: 16 }}>
                  <Card 
                    hoverable
                    size="small"
                    style={{ 
                      borderLeft: `4px solid ${action.color}`,
                      cursor: 'pointer'
                    }}
                    onClick={() => navigate(action.path)}
                  >
                    <Space>
                      <div style={{ color: action.color, fontSize: 24 }}>
                        {action.icon}
                      </div>
                      <div>
                        <div style={{ fontWeight: 'bold' }}>{action.title}</div>
                        <Text type="secondary" style={{ fontSize: 12 }}>
                          {action.description}
                        </Text>
                      </div>
                    </Space>
                  </Card>
                </Col>
              ))}
            </Row>
          </Card>
        </Col>

        {/* 最近活动 */}
        <Col span={8}>
          <Card 
            title="最近活动" 
            extra={
              <Button 
                type="link" 
                onClick={() => navigate('/tasks/center')}
              >
                查看全部
              </Button>
            }
          >
            <List
              size="small"
              dataSource={recentActivities}
              renderItem={item => (
                <List.Item>
                  <List.Item.Meta
                    avatar={
                      <Avatar 
                        size="small" 
                        icon={<FileTextOutlined />}
                        style={{ 
                          backgroundColor: item.status === 'completed' ? '#52c41a' : '#faad14' 
                        }}
                      />
                    }
                    title={
                      <div>
                        <Text style={{ fontSize: 12 }}>{item.action}</Text>
                      </div>
                    }
                    description={
                      <div>
                        <div style={{ fontSize: 11 }}>{item.target}</div>
                        <Text type="secondary" style={{ fontSize: 10 }}>
                          {item.time}
                        </Text>
                      </div>
                    }
                  />
                </List.Item>
              )}
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default DashboardPage;