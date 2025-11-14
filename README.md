# 生物测序数据分析系统

## 项目概述

生物研究用户一站式测序数据分析平台，支持数据上传、模型训练和预测分析。

## 技术栈

### 后端
- **FastAPI**: Web框架
- **SQLAlchemy**: ORM
- **PostgreSQL**: 数据库
- **Celery**: 异步任务队列
- **Redis**: Celery broker
- **Docker**: R脚本容器化

### 前端  
- **React**: UI框架
- **Axios**: HTTP客户端
- **React Router**: 路由管理
- **Ant Design**: UI组件库

## 项目结构

```
├── backend/                 # 后端服务
│   ├── app/
│   │   ├── api/            # API路由
│   │   ├── core/           # 核心配置
│   │   ├── crud/           # 数据库操作
│   │   ├── db/             # 数据库模型
│   │   ├── schemas/        # Pydantic模型
│   │   └── services/       # 业务逻辑
│   ├── requirements.txt
│   └── main.py
├── frontend/               # 前端应用
│   ├── public/
│   ├── src/
│   │   ├── components/     # 通用组件
│   │   ├── pages/          # 页面组件
│   │   ├── services/       # API服务
│   │   ├── utils/          # 工具函数
│   │   └── App.js
│   ├── package.json
│   └── .env
├── docker-compose.yml      # 开发环境
└── .env.example           # 环境变量模板
```

## 核心功能

1. **数据管理**: 测序数据和表型数据上传、管理
2. **模型训练**: 支持多种算法的机器学习模型训练
3. **预测分析**: 基于训练模型进行预测
4. **任务管理**: 异步任务监控和管理
5. **用户认证**: JWT认证和权限管理

## 🚀 快速启动

### 方式1：Docker Compose（推荐）
```bash
# 克隆项目后直接启动
docker-compose up --build
```

### 方式2：分别启动
```bash
# 后端开发
cd backend
pip install -r requirements.txt
uvicorn main:app --reload

# 前端开发  
cd frontend
npm install
npm start
```

## 🌐 本地测试访问地址

- **前端应用**: http://localhost:3000
- **后端API**: http://localhost:8000  
- **API文档**: http://localhost:8000/docs
- **数据库**: PostgreSQL on localhost:5432

## 🌐 demo访问地址

- http://81.68.148.122:3000/login


## 👤 默认账户

- **用户名**: admin
- **密码**: admin123

## 📋 系统功能

### ✅ 已实现功能

1. **用户管理**
   - 用户注册、登录 (JWT认证)
   - 个人信息管理
   - 权限控制

2. **数据管理**
   - 测序数据上传 (VCF格式)
   - 表型数据上传 (CSV格式)
   - <del>OSS云存储支持</del>
   - 数据验证和预览

3. **模型训练**
   - <del>支持5种算法 (随机森林、逻辑回归、SVM、神经网络、XGBoost)</del>
   - 异步训练任务
   - 实时进度监控
   - 模型性能评估

4. <del>**预测分析**</del>
   - <del>基于训练模型的预测</del>
   - <del>结果可视化</del>
   - <del>批量预测支持</del>

5. **任务管理**
   - 任务状态监控
   - <del>任务取消和重试</del>
   - 系统统计信息

### 🔧 技术特性

- **完全容器化**: Docker + Docker Compose
- **异步处理**: Celery + Redis任务队列
- **数据持久化**: PostgreSQL数据库
- **文件存储**: 本地存储 + OSS云存储
- **API文档**: 自动生成的Swagger文档
- **错误处理**: 完整的异常处理和日志系统

## 🛠️ 开发环境

### 环境要求
- Docker & Docker Compose
- Python 3.11+
- Node.js 18+
- PostgreSQL 13+
- Redis 6+

### 项目配置
复制 `.env.example` 到 `.env` 并根据需要修改配置：

```bash
cp .env.example .env
```

## 📊 系统架构

```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│   React     │    │   FastAPI   │    │ PostgreSQL  │
│   Frontend  │◄──►│   Backend   │◄──►│  Database   │
└─────────────┘    └─────────────┘    └─────────────┘
                           │
                   ┌───────┴───────┐
                   │     Redis     │
                   │ (Task Queue)  │
                   └───────────────┘
```

## 🧪 测试指南

### 功能测试流程

1. **用户注册登录**
   - 访问 http://localhost:3000
   - 注册新账户或使用默认账户登录

2. **数据上传测试**
   - 上传测序数据文件 (.vcf)
   - 上传表型数据文件 (.csv)
   - 验证文件解析结果

3. **模型训练测试**
   - 选择上传的数据集
   - 选择算法和参数
   - 启动训练任务
   - 监控训练进度

4. **预测分析测试**
   - 选择训练好的模型
   - 上传新的测序数据
   - 执行预测
   - 查看预测结果

5. **任务管理测试**
   - 查看所有任务状态
   - 取消运行中的任务
   - 查看任务统计信息

## 🚨 注意事项

- **算法实现**: 当前使用模拟算法，生产环境需要集成真实的算法
- **文件大小**: 默认限制单文件100MB，可在配置中调整
- **并发处理**: 系统支持多用户并发使用
- **数据安全**: 用户数据完全隔离，支持数据加密

## 🤝 开发贡献

1. Fork 项目
2. 创建功能分支
3. 提交代码更改
4. 发起 Pull Request

## 📄 许可证

本项目采用 Apache-2.0 license 许可证