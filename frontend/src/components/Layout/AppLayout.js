import React, { useState, useEffect } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  Layout,
  Menu,
  Avatar,
  Dropdown,
  Space,
  Typography,
  Badge,
  Popover,
  List,
  Spin,
  Button,
  message
} from 'antd';
import {
  DashboardOutlined,
  CloudUploadOutlined,
  DatabaseOutlined,
  ExperimentOutlined,
  BarChartOutlined,
  UnorderedListOutlined,
  UserOutlined,
  LogoutOutlined,
  BellOutlined,
  FileTextOutlined
} from '@ant-design/icons';
import { useAuth } from '../../contexts/AuthContext';
import { taskService } from '../../services/taskService';
import { dataService } from '../../services/dataService';

const { Header, Sider, Content } = Layout;
const { Title, Text } = Typography;

const AppLayout = () => {
  const [collapsed, setCollapsed] = useState(false);
  const [notificationVisible, setNotificationVisible] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [loadingNotifications, setLoadingNotifications] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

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

  const getStatusColor = (item) => {
    if (item.type === 'dataset') return '#1890ff';
    if (item.status === 'running') return '#faad14';
    if (item.status === 'failed') return '#ff4d4f';
    return '#52c41a';
  };

  const loadNotifications = async (showLoading = true) => {
    if (showLoading) setLoadingNotifications(true);
    try {
      const [tasksRes, datasetsRes] = await Promise.all([
        taskService.getAllTasks({ limit: 10 }),
        dataService.getDatasets({ limit: 5 })
      ]);

      const items = [];

      if (tasksRes.training_tasks) {
        tasksRes.training_tasks.forEach(task => {
          items.push({
            id: `training_${task.id}`,
            type: 'training',
            action: getTaskAction(task.status, 'training'),
            target: task.name || `训练任务 #${task.id}`,
            createdAt: task.created_at,
            status: task.status,
            link: '/tasks/center'
          });
        });
      }

      if (tasksRes.prediction_tasks) {
        tasksRes.prediction_tasks.forEach(task => {
          items.push({
            id: `prediction_${task.id}`,
            type: 'prediction',
            action: getTaskAction(task.status, 'prediction'),
            target: task.name || `预测任务 #${task.id}`,
            createdAt: task.created_at,
            status: task.status,
            link: '/tasks/center'
          });
        });
      }

      if (datasetsRes && datasetsRes.datasets) {
        datasetsRes.datasets.forEach(dataset => {
          const datasetType = (dataset.dataset_type || '').toLowerCase();
          const actionText = datasetType === 'sequence' ? '上传测序数据' : '上传表型数据';
          items.push({
            id: `dataset_${dataset.id}`,
            type: 'dataset',
            action: actionText,
            target: dataset.file_name || dataset.name,
            createdAt: dataset.created_at,
            status: 'completed',
            link: datasetType === 'sequence'
              ? `/data/sequence/${dataset.id}`
              : `/data/phenotype/${dataset.id}`
          });
        });
      }

      const sortedItems = items
        .sort((a, b) => {
          const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
          const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
          return timeB - timeA;
        })
        .slice(0, 5);

      setNotifications(sortedItems);
      setUnreadCount(items.filter(item => item.status === 'running').length);
    } catch (error) {
      console.error('获取通知失败:', error);
      message.error('获取通知失败');
    } finally {
      if (showLoading) setLoadingNotifications(false);
    }
  };

  useEffect(() => {
    loadNotifications(false);
  }, []);

  const menuItems = [
    {
      key: '/dashboard',
      icon: <DashboardOutlined />,
      label: '仪表板',
    },
    {
      key: 'data',
      icon: <DatabaseOutlined />,
      label: '数据管理',
      children: [
        {
          key: '/upload/sequence',
          icon: <CloudUploadOutlined />,
          label: '测序数据上传',
        },
        {
          key: '/upload/phenotype',
          icon: <CloudUploadOutlined />,
          label: '表型数据上传',
        },
        {
          key: '/data/management',
          icon: <DatabaseOutlined />,
          label: '数据管理',
        },
      ],
    },
    {
      key: 'model',
      icon: <ExperimentOutlined />,
      label: '模型训练',
      children: [
        {
          key: '/train/config',
          icon: <ExperimentOutlined />,
          label: '训练配置',
        },
        {
          key: '/models/management',
          icon: <ExperimentOutlined />,
          label: '模型管理',
        },
      ],
    },
    {
      key: 'prediction',
      icon: <BarChartOutlined />,
      label: '预测分析',
      children: [
        {
          key: '/predict/config',
          icon: <BarChartOutlined />,
          label: '预测配置',
        },
        {
          key: '/results/management',
          icon: <BarChartOutlined />,
          label: '结果管理',
        },
      ],
    },
    {
      key: '/tasks/center',
      icon: <UnorderedListOutlined />,
      label: '任务中心',
    },
  ];

  const userMenuItems = [
    {
      key: 'profile',
      icon: <UserOutlined />,
      label: '个人设置',
    },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: '退出登录',
    },
  ];

  const handleMenuClick = ({ key }) => {
    if (key === 'logout') {
      logout();
      navigate('/login');
    } else if (key === 'profile') {
      navigate('/settings/profile');
    }
  };

  const handleNavigation = ({ key }) => {
    if (key !== 'data' && key !== 'model' && key !== 'prediction') {
      navigate(key);
    }
  };

  const handleNotificationItemClick = (item) => {
    if (item.link) {
      navigate(item.link);
    } else {
      navigate('/tasks/center');
    }
    setNotificationVisible(false);
  };

  const handleNotificationVisibleChange = (visible) => {
    setNotificationVisible(visible);
    if (visible) {
      loadNotifications();
    }
  };

  const renderNotificationContent = () => (
    <div style={{ width: 320 }}>
      {loadingNotifications ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '16px 0' }}>
          <Spin size="small" />
        </div>
      ) : notifications.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '16px 0' }}>
          <Text type="secondary">暂无通知</Text>
        </div>
      ) : (
        <List
          size="small"
          dataSource={notifications}
          renderItem={(item) => (
            <List.Item
              onClick={() => handleNotificationItemClick(item)}
              style={{ cursor: 'pointer' }}
            >
              <List.Item.Meta
                avatar={
                  <Avatar
                    size="small"
                    icon={<FileTextOutlined />}
                    style={{ backgroundColor: getStatusColor(item) }}
                  />
                }
                title={<div style={{ fontSize: 12 }}>{item.action}</div>}
                description={
                  <div>
                    <div style={{ fontSize: 11 }}>{item.target}</div>
                    <Text type="secondary" style={{ fontSize: 10 }}>
                      {formatTime(item.createdAt)}
                    </Text>
                  </div>
                }
              />
            </List.Item>
          )}
        />
      )}
      <div style={{ textAlign: 'right', marginTop: 8 }}>
        <Button
          type="link"
          size="small"
          onClick={() => {
            navigate('/tasks/center');
            setNotificationVisible(false);
          }}
        >
          查看全部任务
        </Button>
      </div>
    </div>
  );

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider 
        collapsible 
        collapsed={collapsed} 
        onCollapse={setCollapsed}
        theme="dark"
      >
        <div style={{ 
          height: 32, 
          margin: 16, 
          background: 'rgba(255, 255, 255, 0.3)',
          borderRadius: 6,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'white',
          fontWeight: 'bold'
        }}>
          {collapsed ? 'Bio' : '测序数据分析系统'}
        </div>
        <Menu
          theme="dark"
          selectedKeys={[location.pathname]}
          mode="inline"
          items={menuItems}
          onClick={handleNavigation}
        />
      </Sider>
      <Layout>
        <Header style={{ 
          padding: '0 16px', 
          background: '#fff',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          boxShadow: '0 1px 4px rgba(0,21,41,.08)'
        }}>
          <Title level={4} style={{ margin: 0 }}>
            生物测序数据分析系统
          </Title>
          <Space>
            <Popover
              content={renderNotificationContent()}
              trigger="click"
              placement="bottomRight"
              open={notificationVisible}
              onOpenChange={handleNotificationVisibleChange}
            >
              <Badge count={unreadCount} overflowCount={99}>
                <BellOutlined style={{ fontSize: 18, cursor: 'pointer' }} />
              </Badge>
            </Popover>
            <Dropdown
              menu={{
                items: userMenuItems,
                onClick: handleMenuClick,
              }}
              placement="bottomRight"
            >
              <Space style={{ cursor: 'pointer' }}>
                <Avatar icon={<UserOutlined />} />
                <span>{user?.full_name || user?.username}</span>
              </Space>
            </Dropdown>
          </Space>
        </Header>
        <Content style={{ margin: '24px 16px', padding: 24, background: '#fff' }}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
};

export default AppLayout;