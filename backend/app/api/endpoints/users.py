from typing import List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.schemas.user import UserResponse, UserUpdate, PasswordChange, UserSettings
from app.crud import user as user_crud
from app.api.dependencies import get_current_active_user, get_current_admin_user
from app.services.file_storage import FileStorageService

router = APIRouter()

@router.get("/", response_model=List[UserResponse])
def read_users(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_admin_user)
):
    users = user_crud.get_users(db, skip=skip, limit=limit)
    return users

@router.get("/me", response_model=UserResponse)
def read_user_me(current_user = Depends(get_current_active_user)):
    return current_user

@router.put("/me", response_model=UserResponse)
def update_user_me(
    user_update: UserUpdate,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_active_user)
):
    updated_user = user_crud.update_user(db, current_user.id, user_update)
    if not updated_user:
        raise HTTPException(status_code=404, detail="用户不存在")
    return updated_user

@router.get("/{user_id}", response_model=UserResponse)
def read_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_admin_user)
):
    db_user = user_crud.get_user(db, user_id=user_id)
    if db_user is None:
        raise HTTPException(status_code=404, detail="用户不存在")
    return db_user

@router.put("/{user_id}", response_model=UserResponse)
def update_user(
    user_id: int,
    user_update: UserUpdate,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_admin_user)
):
    updated_user = user_crud.update_user(db, user_id, user_update)
    if not updated_user:
        raise HTTPException(status_code=404, detail="用户不存在")
    return updated_user

@router.delete("/{user_id}")
def delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_admin_user)
):
    if user_crud.delete_user(db, user_id):
        return {"message": "用户删除成功"}
    raise HTTPException(status_code=404, detail="用户不存在")

# 个人设置相关端点
@router.post("/change-password")
def change_password(
    password_data: PasswordChange,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_active_user)
):
    if not user_crud.verify_password(current_user.hashed_password, password_data.current_password):
        raise HTTPException(status_code=400, detail="当前密码错误")
    
    user_crud.update_password(db, current_user.id, password_data.new_password)
    return {"message": "密码修改成功"}

@router.post("/avatar")
def upload_avatar(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user = Depends(get_current_active_user)
):
    if not file.content_type.startswith('image/'):
        raise HTTPException(status_code=400, detail="只能上传图片文件")
    
    file_storage = FileStorageService()
    avatar_url = file_storage.save_avatar(file, current_user.id)
    
    # 更新用户头像
    user_crud.update_avatar(db, current_user.id, avatar_url)
    
    return {"avatar_url": avatar_url}

@router.get("/settings")
def get_user_settings(
    db: Session = Depends(get_db),
    current_user = Depends(get_current_active_user)
):
    settings = user_crud.get_user_settings(db, current_user.id)
    return settings or {
        "emailNotifications": True,
        "taskNotifications": True,
        "systemNotifications": True,
        "language": "zh-CN",
        "timezone": "Asia/Shanghai"
    }

@router.put("/settings")
def update_user_settings(
    settings: UserSettings,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_active_user)
):
    updated_settings = user_crud.update_user_settings(db, current_user.id, settings)
    return updated_settings

@router.delete("/me")
def delete_my_account(
    db: Session = Depends(get_db),
    current_user = Depends(get_current_active_user)
):
    if user_crud.delete_user(db, current_user.id):
        return {"message": "账户删除成功"}
    raise HTTPException(status_code=400, detail="账户删除失败")

@router.get("/activity-logs")
def get_activity_logs(
    skip: int = 0,
    limit: int = 50,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_active_user)
):
    logs = user_crud.get_user_activity_logs(db, current_user.id, skip, limit)
    return logs