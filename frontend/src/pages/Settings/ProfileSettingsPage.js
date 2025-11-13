import React, { useState, useEffect } from 'react';
import { 
  Card, 
  Form, 
  Input, 
  Button, 
  Space, 
  Typography, 
  Avatar,
  Upload,
  Switch,
  Select,
  Divider,
  message,
  Row,
  Col,
  Modal
} from 'antd';
import {
  UserOutlined,
  LockOutlined,
  MailOutlined,
  PhoneOutlined,
  UploadOutlined,
  EditOutlined,
  SaveOutlined,
  EyeInvisibleOutlined,
  EyeTwoTone
} from '@ant-design/icons';
import { useAuth } from '../../contexts/AuthContext';
import * as userService from '../../services/userService';

const { Title, Text } = Typography;
const { Option } = Select;

const ProfileSettingsPage = () => {
  const { user, updateUser } = useAuth();
  const [form] = Form.useForm();
  const [passwordForm] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [avatar, setAvatar] = useState(null);
  const [settings, setSettings] = useState({
    emailNotifications: true,
    taskNotifications: true,
    systemNotifications: true,
    language: 'zh-CN',
    timezone: 'Asia/Shanghai'
  });

  useEffect(() => {
    if (user) {
      form.setFieldsValue({
        username: user.username,
        email: user.email,
        full_name: user.full_name,
        phone: user.phone,
        organization: user.organization,
        bio: user.bio
      });
      setAvatar(user.avatar);
      loadUserSettings();
    }
  }, [user, form]);

  const loadUserSettings = async () => {
    try {
      const userSettings = await userService.getUserSettings();
      setSettings(userSettings);
    } catch (error) {
      console.error('加载用户设置失败:', error);
    }
  };

  const handleProfileUpdate = async (values) => {
    try {
      setLoading(true);
      const updatedUser = await userService.updateProfile(values);
      updateUser(updatedUser);
      setEditMode(false);
      message.success('个人信息更新成功');
    } catch (error) {
      console.error('更新个人信息失败:', error);
      message.error('更新个人信息失败');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordChange = async (values) => {
    try {
      setPasswordLoading(true);
      await userService.changePassword(values);
      passwordForm.resetFields();
      message.success('密码修改成功');
    } catch (error) {
      console.error('密码修改失败:', error);
      message.error('密码修改失败');
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleSettingsUpdate = async (key, value) => {
    try {
      const newSettings = { ...settings, [key]: value };
      await userService.updateSettings(newSettings);
      setSettings(newSettings);
      message.success('设置更新成功');
    } catch (error) {
      console.error('更新设置失败:', error);
      message.error('更新设置失败');
    }
  };

  const handleAvatarUpload = async (file) => {
    try {
      const formData = new FormData();
      formData.append('avatar', file);
      const response = await userService.uploadAvatar(formData);
      setAvatar(response.avatar_url);
      message.success('头像上传成功');
      return false; // 阻止默认上传行为
    } catch (error) {
      console.error('头像上传失败:', error);
      message.error('头像上传失败');
      return false;
    }
  };

  const beforeUpload = (file) => {
    const isJpgOrPng = file.type === 'image/jpeg' || file.type === 'image/png';
    if (!isJpgOrPng) {
      message.error('只能上传 JPG/PNG 格式的图片!');
      return false;
    }
    const isLt2M = file.size / 1024 / 1024 < 2;
    if (!isLt2M) {
      message.error('图片大小不能超过 2MB!');
      return false;
    }
    return true;
  };

  const handleDeleteAccount = () => {
    Modal.confirm({
      title: '确认删除账户',
      content: '此操作将永久删除您的账户和所有相关数据，且不可恢复。请确认您要删除账户。',
      okText: '确认删除',
      cancelText: '取消',
      okType: 'danger',
      onOk: async () => {
        try {
          await userService.deleteAccount();
          message.success('账户删除成功');
          // 这里应该跳转到登录页面或首页
          window.location.href = '/login';
        } catch (error) {
          message.error('账户删除失败');
        }
      }
    });
  };

  return (
    <div style={{ padding: 24 }}>
      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        <div>
          <Title level={2}>个人设置</Title>
          <Text type="secondary">管理您的个人信息和系统设置</Text>
        </div>

        {/* 头像和基本信息 */}
        <Card title="个人信息">
          <Row gutter={24}>
            <Col span={6}>
              <div style={{ textAlign: 'center' }}>
                <Avatar 
                  size={120} 
                  icon={<UserOutlined />}
                  src={avatar}
                  style={{ marginBottom: 16 }}
                />
                <br />
                <Upload
                  showUploadList={false}
                  beforeUpload={beforeUpload}
                  customRequest={({ file }) => handleAvatarUpload(file)}
                >
                  <Button icon={<UploadOutlined />} size="small">
                    更换头像
                  </Button>
                </Upload>
              </div>
            </Col>
            <Col span={18}>
              <Form
                form={form}
                layout="vertical"
                onFinish={handleProfileUpdate}
                disabled={!editMode}
              >
                <Row gutter={16}>
                  <Col span={12}>
                    <Form.Item
                      name="username"
                      label="用户名"
                      rules={[{ required: true, message: '请输入用户名' }]}
                    >
                      <Input prefix={<UserOutlined />} />
                    </Form.Item>
                  </Col>
                  <Col span={12}>
                    <Form.Item
                      name="email"
                      label="邮箱"
                      rules={[
                        { required: true, message: '请输入邮箱' },
                        { type: 'email', message: '请输入有效的邮箱地址' }
                      ]}
                    >
                      <Input prefix={<MailOutlined />} />
                    </Form.Item>
                  </Col>
                </Row>
                <Row gutter={16}>
                  <Col span={12}>
                    <Form.Item name="full_name" label="姓名">
                      <Input />
                    </Form.Item>
                  </Col>
                  <Col span={12}>
                    <Form.Item name="phone" label="手机号">
                      <Input prefix={<PhoneOutlined />} />
                    </Form.Item>
                  </Col>
                </Row>
                <Form.Item name="organization" label="组织机构">
                  <Input />
                </Form.Item>
                <Form.Item name="bio" label="个人简介">
                  <Input.TextArea rows={3} placeholder="简单介绍一下自己..." />
                </Form.Item>
                
                <Space>
                  {editMode ? (
                    <>
                      <Button 
                        type="primary" 
                        htmlType="submit" 
                        loading={loading}
                        icon={<SaveOutlined />}
                      >
                        保存修改
                      </Button>
                      <Button onClick={() => setEditMode(false)}>
                        取消
                      </Button>
                    </>
                  ) : (
                    <Button 
                      type="primary" 
                      onClick={() => setEditMode(true)}
                      icon={<EditOutlined />}
                    >
                      编辑信息
                    </Button>
                  )}
                </Space>
              </Form>
            </Col>
          </Row>
        </Card>

        {/* 密码修改 */}
        <Card title="安全设置">
          <Form
            form={passwordForm}
            layout="vertical"
            onFinish={handlePasswordChange}
            style={{ maxWidth: 400 }}
          >
            <Form.Item
              name="currentPassword"
              label="当前密码"
              rules={[{ required: true, message: '请输入当前密码' }]}
            >
              <Input.Password 
                prefix={<LockOutlined />}
                iconRender={(visible) => (visible ? <EyeTwoTone /> : <EyeInvisibleOutlined />)}
              />
            </Form.Item>
            
            <Form.Item
              name="newPassword"
              label="新密码"
              rules={[
                { required: true, message: '请输入新密码' },
                { min: 6, message: '密码至少6位字符' }
              ]}
            >
              <Input.Password 
                prefix={<LockOutlined />}
                iconRender={(visible) => (visible ? <EyeTwoTone /> : <EyeInvisibleOutlined />)}
              />
            </Form.Item>
            
            <Form.Item
              name="confirmPassword"
              label="确认新密码"
              dependencies={['newPassword']}
              rules={[
                { required: true, message: '请确认新密码' },
                ({ getFieldValue }) => ({
                  validator(_, value) {
                    if (!value || getFieldValue('newPassword') === value) {
                      return Promise.resolve();
                    }
                    return Promise.reject(new Error('两次输入的密码不一致'));
                  },
                }),
              ]}
            >
              <Input.Password 
                prefix={<LockOutlined />}
                iconRender={(visible) => (visible ? <EyeTwoTone /> : <EyeInvisibleOutlined />)}
              />
            </Form.Item>
            
            <Button 
              type="primary" 
              htmlType="submit" 
              loading={passwordLoading}
            >
              修改密码
            </Button>
          </Form>
        </Card>

        {/* 通知设置 */}
        <Card title="通知设置">
          <Space direction="vertical" size="middle" style={{ width: '100%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <Text strong>邮件通知</Text>
                <br />
                <Text type="secondary">接收重要事件的邮件通知</Text>
              </div>
              <Switch 
                checked={settings.emailNotifications}
                onChange={(checked) => handleSettingsUpdate('emailNotifications', checked)}
              />
            </div>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <Text strong>任务通知</Text>
                <br />
                <Text type="secondary">任务完成或失败时通知</Text>
              </div>
              <Switch 
                checked={settings.taskNotifications}
                onChange={(checked) => handleSettingsUpdate('taskNotifications', checked)}
              />
            </div>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <Text strong>系统通知</Text>
                <br />
                <Text type="secondary">系统维护和更新通知</Text>
              </div>
              <Switch 
                checked={settings.systemNotifications}
                onChange={(checked) => handleSettingsUpdate('systemNotifications', checked)}
              />
            </div>
          </Space>
        </Card>

        {/* 系统设置 */}
        <Card title="系统偏好">
          <Row gutter={16}>
            <Col span={12}>
              <div style={{ marginBottom: 16 }}>
                <Text strong>语言设置</Text>
                <br />
                <Text type="secondary">选择系统显示语言</Text>
              </div>
              <Select 
                value={settings.language}
                onChange={(value) => handleSettingsUpdate('language', value)}
                style={{ width: '100%' }}
              >
                <Option value="zh-CN">简体中文</Option>
                <Option value="en-US">English</Option>
              </Select>
            </Col>
            <Col span={12}>
              <div style={{ marginBottom: 16 }}>
                <Text strong>时区设置</Text>
                <br />
                <Text type="secondary">选择您所在的时区</Text>
              </div>
              <Select 
                value={settings.timezone}
                onChange={(value) => handleSettingsUpdate('timezone', value)}
                style={{ width: '100%' }}
              >
                <Option value="Asia/Shanghai">北京时间 (UTC+8)</Option>
                <Option value="UTC">协调世界时 (UTC+0)</Option>
                <Option value="America/New_York">纽约时间 (UTC-5)</Option>
              </Select>
            </Col>
          </Row>
        </Card>

        {/* 账户管理 */}
        <Card title="账户管理">
          <Space direction="vertical" size="middle">
            <div>
              <Text strong style={{ color: '#ff4d4f' }}>危险操作</Text>
              <br />
              <Text type="secondary">以下操作不可撤销，请谨慎操作</Text>
            </div>
            
            <Divider />
            
            <div>
              <Text strong>删除账户</Text>
              <br />
              <Text type="secondary">永久删除您的账户和所有相关数据</Text>
              <br />
              <Button 
                danger 
                style={{ marginTop: 8 }}
                onClick={handleDeleteAccount}
              >
                删除账户
              </Button>
            </div>
          </Space>
        </Card>
      </Space>
    </div>
  );
};

export default ProfileSettingsPage;