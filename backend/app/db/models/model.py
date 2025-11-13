from sqlalchemy import Column, Integer, String, DateTime, Text, ForeignKey, JSON, Float, Enum
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
import enum
from app.db.database import Base

class TaskStatus(enum.Enum):
    PENDING = "pending"
    RUNNING = "running"
    COMPLETED = "completed"
    FAILED = "failed"
    CANCELLED = "cancelled"

class AlgorithmType(enum.Enum):
    RANDOM_FOREST = "random_forest"
    LOGISTIC_REGRESSION = "logistic_regression"
    SVM = "svm"
    NEURAL_NETWORK = "neural_network"
    XGB = "xgboost"

class Model(Base):
    __tablename__ = "models"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    description = Column(Text)
    algorithm = Column(Enum(AlgorithmType), nullable=False)
    
    # 模型文件信息
    model_path = Column(String)  # OSS路径
    model_size = Column(Integer)  # 模型文件大小
    
    # 性能指标
    accuracy = Column(Float)
    precision = Column(Float)
    recall = Column(Float)
    f1_score = Column(Float)
    metrics = Column(JSON)  # 存储详细指标
    
    # 训练参数
    training_params = Column(JSON)
    cross_validation_folds = Column(Integer, default=5)
    
    # 关联信息
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    training_task_id = Column(Integer, ForeignKey("training_tasks.id"))
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # 关联关系
    owner = relationship("User", back_populates="models")
    training_task = relationship("TrainingTask", back_populates="model")
    predictions = relationship("Prediction", back_populates="model")

class TrainingTask(Base):
    __tablename__ = "training_tasks"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    status = Column(Enum(TaskStatus), default=TaskStatus.PENDING)
    
    # 任务参数
    dataset_ids = Column(JSON)  # 训练数据集ID列表
    phenotype_dataset_id = Column(Integer, ForeignKey("datasets.id"))
    algorithm = Column(Enum(AlgorithmType), nullable=False)
    parameters = Column(JSON)
    
    # 执行信息
    celery_task_id = Column(String)  # Celery任务ID
    started_at = Column(DateTime(timezone=True))
    completed_at = Column(DateTime(timezone=True))
    error_message = Column(Text)
    logs = Column(Text)
    
    # 关联信息
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    # 关联关系
    owner = relationship("User")
    model = relationship("Model", back_populates="training_task", uselist=False)
    phenotype_dataset = relationship("Dataset")