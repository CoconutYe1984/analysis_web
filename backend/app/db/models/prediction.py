from sqlalchemy import Column, Integer, String, DateTime, Text, ForeignKey, JSON, Float
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.db.database import Base
from .model import TaskStatus
from sqlalchemy import Enum

class Prediction(Base):
    __tablename__ = "predictions"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    
    # 预测结果
    result_path = Column(String)  # 结果文件OSS路径
    results = Column(JSON)  # 预测结果数据
    confidence_scores = Column(JSON)  # 置信度分数
    
    # 关联信息
    model_id = Column(Integer, ForeignKey("models.id"), nullable=False)
    input_dataset_id = Column(Integer, ForeignKey("datasets.id"), nullable=False)
    prediction_task_id = Column(Integer, ForeignKey("prediction_tasks.id"))
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    # 关联关系
    model = relationship("Model", back_populates="predictions")
    input_dataset = relationship("Dataset")
    prediction_task = relationship("PredictionTask", back_populates="prediction")
    owner = relationship("User", back_populates="predictions")

class PredictionTask(Base):
    __tablename__ = "prediction_tasks"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    status = Column(Enum(TaskStatus), default=TaskStatus.PENDING)
    
    # 任务参数
    model_id = Column(Integer, ForeignKey("models.id"), nullable=False)
    input_dataset_id = Column(Integer, ForeignKey("datasets.id"), nullable=False)
    parameters = Column(JSON)
    
    # 执行信息
    celery_task_id = Column(String)
    started_at = Column(DateTime(timezone=True))
    completed_at = Column(DateTime(timezone=True))
    error_message = Column(Text)
    logs = Column(Text)
    
    # 关联信息
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    # 关联关系
    model = relationship("Model")
    input_dataset = relationship("Dataset")
    prediction = relationship("Prediction", back_populates="prediction_task", uselist=False)
    owner = relationship("User")