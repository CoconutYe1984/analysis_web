import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  Card, 
  Typography, 
  Space, 
  Table, 
  Button, 
  Descriptions,
  Tabs,
  Alert,
  Spin,
  message,
  Row,
  Col,
  Statistic,
  Tag,
  Divider,
  Modal
} from 'antd';
import {
  DownloadOutlined,
  LineChartOutlined,
  TableOutlined,
  FileTextOutlined,
  ShareAltOutlined,
  ReloadOutlined
} from '@ant-design/icons';
import * as predictionService from '../../services/predictionService';

const { Title, Text, Paragraph } = Typography;
const { TabPane } = Tabs;

const PredictionResultPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [prediction, setPrediction] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [downloadLoading, setDownloadLoading] = useState(false);

  useEffect(() => {
    fetchPredictionResult();
  }, [id]);

  const fetchPredictionResult = async () => {
    try {
      setLoading(true);
      const data = await predictionService.getPredictionResult(id);
      setPrediction(data);
    } catch (error) {
      console.error('获取预测结果失败:', error);
      setError(error.message || '获取预测结果失败');
      message.error('获取预测结果失败');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (format) => {
    try {
      setDownloadLoading(true);
      const blob = await predictionService.downloadPredictionResult(id, format);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `prediction_result_${id}.${format}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      message.success('下载成功');
    } catch (error) {
      console.error('下载失败:', error);
      message.error('下载失败');
    } finally {
      setDownloadLoading(false);
    }
  };

  const handleNewPrediction = () => {
    navigate('/predict/config', {
      state: {
        modelId: prediction?.model_id,
        modelName: prediction?.model_name
      }
    });
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed': return 'success';
      case 'failed': return 'error';
      case 'running': return 'processing';
      default: return 'default';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'completed': return '已完成';
      case 'failed': return '失败';
      case 'running': return '执行中';
      default: return '未知';
    }
  };

  const resultColumns = [
    {
      title: '样本ID',
      dataIndex: 'sample_id',
      key: 'sample_id',
      width: 120,
    },
    {
      title: '预测值',
      dataIndex: 'predicted_value',
      key: 'predicted_value',
      width: 120,
      render: (value) => (
        <Text strong style={{ color: '#1890ff' }}>
          {typeof value === 'number' ? value.toFixed(4) : value}
        </Text>
      ),
    },
    {
      title: '置信度',
      dataIndex: 'confidence',
      key: 'confidence',
      width: 100,
      render: (value) => (
        <span>
          {(value * 100).toFixed(2)}%
        </span>
      ),
    },
    {
      title: '置信区间',
      dataIndex: 'confidence_interval',
      key: 'confidence_interval',
      width: 150,
      render: (interval) => (
        interval ? (
          <Text code>
            [{interval.lower.toFixed(4)}, {interval.upper.toFixed(4)}]
          </Text>
        ) : '-'
      ),
    },
    {
      title: '备注',
      dataIndex: 'note',
      key: 'note',
      ellipsis: true,
    }
  ];

  if (loading) {
    return (
      <div style={{ padding: 24, textAlign: 'center' }}>
        <Spin size="large" />
        <Paragraph style={{ marginTop: 16 }}>正在加载预测结果...</Paragraph>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: 24 }}>
        <Alert
          message="加载失败"
          description={error}
          type="error"
          showIcon
          action={
            <Button size="small" onClick={fetchPredictionResult}>
              重试
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div style={{ padding: 24 }}>
      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        <div>
          <Title level={2}>预测结果详情</Title>
          <Text type="secondary">查看和分析预测结果</Text>
        </div>

        {/* 结果概览 */}
        <Card title="结果概览">
          <Row gutter={[16, 16]}>
            <Col span={6}>
              <Statistic 
                title="样本总数" 
                value={prediction?.total_samples || 0} 
              />
            </Col>
            <Col span={6}>
              <Statistic 
                title="预测成功" 
                value={prediction?.successful_predictions || 0}
                valueStyle={{ color: '#3f8600' }}
              />
            </Col>
            <Col span={6}>
              <Statistic 
                title="平均置信度" 
                value={(prediction?.average_confidence * 100) || 0}
                suffix="%"
                precision={2}
              />
            </Col>
            <Col span={6}>
              <Statistic 
                title="执行时间" 
                value={prediction?.execution_time || 0}
                suffix="秒"
                precision={2}
              />
            </Col>
          </Row>
        </Card>

        {/* 基本信息 */}
        <Card title="预测信息">
          <Descriptions column={3} size="small">
            <Descriptions.Item label="预测ID">
              {prediction?.id}
            </Descriptions.Item>
            <Descriptions.Item label="状态">
              <Tag color={getStatusColor(prediction?.status)}>
                {getStatusText(prediction?.status)}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="使用模型">
              {prediction?.model_name}
            </Descriptions.Item>
            <Descriptions.Item label="输入数据">
              {prediction?.input_file_name}
            </Descriptions.Item>
            <Descriptions.Item label="创建时间">
              {new Date(prediction?.created_at).toLocaleString()}
            </Descriptions.Item>
            <Descriptions.Item label="完成时间">
              {prediction?.completed_at ? 
                new Date(prediction.completed_at).toLocaleString() : 
                '-'
              }
            </Descriptions.Item>
          </Descriptions>
        </Card>

        {/* 结果详情 */}
        <Card 
          title="预测结果"
          extra={
            <Space>
              <Button 
                icon={<DownloadOutlined />}
                onClick={() => handleDownload('csv')}
                loading={downloadLoading}
              >
                下载CSV
              </Button>
              <Button 
                icon={<DownloadOutlined />}
                onClick={() => handleDownload('pdf')}
                loading={downloadLoading}
              >
                下载报告
              </Button>
            </Space>
          }
        >
          <Tabs defaultActiveKey="table">
            <TabPane 
              tab={<span><TableOutlined />数据表格</span>} 
              key="table"
            >
              <Table
                columns={resultColumns}
                dataSource={prediction?.results || []}
                rowKey="sample_id"
                pagination={{
                  pageSize: 10,
                  showSizeChanger: true,
                  showQuickJumper: true,
                  showTotal: (total, range) => 
                    `第 ${range[0]}-${range[1]} 条，共 ${total} 条`
                }}
                scroll={{ x: 800 }}
              />
            </TabPane>
            
            <TabPane 
              tab={<span><LineChartOutlined />可视化图表</span>} 
              key="chart"
            >
              <div style={{ textAlign: 'center', padding: 40 }}>
                <LineChartOutlined style={{ fontSize: 48, color: '#d9d9d9' }} />
                <Paragraph style={{ marginTop: 16 }}>
                  图表可视化功能开发中...
                </Paragraph>
              </div>
            </TabPane>

            <TabPane 
              tab={<span><FileTextOutlined />分析报告</span>} 
              key="report"
            >
              <Card size="small">
                <Space direction="vertical" style={{ width: '100%' }}>
                  <Title level={4}>模型性能</Title>
                  <Row gutter={16}>
                    <Col span={8}>
                      <Statistic 
                        title="准确率" 
                        value={prediction?.model_accuracy * 100 || 0}
                        suffix="%"
                        precision={2}
                      />
                    </Col>
                    <Col span={8}>
                      <Statistic 
                        title="R²分数" 
                        value={prediction?.r2_score || 0}
                        precision={4}
                      />
                    </Col>
                    <Col span={8}>
                      <Statistic 
                        title="均方误差" 
                        value={prediction?.mse || 0}
                        precision={4}
                      />
                    </Col>
                  </Row>
                  
                  <Divider />
                  
                  <Title level={4}>预测摘要</Title>
                  <Paragraph>
                    本次预测使用了 {prediction?.model_name} 模型，
                    对 {prediction?.total_samples} 个样本进行了预测分析。
                    预测成功率为 {((prediction?.successful_predictions / prediction?.total_samples) * 100).toFixed(2)}%，
                    平均置信度为 {(prediction?.average_confidence * 100).toFixed(2)}%。
                  </Paragraph>
                  
                  {prediction?.notes && (
                    <>
                      <Title level={4}>备注</Title>
                      <Paragraph>{prediction.notes}</Paragraph>
                    </>
                  )}
                </Space>
              </Card>
            </TabPane>
          </Tabs>
        </Card>

        {/* 操作按钮 */}
        <Card>
          <Space>
            <Button 
              type="primary"
              icon={<ReloadOutlined />}
              onClick={handleNewPrediction}
            >
              基于此模型新建预测
            </Button>
            
            <Button 
              icon={<ShareAltOutlined />}
              onClick={() => {
                navigator.clipboard.writeText(window.location.href);
                message.success('链接已复制到剪贴板');
              }}
            >
              分享结果
            </Button>

            <Button onClick={() => navigate('/results/management')}>
              返回结果管理
            </Button>

            <Button onClick={() => navigate('/tasks/center')}>
              查看任务中心
            </Button>
          </Space>
        </Card>
      </Space>
    </div>
  );
};

export default PredictionResultPage;