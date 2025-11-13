from sqlalchemy import Column, Integer, String, DateTime, Boolean, Text
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.db.database import Base

class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    full_name = Column(String)
    is_active = Column(Boolean, default=True)
    is_admin = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # 用户偏好设置
    notification_email = Column(Boolean, default=True)
    notification_web = Column(Boolean, default=True)
    
    # 关联关系
    datasets = relationship("Dataset", back_populates="owner")
    models = relationship("Model", back_populates="owner")
    predictions = relationship("Prediction", back_populates="owner")
    notifications = relationship("Notification", back_populates="user")