from datetime import datetime
from typing import Optional, Dict, Any

from pydantic import BaseModel, EmailStr, ConfigDict

class UserBase(BaseModel):
    username: str
    email: EmailStr
    full_name: Optional[str] = None
    is_active: bool = True

class UserCreate(UserBase):
    password: str
    is_admin: bool = False

class UserUpdate(BaseModel):
    username: Optional[str] = None
    email: Optional[EmailStr] = None
    full_name: Optional[str] = None
    phone: Optional[str] = None
    organization: Optional[str] = None
    bio: Optional[str] = None
    notification_email: Optional[bool] = None
    notification_web: Optional[bool] = None

class UserLogin(BaseModel):
    username: str
    password: str

class PasswordChange(BaseModel):
    current_password: str
    new_password: str

class UserSettings(BaseModel):
    emailNotifications: bool = True
    taskNotifications: bool = True
    systemNotifications: bool = True
    language: str = "zh-CN"
    timezone: str = "Asia/Shanghai"

class UserResponse(UserBase):
    id: int
    is_admin: bool
    created_at: datetime
    notification_email: bool
    notification_web: bool
    phone: Optional[str] = None
    organization: Optional[str] = None
    bio: Optional[str] = None
    avatar: Optional[str] = None
    
    model_config = ConfigDict(from_attributes=True)