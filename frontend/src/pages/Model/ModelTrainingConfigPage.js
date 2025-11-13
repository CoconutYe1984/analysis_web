import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Card,
  Form,
  Select,
  Button,
  Steps,
  Row,
  Col,
  Typography,
  Space,
  Table,
  Checkbox,
  InputNumber,
  Alert,
  message,
  Divider,
  Tooltip,
  Input,
  Descriptions
} from 'antd';
import {
  DatabaseOutlined,
  ExperimentOutlined,
  SettingOutlined,
  PlayCircleOutlined,
  InfoCircleOutlined
} from '@ant-design/icons';
import { dataService } from '../../services/dataService';
import { createTrainingTask } from '../../services/modelService';

const { Title, Text } = Typography;
const { Option } = Select;

const ModelTrainingConfigPage = () => {
  const navigate = useNavigate();
  const [form] = Form.useForm();
  const [currentStep, setCurrentStep] = useState(0);
  const [sequenceDatasets, setSequenceDatasets] = useState([]);
  const [phenotypeDatasets, setPhenotypeDatasets] = useState([]);
  const [selectedSequences, setSelectedSequences] = useState([]);
  const [selectedPhenotype, setSelectedPhenotype] = useState(null);
  const [algorithms, setAlgorithms] = useState([]);
  const [loading, setLoading] = useState(false);
  const [configData, setConfigData] = useState({});

  useEffect(() => {
    fetchDatasets();
    fetchAlgorithms();
  }, []);

  const fetchDatasets = async () => {
    try {
      const [sequenceRes, phenotypeRes] = await Promise.all([
        dataService.getSequenceDatasets(),
        dataService.getPhenotypeDatasets()
      ]);
      console.log('Sequence datasets response:', sequenceRes);
      console.log('Phenotype datasets response:', phenotypeRes);
      setSequenceDatasets(sequenceRes.datasets || []);
      setPhenotypeDatasets(phenotypeRes.datasets || []);
    } catch (error) {
      console.error('获取数据集失败:', error);
      console.error('Error response:', error.response);
      message.error(`获取数据集失败: ${error.message}`);
    }
  };

  const fetchAlgorithms = async () => {
    try {
      // TODO: 实现获取算法列表API
      // const response = await getAvailableAlgorithms();
      // setAlgorithms(response.data);
      setAlgorithms([
        { id: 'rf', name: '随机森林', description: '基于决策树的集成学习算法' },
        { id: 'svm', name: '支持向量机', description: '基于最大间隔的分类算法' },
        { id: 'lr', name: '逻辑回归', description: '线性分类算法' },
        { id: 'nn', name: '神经网络', description: '深度学习算法' },
        { id: 'gb', name: '梯度提升', description: '基于梯度的集成算法' }
      ]);
    } catch (error) {
      message.error('获取算法列表失败');
    }
  };

  const handleNext = () => {
    setCurrentStep(currentStep + 1);
  };

  const handlePrev = () => {
    setCurrentStep(currentStep - 1);
  };

  const handleSequenceSelection = (selectedRowKeys, selectedRows) => {
    setSelectedSequences(selectedRows);
  };

  const handleStartTraining = async () => {
    try {
      setLoading(true);
      const values = await form.validateFields();
      
      const trainingConfig = {
        sequence_dataset_ids: selectedSequences.map(s => s.id),
        phenotype_dataset_id: selectedPhenotype.id,
        algorithm: values.algorithm,
        parameters: {
          cross_validation_folds: values.cv_folds,
          test_size: values.test_size,
          random_state: values.random_state,
          custom_parameters: values.custom_parameters || {}
        },
        name: values.model_name,
        description: values.description
      };

      const response = await createTrainingTask(trainingConfig);
      message.success('训练任务已启动');
      navigate(`/train/execute?task_id=${response.id}`);
    } catch (error) {
      message.error('启动训练失败');
    } finally {
      setLoading(false);
    }
  };

  const sequenceColumns = [
    {
      title: '文件名',
      dataIndex: 'file_name',
      key: 'file_name',
      render: (text, record) => text || record.filename || '-'
    },
    {
      title: '文件格式',
      dataIndex: 'file_format',
      key: 'file_format',
      render: (format) => format || '-'
    },
    {
      title: '文件大小',
      dataIndex: 'file_size',
      key: 'file_size',
      render: (size) => size ? `${(size / 1024 / 1024).toFixed(2)} MB` : '-'
    },
    {
      title: '样本数',
      dataIndex: 'sample_count',
      key: 'sample_count',
      render: (count) => count || '-'
    },
    {
      title: '上传时间',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (text) => text ? new Date(text).toLocaleDateString() : '-'
    }
  ];

  const phenotypeColumns = [
    {
      title: '文件名',
      dataIndex: 'file_name',
      key: 'file_name',
      render: (text, record) => text || record.filename || '-'
    },
    {
      title: '样本数',
      dataIndex: 'sample_count',
      key: 'sample_count',
      render: (count) => count || '-'
    },
    {
      title: '上传时间',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (text) => text ? new Date(text).toLocaleDateString() : '-'
    }
  ];

  const steps = [
    {
      title: '选择测序数据',
      icon: <DatabaseOutlined />,
      description: '选择用于训练的测序数据集'
    },
    {
      title: '选择表型数据',
      icon: <ExperimentOutlined />,
      description: '选择对应的表型数据'
    },
    {
      title: '配置算法',
      icon: <SettingOutlined />,
      description: '选择算法并设置参数'
    },
    {
      title: '确认启动',
      icon: <PlayCircleOutlined />,
      description: '确认配置并启动训练'
    }
  ];

  const renderStepContent = () => {
    switch (currentStep) {
      case 0:
        return (
          <Card title="选择测序数据集" style={{ marginTop: '24px' }}>
            <Alert
              message="请选择一个或多个测序数据集用于模型训练"
              type="info"
              showIcon
              style={{ marginBottom: '16px' }}
            />
            <Table
              columns={sequenceColumns}
              dataSource={sequenceDatasets}
              rowKey="id"
              rowSelection={{
                type: 'checkbox',
                selectedRowKeys: selectedSequences.map(s => s.id),
                onChange: handleSequenceSelection,
                onSelect: (record, selected, selectedRows) => {
                  setSelectedSequences(selectedRows);
                },
                onSelectAll: (selected, selectedRows, changeRows) => {
                  setSelectedSequences(selectedRows);
                }
              }}
              pagination={{ pageSize: 5 }}
            />
            <div style={{ marginTop: '16px' }}>
              <Text>已选择 {selectedSequences.length} 个测序数据集</Text>
            </div>
          </Card>
        );

      case 1:
        return (
          <Card title="选择表型数据" style={{ marginTop: '24px' }}>
            <Alert
              message="请选择一个表型数据集，确保其包含与所选测序数据匹配的样本"
              type="info"
              showIcon
              style={{ marginBottom: '16px' }}
            />
            <Table
              columns={phenotypeColumns}
              dataSource={phenotypeDatasets}
              rowKey="id"
              rowSelection={{
                type: 'radio',
                selectedRowKeys: selectedPhenotype ? [selectedPhenotype.id] : [],
                onSelect: (record) => {
                  setSelectedPhenotype(record);
                }
              }}
              pagination={{ pageSize: 5 }}
            />
            {selectedPhenotype && (
              <div style={{ marginTop: '16px' }}>
                <Text>已选择表型数据：{selectedPhenotype.file_name || selectedPhenotype.filename}</Text>
              </div>
            )}
          </Card>
        );

      case 2:
        return (
          <Card title="算法配置" style={{ marginTop: '24px' }}>
            <Form form={form} layout="vertical">
              <Row gutter={16}>
                <Col span={12}>
                  <Form.Item
                    name="algorithm"
                    label="选择算法"
                    rules={[{ required: true, message: '请选择算法' }]}
                  >
                    <Select placeholder="请选择训练算法">
                      {algorithms.map(algo => (
                        <Option key={algo.name} value={algo.name}>
                          <Space>
                            {algo.display_name}
                            <Tooltip title={algo.description}>
                              <InfoCircleOutlined />
                            </Tooltip>
                          </Space>
                        </Option>
                      ))}
                    </Select>
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item
                    name="model_name"
                    label="模型名称"
                    rules={[{ required: true, message: '请输入模型名称' }]}
                  >
                    <Input placeholder="请输入模型名称" />
                  </Form.Item>
                </Col>
              </Row>

              <Form.Item name="description" label="模型描述">
                <Input.TextArea rows={3} placeholder="请输入模型描述" />
              </Form.Item>

              <Divider orientation="left">训练参数</Divider>

              <Row gutter={16}>
                <Col span={8}>
                  <Form.Item
                    name="cv_folds"
                    label="交叉验证折数"
                    initialValue={5}
                  >
                    <InputNumber min={3} max={10} style={{ width: '100%' }} />
                  </Form.Item>
                </Col>
                <Col span={8}>
                  <Form.Item
                    name="test_size"
                    label="测试集比例"
                    initialValue={0.2}
                  >
                    <InputNumber min={0.1} max={0.5} step={0.1} style={{ width: '100%' }} />
                  </Form.Item>
                </Col>
                <Col span={8}>
                  <Form.Item
                    name="random_state"
                    label="随机种子"
                    initialValue={42}
                  >
                    <InputNumber min={1} style={{ width: '100%' }} />
                  </Form.Item>
                </Col>
              </Row>
            </Form>
          </Card>
        );

      case 3:
        return (
          <Card title="配置确认" style={{ marginTop: '24px' }}>
            <Alert
              message="请确认以下配置信息，点击启动训练开始模型训练过程"
              type="warning"
              showIcon
              style={{ marginBottom: '24px' }}
            />
            
            <Descriptions bordered>
              <Descriptions.Item label="测序数据集" span={3}>
                {selectedSequences.map(s => s.file_name || s.filename || s.name).join(', ')}
              </Descriptions.Item>
              <Descriptions.Item label="表型数据集" span={3}>
                {selectedPhenotype?.file_name || selectedPhenotype?.filename || selectedPhenotype?.name}
              </Descriptions.Item>
              <Descriptions.Item label="训练算法">
                {form.getFieldValue('algorithm')}
              </Descriptions.Item>
              <Descriptions.Item label="模型名称">
                {form.getFieldValue('model_name')}
              </Descriptions.Item>
              <Descriptions.Item label="交叉验证折数">
                {form.getFieldValue('cv_folds')}
              </Descriptions.Item>
              <Descriptions.Item label="测试集比例">
                {form.getFieldValue('test_size')}
              </Descriptions.Item>
              <Descriptions.Item label="随机种子">
                {form.getFieldValue('random_state')}
              </Descriptions.Item>
              <Descriptions.Item label="模型描述" span={3}>
                {form.getFieldValue('description') || '无'}
              </Descriptions.Item>
            </Descriptions>
          </Card>
        );

      default:
        return null;
    }
  };

  const getNextButtonProps = () => {
    switch (currentStep) {
      case 0:
        return {
          disabled: selectedSequences.length === 0,
          children: '下一步'
        };
      case 1:
        return {
          disabled: !selectedPhenotype,
          children: '下一步'
        };
      case 2:
        return {
          children: '下一步'
        };
      case 3:
        return {
          children: '启动训练',
          type: 'primary',
          loading,
          onClick: handleStartTraining
        };
      default:
        return { children: '下一步' };
    }
  };

  return (
    <div style={{ padding: '24px' }}>
      <Title level={2}>模型训练配置</Title>
      
      <Steps current={currentStep} items={steps} style={{ marginBottom: '24px' }} />

      {renderStepContent()}

      <div style={{ marginTop: '24px', textAlign: 'center' }}>
        <Space>
          {currentStep > 0 && (
            <Button onClick={handlePrev}>上一步</Button>
          )}
          {currentStep < 3 && (
            <Button type="primary" {...getNextButtonProps()} onClick={handleNext} />
          )}
          {currentStep === 3 && (
            <Button type="primary" {...getNextButtonProps()} />
          )}
        </Space>
      </div>
    </div>
  );
};

export default ModelTrainingConfigPage;