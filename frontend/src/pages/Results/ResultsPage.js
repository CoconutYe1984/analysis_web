import React, { useState, useEffect } from 'react';
import {
  Typography, Table, Space, Button, Input, Select, Tag, Modal, Form,
  message, Tooltip, Card, Row, Col, Statistic, Empty, Progress, Badge
} from 'antd';
import {
  SearchOutlined, EyeOutlined, DownloadOutlined, DeleteOutlined,
  BarChartOutlined, FileTextOutlined, ExperimentOutlined,
  CheckCircleOutlined, ClockCircleOutlined, ExclamationCircleOutlined
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { predictionService } from '../../services/predictionService';

const { Title, Text } = Typography;
const { Option } = Select;
const { Search } = Input;
const { confirm } = Modal;

const ResultsPage = () => {
  const navigate = useNavigate();
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [searchText, setSearchText] = useState('');
  const [statusFilter, setStatusFilter] = useState(null);
  const [stats, setStats] = useState({
    totalResults: 0,
    completedResults: 0,
    processingResults: 0,
    failedResults: 0
  });

  useEffect(() => {
    fetchResults();
  }, [currentPage, pageSize, searchText, statusFilter]);

  const fetchResults = async () => {
    setLoading(true);
    try {
      const params = {
        skip: (currentPage - 1) * pageSize,
        limit: pageSize,
      };
      
      if (searchText) params.search = searchText;
      if (statusFilter) params.status = statusFilter;

      const response = await predictionService.getPredictions(params);
      setResults(response.predictions || []);
      setTotal(response.total || 0);
      
      // 计算统计信息
      const completedCount = (response.predictions || []).filter(r => r.status === 'completed').length;
      const processingCount = (response.predictions || []).filter(r => r.status === 'processing').length;
      const failedCount = (response.predictions || []).filter(r => r.status === 'failed').length;
      
      setStats({
        totalResults: response.total || 0,
        completedResults: completedCount,
        processingResults: processingCount,
        failedResults: failedCount
      });
    } catch (error) {
      message.error('获取结果列表失败');
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetails = (record) => {
    navigate(`/results/detail/${record.id}`);
  };

  const handleDownloadResult = async (record) => {
    try {
      const blob = await predictionService.downloadPredictionResult(record.id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `prediction_result_${record.id}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      message.success('结果下载成功');
    } catch (error) {
      message.error('结果下载失败');
    }
  };

  const handleDelete = (record) => {
    confirm({
      title: '确认删除',
      content: `确定要删除预测结果 "${record.name}" 吗？此操作无法撤销。`,
      okText: '删除',
      okType: 'danger',
      cancelText: '取消',
      onOk: async () => {
        try {
          await predictionService.deletePrediction(record.id);
          message.success('预测结果删除成功');
          fetchResults();
        } catch (error) {
          message.error('预测结果删除失败');
        }
      },
    });
  };

  const handleViewVisualization = (record) => {
    navigate(`/results/visualization/${record.id}`);
  };

  const getStatusTag = (status) => {
    const statusMap = {
      processing: { color: 'processing', text: '处理中', icon: <ClockCircleOutlined /> },
      completed: { color: 'success', text: '已完成', icon: <CheckCircleOutlined /> },
      failed: { color: 'error', text: '失败', icon: <ExclamationCircleOutlined /> }
    };
    const config = statusMap[status] || statusMap.completed;
    
    return (
      <Tag color={config.color} icon={config.icon}>
        {config.text}
      </Tag>
    );
  };

  const getConfidenceTag = (confidence) => {
    if (!confidence) return <Tag>未知</Tag>;
    
    const value = parseFloat(confidence);
    if (value >= 0.8) {
      return <Tag color="green">高置信度 ({(value * 100).toFixed(1)}%)</Tag>;
    } else if (value >= 0.6) {
      return <Tag color="orange">中等置信度 ({(value * 100).toFixed(1)}%)</Tag>;
    } else {
      return <Tag color="red">低置信度 ({(value * 100).toFixed(1)}%)</Tag>;
    }
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return '-';
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${(bytes / Math.pow(1024, i)).toFixed(2)} ${sizes[i]}`;
  };

  const columns = [
    {
      title: '预测任务',
      dataIndex: 'name',
      key: 'name',
      render: (text, record) => (
        <Space>
          <BarChartOutlined style={{ color: '#1890ff' }} />
          <div>
            <div style={{ fontWeight: 500 }}>{text || `预测任务 ${record.id}`}</div>
            <Text type="secondary" style={{ fontSize: 12 }}>
              ID: {record.id}
            </Text>
          </div>
        </Space>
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
        } else if (record.status === 'processing') {
          return <Progress percent={record.progress || 50} size="small" status="active" />;
        } else if (record.status === 'failed') {
          return <Progress percent={30} size="small" status="exception" />;
        }
        return <Progress percent={0} size="small" />;
      },
    },
    {
      title: '预测样本数',
      dataIndex: 'sample_count',
      key: 'sample_count',
      width: 100,
      render: (count) => count || '-',
    },
    {
      title: '置信度',
      dataIndex: 'confidence',
      key: 'confidence',
      width: 140,
      render: (confidence) => getConfidenceTag(confidence),
    },
    {
      title: '结果大小',
      dataIndex: 'result_size',
      key: 'result_size',
      width: 100,
      render: (size) => formatFileSize(size),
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
              <Tooltip title="可视化分析">
                <Button 
                  type="link" 
                  icon={<BarChartOutlined />} 
                  onClick={() => handleViewVisualization(record)}
                />
              </Tooltip>
              <Tooltip title="下载结果">
                <Button 
                  type="link" 
                  icon={<DownloadOutlined />} 
                  onClick={() => handleDownloadResult(record)}
                />
              </Tooltip>
            </>
          )}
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
        <Title level={2}>预测结果管理</Title>
        <Row gutter={16} style={{ marginBottom: 16 }}>
          <Col span={6}>
            <Card>
              <Statistic
                title="总结果数"
                value={stats.totalResults}
                prefix={<FileTextOutlined />}
              />
            </Card>
          </Col>
          <Col span={6}>
            <Card>
              <Statistic
                title="已完成"
                value={stats.completedResults}
                valueStyle={{ color: '#52c41a' }}
                prefix={<CheckCircleOutlined />}
              />
            </Card>
          </Col>
          <Col span={6}>
            <Card>
              <Statistic
                title="处理中"
                value={stats.processingResults}
                valueStyle={{ color: '#1890ff' }}
                prefix={<ClockCircleOutlined />}
              />
            </Card>
          </Col>
          <Col span={6}>
            <Card>
              <Statistic
                title="失败"
                value={stats.failedResults}
                valueStyle={{ color: '#f5222d' }}
                prefix={<ExclamationCircleOutlined />}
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
                placeholder="搜索预测任务"
                allowClear
                enterButton={<SearchOutlined />}
                size="middle"
                onSearch={setSearchText}
                style={{ width: 300 }}
              />
              <Select
                placeholder="筛选状态"
                allowClear
                onChange={setStatusFilter}
                style={{ width: 120 }}
              >
                <Option value="completed">已完成</Option>
                <Option value="processing">处理中</Option>
                <Option value="failed">失败</Option>
              </Select>
            </Space>
          </Col>
          <Col>
            <Space>
              <Button onClick={() => navigate('/predict/config')}>
                创建预测任务
              </Button>
            </Space>
          </Col>
        </Row>
      </Card>

      {/* 结果列表 */}
      <Card>
        {results.length === 0 && !loading ? (
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={
              <span>
                暂无预测结果
                <br />
                <Button 
                  type="link" 
                  onClick={() => navigate('/predict/config')}
                  style={{ padding: 0 }}
                >
                  立即创建预测任务
                </Button>
              </span>
            }
          />
        ) : (
          <Table
            columns={columns}
            dataSource={results}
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
    </div>
  );
};

export default ResultsPage;