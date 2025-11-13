from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.schemas.notification import NotificationResponse, NotificationCreate, NotificationUpdate
from app.crud import notification as notification_crud
from app.api.dependencies import get_current_active_user, get_current_admin_user

router = APIRouter()

@router.get("/", response_model=List[NotificationResponse])
def get_notifications(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    filter_type: Optional[str] = Query(None, alias="filter"),
    search: Optional[str] = None,
    unread_only: bool = False,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_active_user)
):
    notifications = notification_crud.get_user_notifications(
        db, current_user.id, skip, limit, filter_type, search, unread_only
    )
    return notifications

@router.get("/stats")
def get_notification_stats(
    db: Session = Depends(get_db),
    current_user = Depends(get_current_active_user)
):
    stats = notification_crud.get_notification_stats(db, current_user.id)
    return stats

@router.get("/unread-count")
def get_unread_count(
    db: Session = Depends(get_db),
    current_user = Depends(get_current_active_user)
):
    count = notification_crud.get_unread_count(db, current_user.id)
    return {"unread_count": count}

@router.get("/{notification_id}", response_model=NotificationResponse)
def get_notification(
    notification_id: int,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_active_user)
):
    notification = notification_crud.get_notification(db, notification_id)
    if not notification or notification.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="通知不存在")
    return notification

@router.patch("/{notification_id}/read")
def mark_as_read(
    notification_id: int,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_active_user)
):
    notification = notification_crud.get_notification(db, notification_id)
    if not notification or notification.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="通知不存在")
    
    notification_crud.mark_as_read(db, notification_id)
    return {"message": "已标记为已读"}

@router.patch("/read-all")
def mark_all_as_read(
    db: Session = Depends(get_db),
    current_user = Depends(get_current_active_user)
):
    notification_crud.mark_all_as_read(db, current_user.id)
    return {"message": "所有通知已标记为已读"}

@router.delete("/{notification_id}")
def delete_notification(
    notification_id: int,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_active_user)
):
    notification = notification_crud.get_notification(db, notification_id)
    if not notification or notification.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="通知不存在")
    
    if notification_crud.delete_notification(db, notification_id):
        return {"message": "通知已删除"}
    raise HTTPException(status_code=400, detail="删除失败")

@router.patch("/batch/read")
def batch_mark_as_read(
    notification_ids: List[int],
    db: Session = Depends(get_db),
    current_user = Depends(get_current_active_user)
):
    count = notification_crud.batch_mark_as_read(db, current_user.id, notification_ids)
    return {"message": f"已标记 {count} 条通知为已读"}

@router.delete("/batch")
def batch_delete_notifications(
    notification_ids: List[int],
    db: Session = Depends(get_db),
    current_user = Depends(get_current_active_user)
):
    count = notification_crud.batch_delete_notifications(db, current_user.id, notification_ids)
    return {"message": f"已删除 {count} 条通知"}

# 管理员功能
@router.post("/", response_model=NotificationResponse)
def create_notification(
    notification: NotificationCreate,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_admin_user)
):
    db_notification = notification_crud.create_notification(db, notification)
    return db_notification

@router.post("/broadcast")
def broadcast_notification(
    title: str,
    content: str,
    notification_type: str = "system",
    db: Session = Depends(get_db),
    current_user = Depends(get_current_admin_user)
):
    count = notification_crud.broadcast_notification(db, title, content, notification_type)
    return {"message": f"已向 {count} 个用户发送通知"}