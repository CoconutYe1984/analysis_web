import React, { useState, useEffect } from 'react';
import {
  Typography, Table, Space, Button, Input, Select, Tag, Modal, Form,
  message, Tooltip, Card, Row, Col, Statistic, Upload
} from 'antd';
import {
  SearchOutlined, PlusOutlined, EditOutlined, DeleteOutlined,
  EyeOutlined, DownloadOutlined, CloudUploadOutlined,
  DatabaseOutlined, FileTextOutlined
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { dataService } from '../../services/dataService';

const { Title } = Typography;
const { Option } = Select;
const { Search } = Input;
const { confirm } = Modal;

const DataManagementPage = () => {
  const navigate = useNavigate();
  const [datasets, setDatasets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [searchText, setSearchText] = useState('');
  const [typeFilter, setTypeFilter] = useState(null);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [form] = Form.useForm();
  const [stats, setStats] = useState({
    totalDatasets: 0,
    sequenceDatasets: 0,
    phenotypeDatasets: 0
  });

  useEffect(() => {
    fetchDatasets();
  }, [currentPage, pageSize, searchText, typeFilter]);

  const fetchDatasets = async () => {
    setLoading(true);
    try {
      const params = {
        skip: (currentPage - 1) * pageSize,
        limit: pageSize,
      };
      
      if (searchText) params.search = searchText;
      if (typeFilter) params.dataset_type = typeFilter;

      console.log('Fetching datasets with params:', params);
      const response = await dataService.getDatasets(params);
      console.log('Datasets response:', response);
      
      const datasets = response.datasets || [];
      const total = response.total || 0;
      
      setDatasets(datasets);
      setTotal(total);
      
      // 计算统计信息（统一使用小写进行比较）
      const sequenceCount = datasets.filter(d => (d.dataset_type || '').toLowerCase() === 'sequence').length;
      const phenotypeCount = datasets.filter(d => (d.dataset_type || '').toLowerCase() === 'phenotype').length;
      setStats({
        totalDatasets: total,
        sequenceDatasets: sequenceCount,
        phenotypeDatasets: phenotypeCount
      });
    } catch (error) {
      console.error('获取数据集失败:', error);
      console.error('Error response:', error.response);
      message.error(`获取数据集失败: ${error.message || '未知错误'}`);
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
      await dataService.updateDataset(editingRecord.id, values);
      message.success('数据集更新成功');
      setEditModalVisible(false);
      fetchDatasets();
    } catch (error) {
      message.error('数据集更新失败');
    }
  };

  const handleDelete = (record) => {
    confirm({
      title: '确认删除',
      content: `确定要删除数据集 "${record.name}" 吗？此操作无法撤销。`,
      okText: '删除',
      okType: 'danger',
      cancelText: '取消',
      onOk: async () => {
        try {
          await dataService.deleteDataset(record.id);
          message.success('数据集删除成功');
          fetchDatasets();
        } catch (error) {
          message.error('数据集删除失败');
        }
      },
    });
  };

  const handleViewDetails = (record) => {
    // 统一使用小写进行比较，兼容大小写不一致的情况
    const datasetType = (record.dataset_type || '').toLowerCase();
    const path = datasetType === 'sequence' 
      ? `/data/sequence/${record.id}` 
      : `/data/phenotype/${record.id}`;
    navigate(path);
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return '-';
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${(bytes / Math.pow(1024, i)).toFixed(2)} ${sizes[i]}`;
  };

  const columns = [
    {
      title: '名称',
      dataIndex: 'name',
      key: 'name',
      render: (text, record) => {
        const datasetType = (record.dataset_type || '').toLowerCase();
        return (
        <Space>
            {datasetType === 'sequence' ? 
            <DatabaseOutlined style={{ color: '#1890ff' }} /> : 
            <FileTextOutlined style={{ color: '#52c41a' }} />
          }
          <span style={{ fontWeight: 500 }}>{text}</span>
        </Space>
        );
      },
    },
    {
      title: '类型',
      dataIndex: 'dataset_type',
      key: 'dataset_type',
      width: 100,
      render: (type) => {
        const normalizedType = (type || '').toLowerCase();
        return (
          <Tag color={normalizedType === 'sequence' ? 'blue' : 'green'}>
            {normalizedType === 'sequence' ? '测序数据' : '表型数据'}
        </Tag>
        );
      },
    },
    {
      title: '文件名',
      dataIndex: 'file_name',
      key: 'file_name',
      ellipsis: true,
      render: (text) => (
        <Tooltip title={text}>
          <span>{text}</span>
        </Tooltip>
      ),
    },
    {
      title: '文件大小',
      dataIndex: 'file_size',
      key: 'file_size',
      width: 100,
      render: (size) => formatFileSize(size),
    },
    {
      title: '样本数',
      dataIndex: 'sample_count',
      key: 'sample_count',
      width: 80,
      render: (count) => count || '-',
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 180,
      render: (date) => new Date(date).toLocaleString(),
    },
    {
      title: '操作',
      key: 'action',
      width: 180,
      render: (_, record) => (
        <Space size="small">
          <Tooltip title="查看详情">
            <Button 
              type="link" 
              icon={<EyeOutlined />} 
              onClick={() => handleViewDetails(record)}
            />
          </Tooltip>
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
        <Title level={2}>数据管理</Title>
        <Row gutter={16} style={{ marginBottom: 16 }}>
          <Col span={8}>
            <Card>
              <Statistic
                title="总数据集"
                value={stats.totalDatasets}
                prefix={<DatabaseOutlined />}
              />
            </Card>
          </Col>
          <Col span={8}>
            <Card>
              <Statistic
                title="测序数据"
                value={stats.sequenceDatasets}
                valueStyle={{ color: '#1890ff' }}
                prefix={<DatabaseOutlined />}
              />
            </Card>
          </Col>
          <Col span={8}>
            <Card>
              <Statistic
                title="表型数据"
                value={stats.phenotypeDatasets}
                valueStyle={{ color: '#52c41a' }}
                prefix={<FileTextOutlined />}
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
                placeholder="搜索数据集名称或描述"
                allowClear
                enterButton={<SearchOutlined />}
                size="middle"
                onSearch={setSearchText}
                style={{ width: 300 }}
              />
              <Select
                placeholder="筛选类型"
                allowClear
                onChange={setTypeFilter}
                style={{ width: 120 }}
              >
                <Option value="sequence">测序数据</Option>
                <Option value="phenotype">表型数据</Option>
              </Select>
            </Space>
          </Col>
          <Col>
            <Space>
              <Button 
                type="primary" 
                icon={<PlusOutlined />}
                onClick={() => navigate('/upload/sequence')}
              >
                上传测序数据
              </Button>
              <Button 
                icon={<CloudUploadOutlined />}
                onClick={() => navigate('/upload/phenotype')}
              >
                上传表型数据
              </Button>
            </Space>
          </Col>
        </Row>
      </Card>

      {/* 数据表格 */}
      <Card>
        <Table
          columns={columns}
          dataSource={datasets}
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
      </Card>

      {/* 编辑模态框 */}
      <Modal
        title="编辑数据集"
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
            label="数据集名称"
            rules={[{ required: true, message: '请输入数据集名称' }]}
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

export default DataManagementPage;