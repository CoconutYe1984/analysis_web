import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Card,
  Descriptions,
  Button,
  Space,
  Modal,
  Form,
  Input,
  message,
  Spin,
  Tag,
  Divider,
  Table,
  Typography
} from 'antd';
import {
  DownloadOutlined,
  EditOutlined,
  DeleteOutlined,
  ArrowLeftOutlined,
  FileTextOutlined,
  HistoryOutlined
} from '@ant-design/icons';
import { dataService } from '../../services/dataService';

const { Title, Text } = Typography;

const SequenceDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [sequenceData, setSequenceData] = useState(null);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [usageHistory, setUsageHistory] = useState([]);
  const [associatedPhenotypes, setAssociatedPhenotypes] = useState([]);
  const [form] = Form.useForm();

  useEffect(() => {
    fetchSequenceDetail();
    fetchUsageHistory();
    fetchAssociatedPhenotypes();
  }, [id]);

  const fetchSequenceDetail = async () => {
    try {
      setLoading(true);
      const response = await dataService.getSequenceDetail(id);
      const data = response.data || response;
      setSequenceData(data);
      form.setFieldsValue({
        description: data.description || data.sample_description,
        tags: data.tags
      });
    } catch (error) {
      console.error('获取测序数据详情失败:', error);
      message.error('获取测序数据详情失败: ' + (error.response?.data?.detail || error.message));
    } finally {
      setLoading(false);
    }
  };

  const fetchUsageHistory = async () => {
    try {
      const response = await dataService.getSequenceUsageHistory(id);
      setUsageHistory(response.data);
    } catch (error) {
      console.error('获取使用历史失败:', error);
    }
  };

  const fetchAssociatedPhenotypes = async () => {
    try {
      const response = await dataService.getAssociatedPhenotypes(id);
      setAssociatedPhenotypes(response.data);
    } catch (error) {
      console.error('获取关联表型数据失败:', error);
    }
  };

  const handleEdit = async (values) => {
    try {
      await dataService.updateSequenceMetadata(id, values);
      message.success('元数据更新成功');
      setEditModalVisible(false);
      fetchSequenceDetail();
    } catch (error) {
      message.error('更新失败');
    }
  };

  const handleDelete = async () => {
    try {
      await dataService.deleteSequence(id);
      message.success('数据删除成功');
      navigate('/data/management');
    } catch (error) {
      message.error('删除失败');
    }
  };

  const handleDownload = async () => {
    try {
      await dataService.downloadSequence(id);
      message.success('下载开始');
    } catch (error) {
      message.error('下载失败');
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const usageHistoryColumns = [
    {
      title: '使用时间',
      dataIndex: 'used_at',
      key: 'used_at',
      render: (text) => new Date(text).toLocaleString()
    },
    {
      title: '使用类型',
      dataIndex: 'usage_type',
      key: 'usage_type',
      render: (type) => (
        <Tag color={type === 'training' ? 'blue' : 'green'}>
          {type === 'training' ? '模型训练' : '预测分析'}
        </Tag>
      )
    },
    {
      title: '任务名称',
      dataIndex: 'task_name',
      key: 'task_name'
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status) => (
        <Tag color={status === 'completed' ? 'success' : status === 'failed' ? 'error' : 'processing'}>
          {status === 'completed' ? '完成' : status === 'failed' ? '失败' : '进行中'}
        </Tag>
      )
    }
  ];

  const phenotypeColumns = [
    {
      title: '表型数据名称',
      dataIndex: 'filename',
      key: 'filename'
    },
    {
      title: '样本数量',
      dataIndex: 'sample_count',
      key: 'sample_count'
    },
    {
      title: '上传时间',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (text) => new Date(text).toLocaleDateString()
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Button 
          type="link" 
          size="small"
          onClick={() => navigate(`/data/phenotype/${record.id}`)}
        >
          查看详情
        </Button>
      )
    }
  ];

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '400px' }}>
        <Spin size="large" />
      </div>
    );
  }

  if (!sequenceData) {
    return <div>数据不存在</div>;
  }

  return (
    <div style={{ padding: '24px' }}>
      <div style={{ marginBottom: '24px' }}>
        <Button 
          type="text" 
          icon={<ArrowLeftOutlined />} 
          onClick={() => navigate('/data/management')}
        >
          返回数据管理
        </Button>
      </div>

      <Card>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
          <Title level={3}>
            <FileTextOutlined style={{ marginRight: '8px' }} />
            测序数据详情
          </Title>
          <Space>
            <Button icon={<DownloadOutlined />} onClick={handleDownload}>
              下载
            </Button>
            <Button icon={<EditOutlined />} onClick={() => setEditModalVisible(true)}>
              编辑元数据
            </Button>
            <Button 
              danger 
              icon={<DeleteOutlined />} 
              onClick={() => setDeleteModalVisible(true)}
            >
              删除
            </Button>
          </Space>
        </div>

        <Descriptions bordered column={2}>
          <Descriptions.Item label="文件名">{sequenceData.file_name || sequenceData.filename}</Descriptions.Item>
          <Descriptions.Item label="文件大小">{formatFileSize(sequenceData.file_size || 0)}</Descriptions.Item>
          <Descriptions.Item label="样本数量">{sequenceData.sample_count || '未解析'}</Descriptions.Item>
          <Descriptions.Item label="文件格式">{sequenceData.file_format || '未知'}</Descriptions.Item>
          <Descriptions.Item label="上传时间">
            {new Date(sequenceData.created_at).toLocaleString()}
          </Descriptions.Item>
          <Descriptions.Item label="存储路径">{sequenceData.file_path || '未设置'}</Descriptions.Item>
          <Descriptions.Item label="描述" span={2}>
            {sequenceData.description || sequenceData.sample_description || '未添加描述'}
          </Descriptions.Item>
          <Descriptions.Item label="标签" span={2}>
            {sequenceData.tags?.map(tag => (
              <Tag key={tag} style={{ marginRight: '8px' }}>{tag}</Tag>
            )) || '无标签'}
          </Descriptions.Item>
        </Descriptions>

        <Divider orientation="left">
          <HistoryOutlined style={{ marginRight: '8px' }} />
          使用历史
        </Divider>

        <Table
          columns={usageHistoryColumns}
          dataSource={usageHistory}
          rowKey="id"
          pagination={{ pageSize: 5 }}
          size="small"
        />

        <Divider orientation="left">关联的表型数据</Divider>

        <Table
          columns={phenotypeColumns}
          dataSource={associatedPhenotypes}
          rowKey="id"
          pagination={false}
          size="small"
        />
      </Card>

      {/* 编辑元数据模态框 */}
      <Modal
        title="编辑元数据"
        open={editModalVisible}
        onCancel={() => setEditModalVisible(false)}
        onOk={() => form.submit()}
        okText="保存"
        cancelText="取消"
      >
        <Form form={form} onFinish={handleEdit} layout="vertical">
          <Form.Item 
            name="description" 
            label="数据描述"
          >
            <Input.TextArea rows={4} placeholder="请输入数据描述" />
          </Form.Item>
          <Form.Item 
            name="tags" 
            label="标签"
          >
            <Input placeholder="请输入标签，用逗号分隔" />
          </Form.Item>
        </Form>
      </Modal>

      {/* 删除确认模态框 */}
      <Modal
        title="确认删除"
        open={deleteModalVisible}
        onCancel={() => setDeleteModalVisible(false)}
        onOk={handleDelete}
        okText="确认删除"
        cancelText="取消"
        okButtonProps={{ danger: true }}
      >
        <p>确定要删除测序数据 "{sequenceData.filename}" 吗？</p>
        <p style={{ color: '#ff4d4f' }}>此操作不可撤销，请谨慎操作。</p>
      </Modal>
    </div>
  );
};

export default SequenceDetailPage;