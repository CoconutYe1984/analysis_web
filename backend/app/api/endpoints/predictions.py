from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks, Query
from sqlalchemy.orm import Session
from typing import List, Optional

from app.db.database import get_db
from app.schemas.prediction import (
    PredictionResponse, PredictionListResponse,
    PredictionTaskCreate, PredictionTaskResponse, PredictionTaskListResponse,
    TaskStatusEnum
)
from app.crud import prediction as prediction_crud, model as model_crud, dataset as dataset_crud
from app.api.dependencies import get_current_active_user
from app.db.models.user import User
from app.services.tasks import predict_model_task

router = APIRouter()

# 预测任务端点（放在前面避免路由冲突）
@router.post("/tasks", response_model=PredictionTaskResponse)
def create_prediction_task(
    task_data: PredictionTaskCreate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """创建预测任务"""
    # 验证模型存在性
    model = model_crud.get_model(db, task_data.model_id, current_user.id)
    if not model:
        raise HTTPException(status_code=400, detail="模型不存在")
    
    # 验证输入数据集
    input_dataset = dataset_crud.get_dataset(db, task_data.input_dataset_id, current_user.id)
    if not input_dataset:
        raise HTTPException(status_code=400, detail="输入数据集不存在")
    if input_dataset.dataset_type != "sequence":
        raise HTTPException(status_code=400, detail="输入数据集必须是测序数据")
    
    # 创建预测任务
    task = prediction_crud.create_prediction_task(db, task_data, current_user.id)
    
    # 启动异步预测任务
    background_tasks.add_task(predict_model_task.delay, task.id, current_user.id)
    
    return task

@router.get("/tasks", response_model=PredictionTaskListResponse)
def get_prediction_tasks(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    status: Optional[str] = Query(None, description="任务状态: pending, running, completed, failed, cancelled"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """获取预测任务列表"""
    import logging
    logger = logging.getLogger(__name__)
    
    from app.db.models.model import TaskStatus
    
    status_enum = None
    if status is not None:
        valid_statuses = ['pending', 'running', 'completed', 'failed', 'cancelled']
        normalized_status = status.lower()
        if normalized_status not in valid_statuses:
            raise HTTPException(status_code=400, detail=f"无效的任务状态: {status}。支持的状态: {', '.join(valid_statuses)}")
        status_mapping = {
            'pending': TaskStatus.PENDING,
            'running': TaskStatus.RUNNING,
            'completed': TaskStatus.COMPLETED,
            'failed': TaskStatus.FAILED,
            'cancelled': TaskStatus.CANCELLED
        }
        status_enum = status_mapping[normalized_status]
        logger.info(f"查询预测任务 - user_id: {current_user.id}, status: {normalized_status}")
    
    tasks = prediction_crud.get_prediction_tasks(
        db, current_user.id, skip, limit, status_enum
    )
    total = prediction_crud.get_prediction_tasks_count(
        db, current_user.id, status_enum
    )
    
    return PredictionTaskListResponse(
        tasks=tasks,
        total=total,
        page=skip // limit + 1,
        size=limit
    )

@router.get("/tasks/{task_id}", response_model=PredictionTaskResponse)
def get_prediction_task(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """获取预测任务详情"""
    task = prediction_crud.get_prediction_task(db, task_id, current_user.id)
    if not task:
        raise HTTPException(status_code=404, detail="预测任务不存在")
    return task

@router.post("/tasks/{task_id}/cancel")
def cancel_prediction_task(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """取消预测任务"""
    success = prediction_crud.cancel_prediction_task(db, task_id, current_user.id)
    if not success:
        raise HTTPException(status_code=400, detail="无法取消该任务")
    
    return {"message": "预测任务已取消"}

# 预测结果管理端点
@router.get("/", response_model=PredictionListResponse)
def get_predictions(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    search: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """获取预测结果列表"""
    predictions = prediction_crud.get_predictions(
        db, current_user.id, skip, limit, search
    )
    total = prediction_crud.get_predictions_count(
        db, current_user.id, search
    )
    
    return PredictionListResponse(
        predictions=predictions,
        total=total,
        page=skip // limit + 1,
        size=limit
    )

@router.get("/{prediction_id}", response_model=PredictionResponse)
def get_prediction(
    prediction_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """获取预测结果详情"""
    prediction = prediction_crud.get_prediction(db, prediction_id, current_user.id)
    if not prediction:
        raise HTTPException(status_code=404, detail="预测结果不存在")
    return prediction

@router.delete("/{prediction_id}")
def delete_prediction(
    prediction_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """删除预测结果"""
    # 获取预测结果信息用于删除文件
    prediction = prediction_crud.get_prediction(db, prediction_id, current_user.id)
    if not prediction:
        raise HTTPException(status_code=404, detail="预测结果不存在")
    
    # 删除结果文件
    if prediction.result_path:
        from app.services.file_storage import file_storage_service
        file_storage_service.delete_file(prediction.result_path)
    
    # 删除数据库记录
    success = prediction_crud.delete_prediction(db, prediction_id, current_user.id)
    if not success:
        raise HTTPException(status_code=404, detail="预测结果不存在")
    
    return {"message": "预测结果删除成功"}