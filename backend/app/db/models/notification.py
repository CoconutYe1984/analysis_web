from sqlalchemy import Column, Integer, String, DateTime, Text, ForeignKey, Boolean, Enum
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
import enum
from app.db.database import Base

class NotificationType(enum.Enum):
    TASK_COMPLETED = "task_completed"
    TASK_FAILED = "task_failed"
    SYSTEM_ANNOUNCEMENT = "system_announcement"
    USER_MESSAGE = "user_message"

class Notification(Base):
    __tablename__ = "notifications"
    
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    content = Column(Text, nullable=False)
    notification_type = Column(Enum(NotificationType), nullable=False)
    
    # 状态
    is_read = Column(Boolean, default=False)
    is_deleted = Column(Boolean, default=False)
    
    # 关联信息
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    related_task_id = Column(Integer)  # 关联的任务ID（可选）
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    read_at = Column(DateTime(timezone=True))
    
    # 关联关系
    user = relationship("User", back_populates="notifications")