import React, { useState } from 'react';
import {
  Typography, Card, Upload, Button, Form, Input, message, 
  Table, Space, Alert, Steps, Divider, Tag
} from 'antd';
import {
  InboxOutlined, CloudUploadOutlined, FileTextOutlined,
  CheckCircleOutlined, ExclamationCircleOutlined
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { dataService } from '../../services/dataService';

const { Title, Text, Paragraph } = Typography;
const { Dragger } = Upload;
const { TextArea } = Input;
const { Step } = Steps;

const PhenotypeUploadPage = () => {
  const navigate = useNavigate();
  const [form] = Form.useForm();
  const [currentStep, setCurrentStep] = useState(0);
  const [fileList, setFileList] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [previewData, setPreviewData] = useState([]);
  const [validationResult, setValidationResult] = useState(null);
  const [uploadedDataset, setUploadedDataset] = useState(null);

  // 示例数据格式
  const exampleData = [
    { sample_id: 'sample_001', trait1: 1.5, trait2: 0.8 },
    { sample_id: 'sample_002', trait1: 2.1, trait2: 1.2 },
    { sample_id: 'sample_003', trait1: 1.8, trait2: 0.9 },
  ];

  const exampleColumns = [
    { title: '样本ID', dataIndex: 'sample_id', key: 'sample_id' },
    { title: '性状1', dataIndex: 'trait1', key: 'trait1' },
    { title: '性状2', dataIndex: 'trait2', key: 'trait2' },
  ];

  // 文件验证
  const beforeUpload = (file) => {
    const isCSV = file.type === 'text/csv' || file.name.toLowerCase().endsWith('.csv');
    if (!isCSV) {
      message.error('只支持CSV格式的文件');
      return false;
    }
    
    const isLt50M = file.size / 1024 / 1024 < 50;
    if (!isLt50M) {
      message.error('文件大小不能超过50MB');
      return false;
    }

    return false; // 阻止默认上传，手动控制
  };

  // 文件选择处理
  const handleFileChange = ({ fileList }) => {
    setFileList(fileList);
    if (fileList.length > 0) {
      const file = fileList[0].originFileObj;
      previewFile(file);
    } else {
      setPreviewData([]);
      setValidationResult(null);
    }
  };

  // 文件预览
  const previewFile = (file) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target.result;
        const lines = text.split('\n').filter(line => line.trim());
        
        if (lines.length < 2) {
          setValidationResult({ 
            valid: false, 
            message: '文件必须包含标题行和至少一行数据' 
          });
          return;
        }

        const headers = lines[0].split(',').map(h => h.trim());
        const dataLines = lines.slice(1, 6); // 预览前5行
        
        // 验证必须包含sample_id列
        if (!headers.includes('sample_id')) {
          setValidationResult({ 
            valid: false, 
            message: '文件必须包含 sample_id 列' 
          });
          return;
        }

        // 解析数据
        const data = dataLines.map((line, index) => {
          const values = line.split(',').map(v => v.trim());
          const row = { key: index };
          headers.forEach((header, i) => {
            row[header] = values[i] || '';
          });
          return row;
        });

        const columns = headers.map(header => ({
          title: header,
          dataIndex: header,
          key: header,
          ellipsis: true,
        }));

        setPreviewData(data);
        setValidationResult({ 
          valid: true, 
          message: `文件格式正确，共 ${lines.length - 1} 行数据，${headers.length} 个字段`,
          sampleCount: lines.length - 1,
          columns: columns
        });
        setCurrentStep(1);

      } catch (error) {
        setValidationResult({ 
          valid: false, 
          message: '文件解析失败，请检查文件格式' 
        });
      }
    };
    reader.readAsText(file);
  };

  // 上传处理
  const handleUpload = async () => {
    try {
      const values = await form.validateFields();
      
      if (fileList.length === 0) {
        message.error('请选择要上传的文件');
        return;
      }

      setUploading(true);
      setCurrentStep(2);

      const formData = new FormData();
      formData.append('file', fileList[0].originFileObj);
      formData.append('name', values.name);
      formData.append('description', values.description || '');

      const response = await dataService.uploadPhenotypeData(formData);
      
      setUploadedDataset(response);
      setCurrentStep(3);
      message.success('表型数据上传成功！');

    } catch (error) {
      message.error('上传失败: ' + (error.response?.data?.detail || error.message));
      setCurrentStep(1);
    } finally {
      setUploading(false);
    }
  };

  // 重置表单
  const handleReset = () => {
    setCurrentStep(0);
    setFileList([]);
    setPreviewData([]);
    setValidationResult(null);
    setUploadedDataset(null);
    form.resetFields();
  };

  const steps = [
    {
      title: '选择文件',
      description: '选择CSV格式的表型数据文件',
    },
    {
      title: '预览验证',
      description: '预览数据并填写描述信息',
    },
    {
      title: '上传中',
      description: '正在上传文件到服务器',
    },
    {
      title: '完成',
      description: '文件上传成功',
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <Title level={2}>表型数据上传</Title>
        <Paragraph type="secondary">
          上传CSV格式的表型数据文件，用于模型训练和表型预测分析。
        </Paragraph>
      </div>

      <Steps current={currentStep} style={{ marginBottom: 24 }}>
        {steps.map(item => (
          <Step key={item.title} title={item.title} description={item.description} />
        ))}
      </Steps>

      {/* 步骤1: 文件选择 */}
      {currentStep === 0 && (
        <Card title="文件选择" style={{ marginBottom: 24 }}>
          <Alert
            message="文件格式要求"
            description={
              <div>
                <p>• 文件格式：CSV (.csv)</p>
                <p>• 文件大小：不超过50MB</p>
                <p>• 必须包含 sample_id 列作为样本标识</p>
                <p>• 其他列为表型性状数值</p>
              </div>
            }
            type="info"
            showIcon
            style={{ marginBottom: 16 }}
          />

          <Dragger
            fileList={fileList}
            beforeUpload={beforeUpload}
            onChange={handleFileChange}
            maxCount={1}
            accept=".csv"
            style={{ marginBottom: 16 }}
          >
            <p className="ant-upload-drag-icon">
              <InboxOutlined />
            </p>
            <p className="ant-upload-text">点击或拖拽CSV文件到此区域上传</p>
            <p className="ant-upload-hint">
              支持单个文件上传，文件格式必须为CSV
            </p>
          </Dragger>

          <Card title="文件格式示例" size="small">
            <Table
              dataSource={exampleData}
              columns={exampleColumns}
              pagination={false}
              size="small"
            />
          </Card>
        </Card>
      )}

      {/* 步骤2: 预览验证 */}
      {currentStep === 1 && validationResult && (
        <div>
          <Card title="文件验证结果" style={{ marginBottom: 24 }}>
            <Alert
              message={validationResult.valid ? '验证成功' : '验证失败'}
              description={validationResult.message}
              type={validationResult.valid ? 'success' : 'error'}
              showIcon
              icon={validationResult.valid ? <CheckCircleOutlined /> : <ExclamationCircleOutlined />}
            />
          </Card>

          {validationResult.valid && (
            <div>
              <Card title="数据预览" style={{ marginBottom: 24 }}>
                <Table
                  dataSource={previewData}
                  columns={validationResult.columns}
                  pagination={false}
                  size="small"
                  scroll={{ x: true }}
                />
                <div style={{ marginTop: 16 }}>
                  <Tag color="blue">共 {validationResult.sampleCount} 个样本</Tag>
                  <Tag color="green">{validationResult.columns?.length} 个字段</Tag>
                </div>
              </Card>

              <Card title="填写数据集信息">
                <Form
                  form={form}
                  layout="vertical"
                  style={{ maxWidth: 600 }}
                >
                  <Form.Item
                    name="name"
                    label="数据集名称"
                    rules={[{ required: true, message: '请输入数据集名称' }]}
                  >
                    <Input placeholder="请输入有意义的数据集名称" />
                  </Form.Item>

                  <Form.Item
                    name="description"
                    label="描述信息"
                  >
                    <TextArea
                      rows={3}
                      placeholder="请描述这个数据集的来源、包含的表型性状等信息"
                    />
                  </Form.Item>

                  <Form.Item>
                    <Space>
                      <Button 
                        type="primary" 
                        icon={<CloudUploadOutlined />}
                        onClick={handleUpload}
                        loading={uploading}
                      >
                        上传数据
                      </Button>
                      <Button onClick={handleReset}>
                        重新选择
                      </Button>
                    </Space>
                  </Form.Item>
                </Form>
              </Card>
            </div>
          )}
        </div>
      )}

      {/* 步骤3: 上传中 */}
      {currentStep === 2 && (
        <Card title="正在上传">
          <div style={{ textAlign: 'center', padding: '40px 0' }}>
            <CloudUploadOutlined style={{ fontSize: 64, color: '#1890ff' }} />
            <div style={{ marginTop: 16 }}>
              <Text>正在上传表型数据，请稍候...</Text>
            </div>
          </div>
        </Card>
      )}

      {/* 步骤4: 完成 */}
      {currentStep === 3 && uploadedDataset && (
        <Card title="上传成功">
          <div style={{ textAlign: 'center', padding: '20px 0' }}>
            <CheckCircleOutlined style={{ fontSize: 64, color: '#52c41a' }} />
            <Title level={4} style={{ color: '#52c41a', marginTop: 16 }}>
              表型数据上传成功！
            </Title>
          </div>

          <Divider />

          <div>
            <Title level={5}>数据集信息</Title>
            <div style={{ background: '#fafafa', padding: 16, borderRadius: 6 }}>
              <p><strong>名称：</strong>{uploadedDataset.name}</p>
              <p><strong>描述：</strong>{uploadedDataset.description || '无'}</p>
              <p><strong>文件名：</strong>{uploadedDataset.file_name}</p>
              <p><strong>样本数量：</strong>{uploadedDataset.sample_count || '解析中'}</p>
              <p><strong>创建时间：</strong>{new Date(uploadedDataset.created_at).toLocaleString()}</p>
            </div>
          </div>

          <div style={{ marginTop: 24, textAlign: 'center' }}>
            <Space>
              <Button type="primary" onClick={() => navigate('/data/management')}>
                查看数据管理
              </Button>
              <Button onClick={() => navigate(`/data/phenotype/${uploadedDataset.id}`)}>
                查看数据详情
              </Button>
              <Button onClick={handleReset}>
                继续上传
              </Button>
            </Space>
          </div>
        </Card>
      )}
    </div>
  );
};

export default PhenotypeUploadPage;