import React, { useState, useEffect } from 'react';
import {
  Typography, Table, Space, Button, Input, Select, Tag, Modal, Form,
  message, Tooltip, Card, Row, Col, Statistic, Empty, Upload, Progress
} from 'antd';
import {
  SearchOutlined, PlusOutlined, EditOutlined, DeleteOutlined,
  EyeOutlined, DownloadOutlined, ExperimentOutlined,
  BarChartOutlined, DatabaseOutlined, RobotOutlined,
  PlayCircleOutlined, ClockCircleOutlined
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { modelService } from '../../services/modelService';

const { Title, Text } = Typography;
const { Option } = Select;
const { Search } = Input;
const { confirm } = Modal;

const ModelManagementPage = () => {
  const navigate = useNavigate();
  const [models, setModels] = useState([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [searchText, setSearchText] = useState('');
  const [algorithmFilter, setAlgorithmFilter] = useState(null);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [form] = Form.useForm();
  const [stats, setStats] = useState({
    totalModels: 0,
    trainingModels: 0,
    completedModels: 0,
    failedModels: 0
  });

  useEffect(() => {
    fetchModels();
  }, [currentPage, pageSize, searchText, algorithmFilter]);

  const fetchModels = async () => {
    setLoading(true);
    try {
      const params = {
        skip: (currentPage - 1) * pageSize,
        limit: pageSize,
      };
      
      if (searchText) params.search = searchText;
      if (algorithmFilter) params.algorithm = algorithmFilter;

      const response = await modelService.getModels(params);
      setModels(response.models);
      setTotal(response.total);
      
      // 计算统计信息
      const trainingCount = response.models.filter(m => m.status === 'training').length;
      const completedCount = response.models.filter(m => m.status === 'completed').length;
      const failedCount = response.models.filter(m => m.status === 'failed').length;
      
      setStats({
        totalModels: response.total,
        trainingModels: trainingCount,
        completedModels: completedCount,
        failedModels: failedCount
      });
    } catch (error) {
      message.error('获取模型列表失败');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (record) => {
    setEditingRecord(record);
    form.setFieldsValue({
      name: record.name,
      description: record.description
    });
    setEditModalVisible(true);
  };

  const handleEditSubmit = async (values) => {
    try {
      await modelService.updateModel(editingRecord.id, values);
      message.success('模型信息更新成功');
      setEditModalVisible(false);
      fetchModels();
    } catch (error) {
      message.error('模型信息更新失败');
    }
  };

  const handleDelete = (record) => {
    confirm({
      title: '确认删除',
      content: `确定要删除模型 "${record.name}" 吗？此操作将删除模型文件，无法撤销。`,
      okText: '删除',
      okType: 'danger',
      cancelText: '取消',
      onOk: async () => {
        try {
          await modelService.deleteModel(record.id);
          message.success('模型删除成功');
          fetchModels();
        } catch (error) {
          message.error('模型删除失败');
        }
      },
    });
  };

  const handleViewDetails = (record) => {
    navigate(`/models/detail/${record.id}`);
  };

  const handleDownloadModel = async (record) => {
    try {
      const blob = await modelService.downloadModel(record.id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${record.name}_model.pkl`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      message.success('模型下载成功');
    } catch (error) {
      message.error('模型下载失败');
    }
  };

  const handleCreatePrediction = (record) => {
    navigate(`/predict/config?modelId=${record.id}`);
  };

  const getAlgorithmText = (algorithm) => {
    const algorithmMap = {
      random_forest: '随机森林',
      logistic_regression: '逻辑回归',
      svm: '支持向量机',
      neural_network: '神经网络',
      xgboost: 'XGBoost'
    };
    return algorithmMap[algorithm] || algorithm;
  };

  const getStatusTag = (status) => {
    const statusMap = {
      training: { color: 'processing', text: '训练中', icon: <ClockCircleOutlined /> },
      completed: { color: 'success', text: '已完成', icon: <PlayCircleOutlined /> },
      failed: { color: 'error', text: '训练失败', icon: <ExperimentOutlined /> }
    };
    const config = statusMap[status] || statusMap.completed;
    
    return (
      <Tag color={config.color} icon={config.icon}>
        {config.text}
      </Tag>
    );
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return '-';
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${(bytes / Math.pow(1024, i)).toFixed(2)} ${sizes[i]}`;
  };

  const formatAccuracy = (accuracy) => {
    if (!accuracy) return '-';
    return `${(accuracy * 100).toFixed(2)}%`;
  };

  const columns = [
    {
      title: '模型名称',
      dataIndex: 'name',
      key: 'name',
      render: (text, record) => (
        <Space>
          <RobotOutlined style={{ color: '#1890ff' }} />
          <div>
            <div style={{ fontWeight: 500 }}>{text}</div>
            <Text type="secondary" style={{ fontSize: 12 }}>
              ID: {record.id}
            </Text>
          </div>
        </Space>
      ),
    },
    {
      title: '算法',
      dataIndex: 'algorithm',
      key: 'algorithm',
      width: 120,
      render: (algorithm) => (
        <Tag color="blue">
          {getAlgorithmText(algorithm)}
        </Tag>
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
      title: '准确率',
      dataIndex: 'accuracy',
      key: 'accuracy',
      width: 100,
      render: (accuracy) => (
        <Text strong style={{ color: accuracy > 0.8 ? '#52c41a' : accuracy > 0.6 ? '#faad14' : '#ff4d4f' }}>
          {formatAccuracy(accuracy)}
        </Text>
      ),
    },
    {
      title: '模型大小',
      dataIndex: 'model_size',
      key: 'model_size',
      width: 100,
      render: (size) => formatFileSize(size),
    },
    {
      title: '训练样本',
      dataIndex: 'sample_count',
      key: 'sample_count',
      width: 100,
      render: (count) => count || '-',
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
      width: 200,
      render: (_, record) => (
        <Space size="small">
          <Tooltip title="查看详情">
            <Button 
              type="link" 
              icon={<EyeOutlined />} 
              onClick={() => handleViewDetails(record)}
            />
          </Tooltip>
          {record.status === 'completed' && (
            <>
              <Tooltip title="创建预测">
                <Button 
                  type="link" 
                  icon={<BarChartOutlined />} 
                  onClick={() => handleCreatePrediction(record)}
                />
              </Tooltip>
              <Tooltip title="下载模型">
                <Button 
                  type="link" 
                  icon={<DownloadOutlined />} 
                  onClick={() => handleDownloadModel(record)}
                />
              </Tooltip>
            </>
          )}
          <Tooltip title="编辑">
            <Button 
              type="link" 
              icon={<EditOutlined />} 
              onClick={() => handleEdit(record)}
            />
          </Tooltip>
          <Tooltip title="删除">
            <Button 
              type="link" 
              danger 
              icon={<DeleteOutlined />} 
              onClick={() => handleDelete(record)}
            />
          </Tooltip>
        </Space>
      ),
    },
  ];

  return (
    <div>
      {/* 页面标题和统计信息 */}
      <div style={{ marginBottom: 24 }}>
        <Title level={2}>模型管理</Title>
        <Row gutter={16} style={{ marginBottom: 16 }}>
          <Col span={6}>
            <Card>
              <Statistic
                title="总模型数"
                value={stats.totalModels}
                prefix={<RobotOutlined />}
              />
            </Card>
          </Col>
          <Col span={6}>
            <Card>
              <Statistic
                title="训练中"
                value={stats.trainingModels}
                valueStyle={{ color: '#1890ff' }}
                prefix={<ClockCircleOutlined />}
              />
            </Card>
          </Col>
          <Col span={6}>
            <Card>
              <Statistic
                title="已完成"
                value={stats.completedModels}
                valueStyle={{ color: '#52c41a' }}
                prefix={<PlayCircleOutlined />}
              />
            </Card>
          </Col>
          <Col span={6}>
            <Card>
              <Statistic
                title="训练失败"
                value={stats.failedModels}
                valueStyle={{ color: '#f5222d' }}
                prefix={<ExperimentOutlined />}
              />
            </Card>
          </Col>
        </Row>
      </div>

      {/* 操作工具栏 */}
      <Card style={{ marginBottom: 16 }}>
        <Row justify="space-between" align="middle">
          <Col>
            <Space>
              <Search
                placeholder="搜索模型名称"
                allowClear
                enterButton={<SearchOutlined />}
                size="middle"
                onSearch={setSearchText}
                style={{ width: 300 }}
              />
              <Select
                placeholder="筛选算法"
                allowClear
                onChange={setAlgorithmFilter}
                style={{ width: 150 }}
              >
                <Option value="random_forest">随机森林</Option>
                <Option value="logistic_regression">逻辑回归</Option>
                <Option value="svm">支持向量机</Option>
                <Option value="neural_network">神经网络</Option>
                <Option value="xgboost">XGBoost</Option>
              </Select>
            </Space>
          </Col>
          <Col>
            <Button 
              type="primary" 
              icon={<PlusOutlined />}
              onClick={() => navigate('/train/config')}
            >
              创建训练任务
            </Button>
          </Col>
        </Row>
      </Card>

      {/* 模型列表 */}
      <Card>
        {models.length === 0 && !loading ? (
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={
              <span>
                暂无模型数据
                <br />
                <Button 
                  type="link" 
                  onClick={() => navigate('/train/config')}
                  style={{ padding: 0 }}
                >
                  立即创建训练任务
                </Button>
              </span>
            }
          />
        ) : (
          <Table
            columns={columns}
            dataSource={models}
            loading={loading}
            rowKey="id"
            pagination={{
              current: currentPage,
              pageSize: pageSize,
              total: total,
              showSizeChanger: true,
              showQuickJumper: true,
              showTotal: (total, range) =>
                `显示 ${range[0]}-${range[1]} 条，共 ${total} 条`,
              onChange: (page, size) => {
                setCurrentPage(page);
                setPageSize(size);
              },
            }}
          />
        )}
      </Card>

      {/* 编辑模态框 */}
      <Modal
        title="编辑模型信息"
        open={editModalVisible}
        onCancel={() => setEditModalVisible(false)}
        footer={null}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleEditSubmit}
        >
          <Form.Item
            name="name"
            label="模型名称"
            rules={[{ required: true, message: '请输入模型名称' }]}
          >
            <Input />
          </Form.Item>
          <Form.Item
            name="description"
            label="描述"
          >
            <Input.TextArea rows={3} />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">
                保存
              </Button>
              <Button onClick={() => setEditModalVisible(false)}>
                取消
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default ModelManagementPage;