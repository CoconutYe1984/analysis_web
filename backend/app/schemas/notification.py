from datetime import datetime
from typing import Optional, Dict, Any

from pydantic import BaseModel, ConfigDict

class NotificationBase(BaseModel):
    title: str
    content: str
    notification_type: str = "user_message"
    action_url: Optional[str] = None

class NotificationCreate(NotificationBase):
    user_id: int

class NotificationUpdate(BaseModel):
    title: Optional[str] = None
    content: Optional[str] = None
    is_read: Optional[bool] = None

class NotificationResponse(NotificationBase):
    id: int
    user_id: int
    is_read: bool
    created_at: datetime
    
    model_config = ConfigDict(from_attributes=True)

class NotificationStats(BaseModel):
    total: int
    unread: int
    system: int
    task: int
    email: int