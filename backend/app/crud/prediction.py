from sqlalchemy.orm import Session
from sqlalchemy import and_, or_
from typing import List, Optional
from app.db.models.prediction import Prediction, PredictionTask
from app.db.models.model import TaskStatus
from app.schemas.prediction import PredictionTaskCreate
from datetime import datetime

def get_prediction(db: Session, prediction_id: int, user_id: int) -> Optional[Prediction]:
    return db.query(Prediction).filter(
        and_(Prediction.id == prediction_id, Prediction.owner_id == user_id)
    ).first()

def get_predictions(
    db: Session, 
    user_id: int, 
    skip: int = 0, 
    limit: int = 100,
    search: Optional[str] = None
) -> List[Prediction]:
    query = db.query(Prediction).filter(Prediction.owner_id == user_id)
    
    if search:
        query = query.filter(
            Prediction.name.contains(search)
        )
    
    return query.order_by(Prediction.created_at.desc()).offset(skip).limit(limit).all()

def get_predictions_count(
    db: Session, 
    user_id: int,
    search: Optional[str] = None
) -> int:
    query = db.query(Prediction).filter(Prediction.owner_id == user_id)
    
    if search:
        query = query.filter(
            Prediction.name.contains(search)
        )
    
    return query.count()

def delete_prediction(db: Session, prediction_id: int, user_id: int) -> bool:
    db_prediction = db.query(Prediction).filter(
        and_(Prediction.id == prediction_id, Prediction.owner_id == user_id)
    ).first()
    
    if db_prediction:
        db.delete(db_prediction)
        db.commit()
        return True
    
    return False

def create_prediction_task(db: Session, task: PredictionTaskCreate, user_id: int) -> PredictionTask:
    db_task = PredictionTask(
        name=task.name,
        model_id=task.model_id,
        input_dataset_id=task.input_dataset_id,
        parameters=task.parameters,
        owner_id=user_id
    )
    db.add(db_task)
    db.commit()
    db.refresh(db_task)
    return db_task

def get_prediction_task(db: Session, task_id: int, user_id: int) -> Optional[PredictionTask]:
    return db.query(PredictionTask).filter(
        and_(PredictionTask.id == task_id, PredictionTask.owner_id == user_id)
    ).first()

def get_prediction_tasks(
    db: Session, 
    user_id: int, 
    skip: int = 0, 
    limit: int = 100,
    status: Optional[TaskStatus] = None
) -> List[PredictionTask]:
    import logging
    logger = logging.getLogger(__name__)
    
    query = db.query(PredictionTask).filter(PredictionTask.owner_id == user_id)
    
    if status:
        logger.info(f"过滤预测任务状态: {status.value if hasattr(status, 'value') else status}")
        query = query.filter(PredictionTask.status == status)
    
    result = query.order_by(PredictionTask.created_at.desc()).offset(skip).limit(limit).all()
    logger.info(f"查询到 {len(result)} 个预测任务")
    return result

def get_prediction_tasks_count(
    db: Session, 
    user_id: int,
    status: Optional[TaskStatus] = None
) -> int:
    import logging
    logger = logging.getLogger(__name__)
    
    query = db.query(PredictionTask).filter(PredictionTask.owner_id == user_id)
    
    if status:
        logger.info(f"统计预测任务状态: {status.value if hasattr(status, 'value') else status}")
        query = query.filter(PredictionTask.status == status)
    
    count = query.count()
    logger.info(f"预测任务总数: {count}")
    return count

def update_prediction_task_status(
    db: Session, 
    task_id: int, 
    status: str, 
    celery_task_id: str = None,
    error_message: str = None,
    logs: str = None
) -> Optional[PredictionTask]:
    db_task = db.query(PredictionTask).filter(PredictionTask.id == task_id).first()
    
    if db_task:
        db_task.status = TaskStatus(status)
        
        if celery_task_id:
            db_task.celery_task_id = celery_task_id
            
        if status == "running" and not db_task.started_at:
            db_task.started_at = datetime.utcnow()
            
        if status in ["completed", "failed", "cancelled"]:
            db_task.completed_at = datetime.utcnow()
            
        if error_message:
            db_task.error_message = error_message
            
        if logs:
            db_task.logs = logs
        
        db.commit()
        db.refresh(db_task)
    
    return db_task

def create_prediction_from_task(db: Session, prediction_data: dict) -> Prediction:
    """从预测任务结果创建预测记录"""
    db_prediction = Prediction(**prediction_data)
    db.add(db_prediction)
    db.commit()
    db.refresh(db_prediction)
    return db_prediction

def cancel_prediction_task(db: Session, task_id: int, user_id: int) -> bool:
    """取消预测任务"""
    db_task = db.query(PredictionTask).filter(
        and_(PredictionTask.id == task_id, PredictionTask.owner_id == user_id)
    ).first()
    
    if db_task and db_task.status in [TaskStatus.PENDING, TaskStatus.RUNNING]:
        db_task.status = TaskStatus.CANCELLED
        db_task.completed_at = datetime.utcnow()
        db.commit()
        
        # 取消Celery任务
        if db_task.celery_task_id:
            from app.core.celery_app import celery_app
            celery_app.control.revoke(db_task.celery_task_id, terminate=True)
        
        return True
    
    return False