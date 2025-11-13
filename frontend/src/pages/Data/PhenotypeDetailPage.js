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
  Typography,
  Statistic,
  Row,
  Col
} from 'antd';
import {
  DownloadOutlined,
  EditOutlined,
  DeleteOutlined,
  ArrowLeftOutlined,
  FileTextOutlined,
  BarChartOutlined,
  LinkOutlined
} from '@ant-design/icons';
import { dataService } from '../../services/dataService';

const { Title, Text } = Typography;

const PhenotypeDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [phenotypeData, setPhenotypeData] = useState(null);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [sampleData, setSampleData] = useState([]);
  const [associatedSequences, setAssociatedSequences] = useState([]);
  const [statistics, setStatistics] = useState({});
  const [form] = Form.useForm();

  useEffect(() => {
    fetchPhenotypeDetail();
    fetchSampleData();
    fetchAssociatedSequences();
    fetchStatistics();
  }, [id]);

  const fetchPhenotypeDetail = async () => {
    try {
      setLoading(true);
      const response = await dataService.getPhenotypeDetail(id);
      setPhenotypeData(response.data || response);
      const data = response.data || response;
      form.setFieldsValue({
        description: data.description,
        tags: data.tags
      });
    } catch (error) {
      console.error('获取表型数据详情失败:', error);
      message.error('获取表型数据详情失败: ' + (error.response?.data?.detail || error.message));
    } finally {
      setLoading(false);
    }
  };

  const fetchSampleData = async () => {
    try {
      const response = await dataService.getPhenotypeSampleData(id);
      const data = response.data || [];
      // 将表型数据转换为样本数据格式
      const sampleMap = {};
      data.forEach(item => {
        if (!sampleMap[item.sample_id]) {
          sampleMap[item.sample_id] = {
            sample_id: item.sample_id,
            traits: []
          };
        }
        sampleMap[item.sample_id].traits.push({
          trait_name: item.trait_name,
          trait_value: item.trait_value
        });
      });
      // 转换为表格格式（显示第一个性状的值）
      const sampleList = Object.values(sampleMap).map(sample => ({
        sample_id: sample.sample_id,
        phenotype_value: sample.traits[0]?.trait_value || '',
        group: null,
        notes: ''
      }));
      setSampleData(sampleList);
    } catch (error) {
      console.error('获取样本数据失败:', error);
      message.error('获取样本数据失败');
    }
  };

  const fetchAssociatedSequences = async () => {
    try {
      const response = await dataService.getAssociatedSequences(id);
      setAssociatedSequences(response.data);
    } catch (error) {
      console.error('获取关联测序数据失败:', error);
    }
  };

  const fetchStatistics = async () => {
    try {
      const response = await dataService.getPhenotypeStatistics(id);
      setStatistics(response.data);
    } catch (error) {
      console.error('获取统计信息失败:', error);
    }
  };

  const handleEdit = async (values) => {
    try {
      await dataService.updatePhenotypeMetadata(id, values);
      message.success('元数据更新成功');
      setEditModalVisible(false);
      fetchPhenotypeDetail();
    } catch (error) {
      message.error('更新失败');
    }
  };

  const handleDelete = async () => {
    try {
      await dataService.deletePhenotype(id);
      message.success('数据删除成功');
      navigate('/data/management');
    } catch (error) {
      message.error('删除失败');
    }
  };

  const handleDownload = async () => {
    try {
      await dataService.downloadPhenotype(id);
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

  const sampleColumns = [
    {
      title: '样本ID',
      dataIndex: 'sample_id',
      key: 'sample_id',
      width: 150
    },
    {
      title: '表型值',
      dataIndex: 'phenotype_value',
      key: 'phenotype_value',
      render: (value) => typeof value === 'number' ? value.toFixed(3) : value
    },
    {
      title: '分组',
      dataIndex: 'group',
      key: 'group',
      render: (group) => group && <Tag>{group}</Tag>
    },
    {
      title: '备注',
      dataIndex: 'notes',
      key: 'notes',
      ellipsis: true
    }
  ];

  const sequenceColumns = [
    {
      title: '测序数据名称',
      dataIndex: 'filename',
      key: 'filename'
    },
    {
      title: '文件格式',
      dataIndex: 'file_format',
      key: 'file_format',
      render: (format) => <Tag color="blue">{format}</Tag>
    },
    {
      title: '匹配样本数',
      dataIndex: 'matched_samples',
      key: 'matched_samples'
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
          onClick={() => navigate(`/data/sequence/${record.id}`)}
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

  if (!phenotypeData) {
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
            表型数据详情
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
          <Descriptions.Item label="文件名">{phenotypeData.file_name || phenotypeData.filename}</Descriptions.Item>
          <Descriptions.Item label="文件大小">{formatFileSize(phenotypeData.file_size || 0)}</Descriptions.Item>
          <Descriptions.Item label="样本数量">{phenotypeData.sample_count || '未解析'}</Descriptions.Item>
          <Descriptions.Item label="上传时间">
            {new Date(phenotypeData.created_at).toLocaleString()}
          </Descriptions.Item>
          <Descriptions.Item label="数据格式">{phenotypeData.file_format || 'CSV'}</Descriptions.Item>
          <Descriptions.Item label="描述" span={2}>
            {phenotypeData.description || '未添加描述'}
          </Descriptions.Item>
          <Descriptions.Item label="标签" span={2}>
            {phenotypeData.tags?.map(tag => (
              <Tag key={tag} style={{ marginRight: '8px' }}>{tag}</Tag>
            )) || '无标签'}
          </Descriptions.Item>
        </Descriptions>

        <Divider orientation="left">
          <BarChartOutlined style={{ marginRight: '8px' }} />
          数据统计
        </Divider>

        <Row gutter={16} style={{ marginBottom: '24px' }}>
          <Col span={6}>
            <Statistic 
              title="总样本数" 
              value={phenotypeData?.sample_count || statistics.total_samples || 0} 
            />
          </Col>
          <Col span={6}>
            <Statistic 
              title="平均值" 
              value={statistics.mean_value || 0} 
              precision={3}
            />
          </Col>
          <Col span={6}>
            <Statistic 
              title="最小值" 
              value={statistics.min_value || 0} 
              precision={3}
            />
          </Col>
          <Col span={6}>
            <Statistic 
              title="最大值" 
              value={statistics.max_value || 0} 
              precision={3}
            />
          </Col>
        </Row>

        <Divider orientation="left">样本映射关系</Divider>

        <Table
          columns={sampleColumns}
          dataSource={sampleData}
          rowKey="sample_id"
          pagination={{ pageSize: 10 }}
          scroll={{ y: 300 }}
          size="small"
        />

        <Divider orientation="left">
          <LinkOutlined style={{ marginRight: '8px' }} />
          关联的测序数据
        </Divider>

        <Table
          columns={sequenceColumns}
          dataSource={associatedSequences}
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
        <p>确定要删除表型数据 "{phenotypeData.filename}" 吗？</p>
        <p style={{ color: '#ff4d4f' }}>此操作不可撤销，请谨慎操作。</p>
      </Modal>
    </div>
  );
};

export default PhenotypeDetailPage;