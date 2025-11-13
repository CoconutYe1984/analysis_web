import React, { useState } from 'react';
import {
  Typography, Card, Upload, Button, Form, Input, message, 
  Progress, Row, Col, Steps, Alert, Space, Tabs
} from 'antd';
import {
  InboxOutlined, CloudUploadOutlined, CheckCircleOutlined,
  FileTextOutlined, InfoCircleOutlined
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { dataService } from '../../services/dataService';

const { Title, Text } = Typography;
const { Dragger } = Upload;
const { Step } = Steps;
const { TabPane } = Tabs;

const SequenceUploadPage = () => {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [fileList, setFileList] = useState([]);
  const [uploadResult, setUploadResult] = useState(null);
  const [form] = Form.useForm();
  const [ossForm] = Form.useForm();

  const handleFileUpload = async (values) => {
    if (fileList.length === 0) {
      message.error('请选择要上传的文件');
      return;
    }

    setUploading(true);
    setUploadProgress(0);

    const formData = new FormData();
    formData.append('file', fileList[0]);
    formData.append('name', values.name);
    if (values.description) {
      formData.append('description', values.description);
    }

    try {
      // 模拟上传进度
      const progressTimer = setInterval(() => {
        setUploadProgress(prev => {
          const next = prev + Math.random() * 30;
          return next > 90 ? 90 : next;
        });
      }, 500);

      const result = await dataService.uploadSequenceData(formData);
      
      clearInterval(progressTimer);
      setUploadProgress(100);
      setUploadResult(result);
      setCurrentStep(2);
      message.success('测序数据上传成功！');
    } catch (error) {
      message.error(error.response?.data?.detail || '上传失败，请重试');
    } finally {
      setUploading(false);
    }
  };

  const handleOSSUpload = async (values) => {
    setUploading(true);
    try {
      const data = {
        name: values.name,
        description: values.description,
        dataset_type: 'sequence',
        file_path: values.oss_path
      };
      
      const result = await dataService.createDatasetFromOSS(data);
      setUploadResult(result);
      setCurrentStep(2);
      message.success('OSS数据集创建成功！');
    } catch (error) {
      message.error(error.response?.data?.detail || '创建失败，请重试');
    } finally {
      setUploading(false);
    }
  };

  const uploadProps = {
    name: 'file',
    multiple: false,
    fileList: fileList,
    beforeUpload: (file) => {
      // 验证文件类型
      const isValidType = ['.vcf', '.fastq', '.fq', '.txt'].some(ext => 
        file.name.toLowerCase().endsWith(ext)
      );
      if (!isValidType) {
        message.error('只支持 VCF、FASTQ 格式的文件');
        return false;
      }
      
      // 验证文件大小
      const isLt100M = file.size / 1024 / 1024 < 100;
      if (!isLt100M) {
        message.error('文件大小不能超过 100MB');
        return false;
      }

      setFileList([file]);
      setCurrentStep(1);
      return false; // 阻止自动上传
    },
    onRemove: () => {
      setFileList([]);
      setCurrentStep(0);
    },
  };

  const steps = [
    {
      title: '选择文件',
      description: '选择要上传的测序数据文件',
    },
    {
      title: '填写信息',
      description: '填写数据集基本信息',
    },
    {
      title: '上传完成',
      description: '文件上传和验证完成',
    },
  ];

  return (
    <div>
      <Title level={2}>测序数据上传</Title>
      
      <Alert
        message="支持的文件格式"
        description="支持 VCF、FASTQ (.vcf, .fastq, .fq) 格式文件，单个文件大小不超过 100MB"
        type="info"
        showIcon
        icon={<InfoCircleOutlined />}
        style={{ marginBottom: 24 }}
      />

      <Tabs defaultActiveKey="file" type="card">
        <TabPane tab="本地文件上传" key="file">
          <Card>
            <Steps current={currentStep} style={{ marginBottom: 24 }}>
              {steps.map(item => (
                <Step key={item.title} title={item.title} description={item.description} />
              ))}
            </Steps>

            {currentStep === 0 && (
              <Dragger {...uploadProps} style={{ padding: '40px 20px' }}>
                <p className="ant-upload-drag-icon">
                  <InboxOutlined style={{ fontSize: 48, color: '#1890ff' }} />
                </p>
                <p className="ant-upload-text">
                  点击或拖拽文件到此区域上传
                </p>
                <p className="ant-upload-hint">
                  支持 VCF、FASTQ 格式，单个文件不超过 100MB
                </p>
              </Dragger>
            )}

            {currentStep === 1 && (
              <Card title="填写数据集信息" style={{ marginTop: 16 }}>
                <Form
                  form={form}
                  layout="vertical"
                  onFinish={handleFileUpload}
                >
                  <Row gutter={16}>
                    <Col span={12}>
                      <Form.Item
                        name="name"
                        label="数据集名称"
                        rules={[{ required: true, message: '请输入数据集名称' }]}
                      >
                        <Input placeholder="请输入数据集名称" />
                      </Form.Item>
                    </Col>
                    <Col span={12}>
                      <div style={{ marginBottom: 16 }}>
                        <Text strong>已选择文件：</Text>
                        <br />
                        <Text>{fileList[0]?.name}</Text>
                      </div>
                    </Col>
                  </Row>
                  
                  <Form.Item
                    name="description"
                    label="描述（可选）"
                  >
                    <Input.TextArea 
                      rows={3} 
                      placeholder="请输入数据集描述信息" 
                    />
                  </Form.Item>

                  <Form.Item>
                    <Space>
                      <Button 
                        type="primary" 
                        htmlType="submit" 
                        loading={uploading}
                        icon={<CloudUploadOutlined />}
                      >
                        开始上传
                      </Button>
                      <Button onClick={() => {
                        setFileList([]);
                        setCurrentStep(0);
                      }}>
                        重新选择
                      </Button>
                    </Space>
                  </Form.Item>
                </Form>

                {uploading && (
                  <div style={{ marginTop: 16 }}>
                    <Text>上传进度：</Text>
                    <Progress percent={Math.round(uploadProgress)} />
                  </div>
                )}
              </Card>
            )}

            {currentStep === 2 && uploadResult && (
              <Card 
                title={
                  <Space>
                    <CheckCircleOutlined style={{ color: '#52c41a' }} />
                    上传成功
                  </Space>
                }
                style={{ marginTop: 16 }}
              >
                <Row gutter={16}>
                  <Col span={12}>
                    <p><Text strong>数据集名称：</Text>{uploadResult.name}</p>
                    <p><Text strong>文件名称：</Text>{uploadResult.file_name}</p>
                    <p><Text strong>文件大小：</Text>{(uploadResult.file_size / 1024 / 1024).toFixed(2)} MB</p>
                  </Col>
                  <Col span={12}>
                    <p><Text strong>样本数量：</Text>{uploadResult.sample_count || '解析中...'}</p>
                    <p><Text strong>创建时间：</Text>{new Date(uploadResult.created_at).toLocaleString()}</p>
                  </Col>
                </Row>
                
                <Space style={{ marginTop: 16 }}>
                  <Button type="primary" onClick={() => navigate('/data/management')}>
                    查看数据管理
                  </Button>
                  <Button onClick={() => {
                    setCurrentStep(0);
                    setFileList([]);
                    setUploadResult(null);
                    form.resetFields();
                  }}>
                    继续上传
                  </Button>
                </Space>
              </Card>
            )}
          </Card>
        </TabPane>

        <TabPane tab="OSS路径导入" key="oss">
          <Card title="从OSS路径创建数据集">
            <Alert
              message="OSS路径导入说明"
              description="请确保OSS路径有效且您有访问权限。系统将验证路径有效性并创建数据集记录。"
              type="info"
              style={{ marginBottom: 16 }}
            />
            
            <Form
              form={ossForm}
              layout="vertical"
              onFinish={handleOSSUpload}
            >
              <Form.Item
                name="name"
                label="数据集名称"
                rules={[{ required: true, message: '请输入数据集名称' }]}
              >
                <Input placeholder="请输入数据集名称" />
              </Form.Item>

              <Form.Item
                name="oss_path"
                label="OSS文件路径"
                rules={[
                  { required: true, message: '请输入OSS文件路径' },
                  { type: 'url', message: '请输入有效的OSS路径' }
                ]}
              >
                <Input 
                  placeholder="例如：https://bucket.oss-cn-hangzhou.aliyuncs.com/data/sample.vcf" 
                />
              </Form.Item>

              <Form.Item
                name="description"
                label="描述（可选）"
              >
                <Input.TextArea rows={3} placeholder="请输入数据集描述信息" />
              </Form.Item>

              <Form.Item>
                <Button 
                  type="primary" 
                  htmlType="submit" 
                  loading={uploading}
                >
                  创建数据集
                </Button>
              </Form.Item>
            </Form>
          </Card>
        </TabPane>
      </Tabs>
    </div>
  );
};

export default SequenceUploadPage;