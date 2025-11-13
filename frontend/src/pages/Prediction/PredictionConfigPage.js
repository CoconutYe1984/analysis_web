import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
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
  Upload,
  Alert,
  message,
  Divider,
  Input,
  InputNumber
} from 'antd';
import {
  DatabaseOutlined,
  ExperimentOutlined,
  SettingOutlined,
  PlayCircleOutlined,
  UploadOutlined,
  InboxOutlined
} from '@ant-design/icons';
import { getModels } from '../../services/modelService';
import { dataService } from '../../services/dataService';
import { predictionService } from '../../services/predictionService';

const { Title, Text } = Typography;
const { Option } = Select;
const { Dragger } = Upload;

const PredictionConfigPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preSelectedModelId = searchParams.get('model_id');
  
  const [form] = Form.useForm();
  const [currentStep, setCurrentStep] = useState(0);
  const [models, setModels] = useState([]);
  const [selectedModel, setSelectedModel] = useState(null);
  const [newDataFile, setNewDataFile] = useState(null);
  const [existingDatasets, setExistingDatasets] = useState([]);
  const [dataSource, setDataSource] = useState('upload'); // 'upload' or 'existing'
  const [selectedDataset, setSelectedDataset] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchModels();
    fetchExistingDatasets();
    
    // 如果有预选模型，直接设置
    if (preSelectedModelId) {
      setCurrentStep(1);
    }
  }, []);

  useEffect(() => {
    if (preSelectedModelId && models.length > 0) {
      const model = models.find(m => m.id === preSelectedModelId);
      if (model) {
        setSelectedModel(model);
        form.setFieldValue('model_id', model.id);
      }
    }
  }, [preSelectedModelId, models]);

  const fetchModels = async () => {
    try {
      const response = await getModels({ status: 'completed' });
      setModels(response.models || []);
    } catch (error) {
      message.error('获取模型列表失败');
    }
  };

  const fetchExistingDatasets = async () => {
    try {
      const response = await dataService.getSequenceDatasets();
      console.log('Existing datasets response:', response);
      setExistingDatasets(response.datasets || []);
    } catch (error) {
      console.error('获取已有数据集失败:', error);
      console.error('Error response:', error.response);
      message.error(`获取已有数据集失败: ${error.message}`);
    }
  };

  const handleNext = () => {
    setCurrentStep(currentStep + 1);
  };

  const handlePrev = () => {
    setCurrentStep(currentStep - 1);
  };

  const handleStartPrediction = async () => {
    try {
      setLoading(true);
      const values = await form.validateFields();
      
      let dataId;
      if (dataSource === 'upload' && newDataFile) {
        // 上传新文件
        const uploadResponse = await dataService.uploadSequenceFile(newDataFile);
        dataId = uploadResponse.data.id;
      } else if (dataSource === 'existing' && selectedDataset) {
        dataId = selectedDataset.id;
      } else {
        message.error('请选择或上传数据');
        return;
      }

      const predictionConfig = {
        model_id: selectedModel.id,
        data_id: dataId,
        name: values.prediction_name,
        description: values.description,
        parameters: {
          output_format: values.output_format,
          confidence_threshold: values.confidence_threshold
        }
      };

      const response = await predictionService.createPredictionTask(predictionConfig);
      message.success('预测任务已启动');
      navigate(`/predict/execute?task_id=${response.id}`);
    } catch (error) {
      message.error('启动预测失败');
    } finally {
      setLoading(false);
    }
  };

  const handleModelSelect = (modelId) => {
    const model = models.find(m => m.id === modelId);
    setSelectedModel(model);
  };

  const handleDatasetSelect = (datasetId) => {
    const dataset = existingDatasets.find(d => d.id === datasetId);
    setSelectedDataset(dataset);
  };

  const uploadProps = {
    name: 'file',
    multiple: false,
    accept: '.vcf,.fastq,.fasta',
    beforeUpload: (file) => {
      setNewDataFile(file);
      return false; // 阻止自动上传
    },
    onRemove: () => {
      setNewDataFile(null);
    }
  };

  const modelColumns = [
    {
      title: '模型名称',
      dataIndex: 'name',
      key: 'name'
    },
    {
      title: '算法',
      dataIndex: 'algorithm',
      key: 'algorithm'
    },
    {
      title: '准确率',
      dataIndex: ['metrics', 'accuracy'],
      key: 'accuracy',
      render: (accuracy) => `${(accuracy * 100).toFixed(2)}%`
    },
    {
      title: '训练时间',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (text) => new Date(text).toLocaleDateString()
    }
  ];

  const datasetColumns = [
    {
      title: '文件名',
      dataIndex: 'filename',
      key: 'filename'
    },
    {
      title: '文件格式',
      dataIndex: 'file_format',
      key: 'file_format'
    },
    {
      title: '文件大小',
      dataIndex: 'file_size',
      key: 'file_size',
      render: (size) => `${(size / 1024 / 1024).toFixed(2)} MB`
    },
    {
      title: '上传时间',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (text) => new Date(text).toLocaleDateString()
    }
  ];

  const steps = [
    {
      title: '选择模型',
      icon: <ExperimentOutlined />,
      description: '选择用于预测的训练模型'
    },
    {
      title: '准备数据',
      icon: <DatabaseOutlined />,
      description: '上传新数据或选择已有数据'
    },
    {
      title: '配置参数',
      icon: <SettingOutlined />,
      description: '设置预测参数'
    },
    {
      title: '启动预测',
      icon: <PlayCircleOutlined />,
      description: '确认配置并启动预测'
    }
  ];

  const renderStepContent = () => {
    switch (currentStep) {
      case 0:
        return (
          <Card title="选择预测模型" style={{ marginTop: '24px' }}>
            <Alert
              message="请选择一个已训练完成的模型进行预测"
              type="info"
              showIcon
              style={{ marginBottom: '16px' }}
            />
            <Table
              columns={modelColumns}
              dataSource={models}
              rowKey="id"
              rowSelection={{
                type: 'radio',
                selectedRowKeys: selectedModel ? [selectedModel.id] : [],
                onSelect: (record) => {
                  setSelectedModel(record);
                  form.setFieldValue('model_id', record.id);
                }
              }}
              pagination={{ pageSize: 5 }}
            />
            {selectedModel && (
              <div style={{ marginTop: '16px' }}>
                <Text>已选择模型：{selectedModel.name}</Text>
                <br />
                <Text type="secondary">算法：{selectedModel.algorithm}，准确率：{(selectedModel.metrics?.accuracy * 100).toFixed(2)}%</Text>
              </div>
            )}
          </Card>
        );

      case 1:
        return (
          <Card title="准备预测数据" style={{ marginTop: '24px' }}>
            <Alert
              message="请上传新的测序数据文件或选择已有的数据集"
              type="info"
              showIcon
              style={{ marginBottom: '16px' }}
            />
            
            <div style={{ marginBottom: '16px' }}>
              <Space>
                <Button 
                  type={dataSource === 'upload' ? 'primary' : 'default'}
                  onClick={() => setDataSource('upload')}
                >
                  上传新文件
                </Button>
                <Button 
                  type={dataSource === 'existing' ? 'primary' : 'default'}
                  onClick={() => setDataSource('existing')}
                >
                  选择已有数据
                </Button>
              </Space>
            </div>

            {dataSource === 'upload' ? (
              <Dragger {...uploadProps} style={{ marginBottom: '16px' }}>
                <p className="ant-upload-drag-icon">
                  <InboxOutlined />
                </p>
                <p className="ant-upload-text">点击或拖拽文件到此区域上传</p>
                <p className="ant-upload-hint">
                  支持 VCF、FASTQ、FASTA 格式文件，单个文件不超过 100MB
                </p>
              </Dragger>
            ) : (
              <Table
                columns={datasetColumns}
                dataSource={existingDatasets}
                rowKey="id"
                rowSelection={{
                  type: 'radio',
                  selectedRowKeys: selectedDataset ? [selectedDataset.id] : [],
                  onSelect: (record) => {
                    setSelectedDataset(record);
                  }
                }}
                pagination={{ pageSize: 5 }}
              />
            )}
          </Card>
        );

      case 2:
        return (
          <Card title="预测参数配置" style={{ marginTop: '24px' }}>
            <Form form={form} layout="vertical">
              <Row gutter={16}>
                <Col span={12}>
                  <Form.Item
                    name="prediction_name"
                    label="预测任务名称"
                    rules={[{ required: true, message: '请输入预测任务名称' }]}
                  >
                    <Input placeholder="请输入预测任务名称" />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item
                    name="output_format"
                    label="输出格式"
                    initialValue="csv"
                  >
                    <Select>
                      <Option value="csv">CSV格式</Option>
                      <Option value="json">JSON格式</Option>
                      <Option value="tsv">TSV格式</Option>
                    </Select>
                  </Form.Item>
                </Col>
              </Row>

              <Form.Item name="description" label="任务描述">
                <Input.TextArea rows={3} placeholder="请输入任务描述" />
              </Form.Item>

              <Divider orientation="left">高级参数</Divider>

              <Row gutter={16}>
                <Col span={12}>
                  <Form.Item
                    name="confidence_threshold"
                    label="置信度阈值"
                    initialValue={0.8}
                  >
                    <InputNumber min={0} max={1} step={0.1} style={{ width: '100%' }} />
                  </Form.Item>
                </Col>
              </Row>
            </Form>
          </Card>
        );

      case 3:
        return (
          <Card title="确认预测配置" style={{ marginTop: '24px' }}>
            <Alert
              message="请确认以下配置信息，点击启动预测开始预测过程"
              type="warning"
              showIcon
              style={{ marginBottom: '24px' }}
            />
            
            <Descriptions bordered>
              <Descriptions.Item label="预测模型" span={3}>
                {selectedModel?.name} ({selectedModel?.algorithm})
              </Descriptions.Item>
              <Descriptions.Item label="数据来源" span={3}>
                {dataSource === 'upload' ? 
                  `新上传文件: ${newDataFile?.name}` : 
                  `已有数据集: ${selectedDataset?.filename}`
                }
              </Descriptions.Item>
              <Descriptions.Item label="任务名称">
                {form.getFieldValue('prediction_name')}
              </Descriptions.Item>
              <Descriptions.Item label="输出格式">
                {form.getFieldValue('output_format')?.toUpperCase()}
              </Descriptions.Item>
              <Descriptions.Item label="置信度阈值">
                {form.getFieldValue('confidence_threshold')}
              </Descriptions.Item>
              <Descriptions.Item label="任务描述" span={3}>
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
          disabled: !selectedModel,
          children: '下一步'
        };
      case 1:
        return {
          disabled: !(
            (dataSource === 'upload' && newDataFile) || 
            (dataSource === 'existing' && selectedDataset)
          ),
          children: '下一步'
        };
      case 2:
        return {
          children: '下一步'
        };
      case 3:
        return {
          children: '启动预测',
          type: 'primary',
          loading,
          onClick: handleStartPrediction
        };
      default:
        return { children: '下一步' };
    }
  };

  return (
    <div style={{ padding: '24px' }}>
      <Title level={2}>预测配置</Title>
      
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

export default PredictionConfigPage;