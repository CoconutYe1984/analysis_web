from typing import List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import and_, or_

from app.db.models.notification import Notification, NotificationType
from app.schemas.notification import NotificationCreate, NotificationUpdate


def get_notification(db: Session, notification_id: int) -> Optional[Notification]:
    """获取单个通知"""
    return db.query(Notification).filter(Notification.id == notification_id).first()


def get_user_notifications(
    db: Session, 
    user_id: int, 
    skip: int = 0, 
    limit: int = 50,
    filter_type: Optional[str] = None,
    search: Optional[str] = None,
    unread_only: bool = False
) -> List[Notification]:
    """获取用户通知列表"""
    query = db.query(Notification).filter(Notification.user_id == user_id)
    
    if filter_type:
        if filter_type == "unread":
            query = query.filter(Notification.is_read == False)
        elif filter_type == "system":
            query = query.filter(Notification.notification_type == NotificationType.SYSTEM_ANNOUNCEMENT)
        elif filter_type == "task":
            query = query.filter(Notification.notification_type.in_([NotificationType.TASK_COMPLETED, NotificationType.TASK_FAILED]))
    
    if search:
        query = query.filter(
            or_(
                Notification.title.contains(search),
                Notification.content.contains(search)
            )
        )
    
    if unread_only:
        query = query.filter(Notification.is_read == False)
    
    return query.order_by(Notification.created_at.desc()).offset(skip).limit(limit).all()


def get_notification_stats(db: Session, user_id: int) -> dict:
    """获取通知统计"""
    total = db.query(Notification).filter(Notification.user_id == user_id).count()
    unread = db.query(Notification).filter(
        and_(Notification.user_id == user_id, Notification.is_read == False)
    ).count()
    system = db.query(Notification).filter(
        and_(Notification.user_id == user_id, Notification.notification_type == NotificationType.SYSTEM_ANNOUNCEMENT)
    ).count()
    task = db.query(Notification).filter(
        and_(Notification.user_id == user_id, Notification.notification_type.in_([NotificationType.TASK_COMPLETED, NotificationType.TASK_FAILED]))
    ).count()
    
    return {
        "total": total,
        "unread": unread,
        "system": system,
        "task": task
    }


def get_unread_count(db: Session, user_id: int) -> int:
    """获取未读通知数量"""
    return db.query(Notification).filter(
        and_(Notification.user_id == user_id, Notification.is_read == False)
    ).count()


def create_notification(db: Session, notification: NotificationCreate) -> Notification:
    """创建通知"""
    db_notification = Notification(**notification.dict())
    db.add(db_notification)
    db.commit()
    db.refresh(db_notification)
    return db_notification


def mark_as_read(db: Session, notification_id: int) -> bool:
    """标记通知为已读"""
    notification = get_notification(db, notification_id)
    if notification:
        notification.is_read = True
        db.commit()
        return True
    return False


def mark_all_as_read(db: Session, user_id: int) -> int:
    """标记用户所有通知为已读"""
    updated = db.query(Notification).filter(
        and_(Notification.user_id == user_id, Notification.is_read == False)
    ).update({"is_read": True})
    db.commit()
    return updated


def delete_notification(db: Session, notification_id: int) -> bool:
    """删除通知"""
    notification = get_notification(db, notification_id)
    if notification:
        db.delete(notification)
        db.commit()
        return True
    return False


def batch_mark_as_read(db: Session, user_id: int, notification_ids: List[int]) -> int:
    """批量标记为已读"""
    updated = db.query(Notification).filter(
        and_(
            Notification.user_id == user_id,
            Notification.id.in_(notification_ids),
            Notification.is_read == False
        )
    ).update({"is_read": True}, synchronize_session=False)
    db.commit()
    return updated


def batch_delete_notifications(db: Session, user_id: int, notification_ids: List[int]) -> int:
    """批量删除通知"""
    deleted = db.query(Notification).filter(
        and_(
            Notification.user_id == user_id,
            Notification.id.in_(notification_ids)
        )
    ).delete(synchronize_session=False)
    db.commit()
    return deleted


def broadcast_notification(db: Session, title: str, content: str, notification_type: str = "system") -> int:
    """广播通知给所有用户"""
    from app.db.models.user import User
    
    users = db.query(User).filter(User.is_active == True).all()
    count = 0
    
    # 映射字符串到枚举值
    type_mapping = {
        "system": NotificationType.SYSTEM_ANNOUNCEMENT,
        "task_completed": NotificationType.TASK_COMPLETED,
        "task_failed": NotificationType.TASK_FAILED,
        "user_message": NotificationType.USER_MESSAGE
    }
    
    notification_type_enum = type_mapping.get(notification_type, NotificationType.USER_MESSAGE)
    
    for user in users:
        notification = Notification(
            user_id=user.id,
            title=title,
            content=content,
            notification_type=notification_type_enum
        )
        db.add(notification)
        count += 1
    
    db.commit()
    return count


def create_task_notification(
    db: Session, 
    user_id: int, 
    task_type: str, 
    task_id: int, 
    status: str,
    task_name: str = None
) -> Notification:
    """创建任务相关通知"""
    title_map = {
        "completed": f"{task_type}任务完成",
        "failed": f"{task_type}任务失败",
        "started": f"{task_type}任务开始"
    }
    
    title = title_map.get(status, f"{task_type}任务状态更新")
    content = f"任务 {task_name or task_id} 状态已更新为: {status}"
    
    notification = Notification(
        user_id=user_id,
        title=title,
        content=content,
        type=f"task_{status}",
        action_url=f"/tasks/{task_id}?type={task_type}"
    )
    
    db.add(notification)
    db.commit()
    db.refresh(notification)
    return notification