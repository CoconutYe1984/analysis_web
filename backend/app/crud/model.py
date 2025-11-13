from sqlalchemy.orm import Session
from sqlalchemy import and_, or_
from typing import List, Optional
from app.db.models.model import Model, TrainingTask, AlgorithmType, TaskStatus
from app.schemas.model import TrainingTaskCreate, TrainingTaskUpdate, ModelUpdate
from datetime import datetime

def get_model(db: Session, model_id: int, user_id: int) -> Optional[Model]:
    return db.query(Model).filter(
        and_(Model.id == model_id, Model.owner_id == user_id)
    ).first()

def get_models(
    db: Session, 
    user_id: int, 
    skip: int = 0, 
    limit: int = 100,
    algorithm: Optional[AlgorithmType] = None,
    search: Optional[str] = None
) -> List[Model]:
    import logging
    logger = logging.getLogger(__name__)
    
    query = db.query(Model).filter(Model.owner_id == user_id)
    
    if algorithm:
        # 使用枚举值进行比较，确保类型匹配
        logger.info(f"过滤算法类型: {algorithm.value if hasattr(algorithm, 'value') else algorithm}")
        query = query.filter(Model.algorithm == algorithm)
    
    if search:
        query = query.filter(
            or_(
                Model.name.contains(search),
                Model.description.contains(search)
            )
        )
    
    result = query.offset(skip).limit(limit).all()
    logger.info(f"查询到 {len(result)} 个模型")
    return result

def get_models_count(
    db: Session, 
    user_id: int,
    algorithm: Optional[AlgorithmType] = None,
    search: Optional[str] = None
) -> int:
    import logging
    logger = logging.getLogger(__name__)
    
    query = db.query(Model).filter(Model.owner_id == user_id)
    
    if algorithm:
        # 使用枚举值进行比较，确保类型匹配
        logger.info(f"统计算法类型: {algorithm.value if hasattr(algorithm, 'value') else algorithm}")
        query = query.filter(Model.algorithm == algorithm)
    
    if search:
        query = query.filter(
            or_(
                Model.name.contains(search),
                Model.description.contains(search)
            )
        )
    
    count = query.count()
    logger.info(f"模型总数: {count}")
    return count

def update_model(db: Session, model_id: int, user_id: int, model_update: ModelUpdate) -> Optional[Model]:
    db_model = db.query(Model).filter(
        and_(Model.id == model_id, Model.owner_id == user_id)
    ).first()
    
    if db_model:
        update_data = model_update.dict(exclude_unset=True)
        for field, value in update_data.items():
            setattr(db_model, field, value)
        db.commit()
        db.refresh(db_model)
    
    return db_model

def delete_model(db: Session, model_id: int, user_id: int) -> bool:
    db_model = db.query(Model).filter(
        and_(Model.id == model_id, Model.owner_id == user_id)
    ).first()
    
    if db_model:
        db.delete(db_model)
        db.commit()
        return True
    
    return False

def create_training_task(db: Session, task: TrainingTaskCreate, user_id: int) -> TrainingTask:
    db_task = TrainingTask(
        name=task.name,
        dataset_ids=task.dataset_ids,
        phenotype_dataset_id=task.phenotype_dataset_id,
        algorithm=task.algorithm,
        parameters=task.parameters,
        owner_id=user_id
    )
    db.add(db_task)
    db.commit()
    db.refresh(db_task)
    return db_task

def get_training_task(db: Session, task_id: int, user_id: int) -> Optional[TrainingTask]:
    return db.query(TrainingTask).filter(
        and_(TrainingTask.id == task_id, TrainingTask.owner_id == user_id)
    ).first()

def get_training_tasks(
    db: Session, 
    user_id: int, 
    skip: int = 0, 
    limit: int = 100,
    status: Optional[TaskStatus] = None
) -> List[TrainingTask]:
    query = db.query(TrainingTask).filter(TrainingTask.owner_id == user_id)
    
    if status:
        query = query.filter(TrainingTask.status == status)
    
    return query.order_by(TrainingTask.created_at.desc()).offset(skip).limit(limit).all()

def get_training_tasks_count(
    db: Session, 
    user_id: int,
    status: Optional[TaskStatus] = None
) -> int:
    query = db.query(TrainingTask).filter(TrainingTask.owner_id == user_id)
    
    if status:
        query = query.filter(TrainingTask.status == status)
    
    return query.count()

def update_training_task_status(
    db: Session, 
    task_id: int, 
    status: str, 
    celery_task_id: str = None,
    error_message: str = None,
    logs: str = None
) -> Optional[TrainingTask]:
    db_task = db.query(TrainingTask).filter(TrainingTask.id == task_id).first()
    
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

def create_model_from_training(db: Session, model_data: dict) -> Model:
    """从训练任务结果创建模型"""
    db_model = Model(**model_data)
    db.add(db_model)
    db.commit()
    db.refresh(db_model)
    return db_model

def cancel_training_task(db: Session, task_id: int, user_id: int) -> bool:
    """取消训练任务"""
    db_task = db.query(TrainingTask).filter(
        and_(TrainingTask.id == task_id, TrainingTask.owner_id == user_id)
    ).first()
    
    if db_task and db_task.status in [TaskStatus.PENDING, TaskStatus.RUNNING]:
        db_task.status = TaskStatus.CANCELLED
        db_task.completed_at = datetime.utcnow()
        db.commit()
        
        # 这里应该取消Celery任务
        if db_task.celery_task_id:
            from app.core.celery_app import celery_app
            celery_app.control.revoke(db_task.celery_task_id, terminate=True)
        
        return True
    
    return False