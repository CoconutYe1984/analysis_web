from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.endpoints import auth, users, datasets, models, predictions, tasks, notifications
from app.core.config import settings
from app.core.logging_config import setup_logging
from app.core.exceptions import (
    BioAnalysisException, bio_analysis_exception_handler,
    general_exception_handler
)
from app.db.database import engine
from app.db.models import Base
import logging

# 设置日志
setup_logging()
logger = logging.getLogger(__name__)

# 创建数据库表
try:
    Base.metadata.create_all(bind=engine)
    logger.info("Database tables created successfully")
except Exception as e:
    logger.error(f"Failed to create database tables: {e}")
    raise

# 创建FastAPI应用
app = FastAPI(
    title="生物测序数据分析系统",
    description="生物研究用户一站式测序数据处理平台",
    version="1.0.0",
    openapi_url="/api/openapi.json",
    docs_url="/docs",
    redoc_url="/redoc"
)

# 添加异常处理器
app.add_exception_handler(BioAnalysisException, bio_analysis_exception_handler)
app.add_exception_handler(Exception, general_exception_handler)

# 配置CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_HOSTS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 注册路由
app.include_router(auth.router, prefix="/api/auth", tags=["认证"])
app.include_router(users.router, prefix="/api/users", tags=["用户管理"])
app.include_router(datasets.router, prefix="/api/datasets", tags=["数据管理"])
app.include_router(models.router, prefix="/api/models", tags=["模型管理"])
app.include_router(predictions.router, prefix="/api/predictions", tags=["预测分析"])
app.include_router(tasks.router, prefix="/api/tasks", tags=["任务管理"])
app.include_router(notifications.router, prefix="/api/notifications", tags=["通知管理"])

@app.get("/")
async def root():
    logger.info("Root endpoint accessed")
    return {"message": "生物测序数据分析系统 API", "version": "1.0.0"}

@app.get("/health")
async def health_check():
    logger.info("Health check endpoint accessed")
    return {"status": "healthy", "timestamp": "2024-01-01T00:00:00Z"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)