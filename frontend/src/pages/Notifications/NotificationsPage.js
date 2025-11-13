import React, { useState, useEffect } from 'react';
import { 
  Card, 
  List, 
  Typography, 
  Space, 
  Button, 
  Badge,
  Avatar,
  Tag,
  Empty,
  Spin,
  Select,
  Input,
  Checkbox,
  Popconfirm,
  message,
  Row,
  Col,
  Statistic
} from 'antd';
import {
  BellOutlined,
  CheckOutlined,
  DeleteOutlined,
  EyeOutlined,
  SearchOutlined,
  FilterOutlined,
  ExclamationCircleOutlined,
  InfoCircleOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  MailOutlined,
  NotificationOutlined
} from '@ant-design/icons';
import * as notificationService from '../../services/notificationService';

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;
const { Search } = Input;

const NotificationsPage = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState([]);
  const [filter, setFilter] = useState('all');
  const [searchText, setSearchText] = useState('');
  const [stats, setStats] = useState({
    total: 0,
    unread: 0,
    system: 0,
    task: 0
  });

  useEffect(() => {
    fetchNotifications();
    fetchNotificationStats();
  }, [filter, searchText]);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const data = await notificationService.getNotifications({
        filter,
        search: searchText,
        page: 1,
        size: 50
      });
      setNotifications(data.notifications || []);
    } catch (error) {
      console.error('获取通知失败:', error);
      message.error('获取通知失败');
    } finally {
      setLoading(false);
    }
  };

  const fetchNotificationStats = async () => {
    try {
      const stats = await notificationService.getNotificationStats();
      setStats(stats);
    } catch (error) {
      console.error('获取通知统计失败:', error);
    }
  };

  const handleMarkAsRead = async (id) => {
    try {
      await notificationService.markAsRead(id);
      setNotifications(prev => prev.map(n => 
        n.id === id ? { ...n, is_read: true } : n
      ));
      setStats(prev => ({ ...prev, unread: prev.unread - 1 }));
      message.success('已标记为已读');
    } catch (error) {
      message.error('操作失败');
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await notificationService.markAllAsRead();
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      setStats(prev => ({ ...prev, unread: 0 }));
      message.success('所有通知已标记为已读');
    } catch (error) {
      message.error('操作失败');
    }
  };

  const handleDelete = async (id) => {
    try {
      await notificationService.deleteNotification(id);
      setNotifications(prev => prev.filter(n => n.id !== id));
      setStats(prev => ({ ...prev, total: prev.total - 1 }));
      message.success('通知已删除');
    } catch (error) {
      message.error('删除失败');
    }
  };

  const handleBatchDelete = async () => {
    try {
      await notificationService.batchDelete(selectedIds);
      setNotifications(prev => prev.filter(n => !selectedIds.includes(n.id)));
      setStats(prev => ({ ...prev, total: prev.total - selectedIds.length }));
      setSelectedIds([]);
      message.success('批量删除成功');
    } catch (error) {
      message.error('批量删除失败');
    }
  };

  const handleBatchMarkAsRead = async () => {
    try {
      await notificationService.batchMarkAsRead(selectedIds);
      setNotifications(prev => prev.map(n => 
        selectedIds.includes(n.id) ? { ...n, is_read: true } : n
      ));
      const unreadCount = selectedIds.filter(id => {
        const notification = notifications.find(n => n.id === id);
        return notification && !notification.is_read;
      }).length;
      setStats(prev => ({ ...prev, unread: prev.unread - unreadCount }));
      setSelectedIds([]);
      message.success('批量标记为已读');
    } catch (error) {
      message.error('批量操作失败');
    }
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'system':
        return <NotificationOutlined style={{ color: '#1890ff' }} />;
      case 'task_completed':
        return <CheckCircleOutlined style={{ color: '#52c41a' }} />;
      case 'task_failed':
        return <CloseCircleOutlined style={{ color: '#ff4d4f' }} />;
      case 'email':
        return <MailOutlined style={{ color: '#722ed1' }} />;
      default:
        return <InfoCircleOutlined style={{ color: '#8c8c8c' }} />;
    }
  };

  const getTypeTag = (type) => {
    const typeMap = {
      'system': { color: 'blue', text: '系统通知' },
      'task_completed': { color: 'green', text: '任务完成' },
      'task_failed': { color: 'red', text: '任务失败' },
      'email': { color: 'purple', text: '邮件通知' },
      'warning': { color: 'orange', text: '警告' },
      'info': { color: 'default', text: '信息' }
    };
    const config = typeMap[type] || typeMap.info;
    return <Tag color={config.color}>{config.text}</Tag>;
  };

  const formatTime = (timestamp) => {
    const now = new Date();
    const time = new Date(timestamp);
    const diff = now - time;
    
    if (diff < 60000) { // 1分钟内
      return '刚刚';
    } else if (diff < 3600000) { // 1小时内
      return `${Math.floor(diff / 60000)}分钟前`;
    } else if (diff < 86400000) { // 1天内
      return `${Math.floor(diff / 3600000)}小时前`;
    } else {
      return time.toLocaleDateString();
    }
  };

  const filteredNotifications = notifications.filter(notification => {
    if (filter === 'unread' && notification.is_read) return false;
    if (filter === 'system' && notification.type !== 'system') return false;
    if (filter === 'task' && !notification.type.startsWith('task_')) return false;
    return true;
  });

  return (
    <div style={{ padding: 24 }}>
      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        <div>
          <Title level={2}>通知中心</Title>
          <Text type="secondary">查看和管理系统通知</Text>
        </div>

        {/* 统计信息 */}
        <Row gutter={16}>
          <Col span={6}>
            <Card size="small">
              <Statistic 
                title="总通知" 
                value={stats.total}
                prefix={<BellOutlined />}
              />
            </Card>
          </Col>
          <Col span={6}>
            <Card size="small">
              <Statistic 
                title="未读通知" 
                value={stats.unread}
                valueStyle={{ color: '#cf1322' }}
                prefix={<ExclamationCircleOutlined />}
              />
            </Card>
          </Col>
          <Col span={6}>
            <Card size="small">
              <Statistic 
                title="系统通知" 
                value={stats.system}
                prefix={<NotificationOutlined />}
              />
            </Card>
          </Col>
          <Col span={6}>
            <Card size="small">
              <Statistic 
                title="任务通知" 
                value={stats.task}
                prefix={<CheckCircleOutlined />}
              />
            </Card>
          </Col>
        </Row>

        {/* 操作工具栏 */}
        <Card size="small">
          <Row gutter={16} align="middle">
            <Col flex="auto">
              <Space>
                <Search
                  placeholder="搜索通知内容"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  style={{ width: 200 }}
                  prefix={<SearchOutlined />}
                />
                
                <Select
                  value={filter}
                  onChange={setFilter}
                  style={{ width: 120 }}
                  prefix={<FilterOutlined />}
                >
                  <Option value="all">全部</Option>
                  <Option value="unread">未读</Option>
                  <Option value="system">系统通知</Option>
                  <Option value="task">任务通知</Option>
                </Select>
              </Space>
            </Col>
            
            <Col>
              <Space>
                {selectedIds.length > 0 && (
                  <>
                    <Button 
                      size="small"
                      onClick={handleBatchMarkAsRead}
                    >
                      标记已读 ({selectedIds.length})
                    </Button>
                    <Popconfirm
                      title="确定要删除选中的通知吗？"
                      onConfirm={handleBatchDelete}
                      okText="确定"
                      cancelText="取消"
                    >
                      <Button 
                        size="small" 
                        danger
                      >
                        批量删除 ({selectedIds.length})
                      </Button>
                    </Popconfirm>
                  </>
                )}
                
                <Button 
                  type="primary" 
                  size="small"
                  onClick={handleMarkAllAsRead}
                  disabled={stats.unread === 0}
                >
                  全部已读
                </Button>
              </Space>
            </Col>
          </Row>
        </Card>

        {/* 通知列表 */}
        <Card>
          <Spin spinning={loading}>
            {filteredNotifications.length > 0 ? (
              <List
                itemLayout="horizontal"
                dataSource={filteredNotifications}
                renderItem={(notification) => (
                  <List.Item
                    style={{
                      background: notification.is_read ? '#fff' : '#f6ffed',
                      padding: '12px 16px',
                      borderLeft: notification.is_read ? 'none' : '3px solid #52c41a'
                    }}
                    actions={[
                      !notification.is_read && (
                        <Button
                          type="link"
                          size="small"
                          icon={<EyeOutlined />}
                          onClick={() => handleMarkAsRead(notification.id)}
                        >
                          标记已读
                        </Button>
                      ),
                      <Popconfirm
                        title="确定要删除这条通知吗？"
                        onConfirm={() => handleDelete(notification.id)}
                        okText="确定"
                        cancelText="取消"
                      >
                        <Button
                          type="link"
                          size="small"
                          danger
                          icon={<DeleteOutlined />}
                        >
                          删除
                        </Button>
                      </Popconfirm>
                    ]}
                  >
                    <List.Item.Meta
                      avatar={
                        <Space direction="vertical" align="center" size="small">
                          <Checkbox
                            checked={selectedIds.includes(notification.id)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedIds(prev => [...prev, notification.id]);
                              } else {
                                setSelectedIds(prev => prev.filter(id => id !== notification.id));
                              }
                            }}
                          />
                          <Avatar 
                            icon={getNotificationIcon(notification.type)}
                            style={{ backgroundColor: '#fafafa' }}
                          />
                        </Space>
                      }
                      title={
                        <Space>
                          <Text strong={!notification.is_read}>
                            {notification.title}
                          </Text>
                          {getTypeTag(notification.type)}
                          {!notification.is_read && (
                            <Badge status="error" text="未读" />
                          )}
                        </Space>
                      }
                      description={
                        <Space direction="vertical" size="small" style={{ width: '100%' }}>
                          <Paragraph 
                            ellipsis={{ rows: 2, expandable: true }}
                            style={{ margin: 0, color: notification.is_read ? '#8c8c8c' : '#000' }}
                          >
                            {notification.content}
                          </Paragraph>
                          <Space size="large">
                            <Text type="secondary" style={{ fontSize: 12 }}>
                              {formatTime(notification.created_at)}
                            </Text>
                            {notification.action_url && (
                              <Button 
                                type="link" 
                                size="small"
                                onClick={() => window.open(notification.action_url, '_blank')}
                              >
                                查看详情
                              </Button>
                            )}
                          </Space>
                        </Space>
                      }
                    />
                  </List.Item>
                )}
              />
            ) : (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description="暂无通知"
              />
            )}
          </Spin>
        </Card>
      </Space>
    </div>
  );
};

export default NotificationsPage;