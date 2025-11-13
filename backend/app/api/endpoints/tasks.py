from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional, Union

from app.db.database import get_db
from app.schemas.model import TrainingTaskResponse, TaskStatusEnum as ModelTaskStatus
from app.schemas.prediction import PredictionTaskResponse, TaskStatusEnum as PredictionTaskStatus
from app.crud import model as model_crud, prediction as prediction_crud
from app.api.dependencies import get_current_active_user
from app.db.models.user import User

router = APIRouter()

@router.get("/")
def get_all_tasks(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    task_type: Optional[str] = Query(None),  # "training" 或 "prediction"
    status: Optional[str] = Query(None, description="任务状态: pending, running, completed, failed, cancelled"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """获取所有任务列表（训练+预测）"""
    import logging
    logger = logging.getLogger(__name__)
    
    # 将字符串参数转换为数据库枚举类型
    from app.db.models.model import TaskStatus
    
    task_status_enum = None
    if status is not None:
        try:
            # 验证状态值是否有效
            valid_statuses = ['pending', 'running', 'completed', 'failed', 'cancelled']
            normalized_status = status.lower()
            if normalized_status not in valid_statuses:
                raise HTTPException(status_code=400, detail=f"无效的任务状态: {status}。支持的状态: {', '.join(valid_statuses)}")
            
            # 转换为数据库枚举类型
            status_mapping = {
                'pending': TaskStatus.PENDING,
                'running': TaskStatus.RUNNING,
                'completed': TaskStatus.COMPLETED,
                'failed': TaskStatus.FAILED,
                'cancelled': TaskStatus.CANCELLED
            }
            task_status_enum = status_mapping[normalized_status]
            logger.info(f"查询任务 - user_id: {current_user.id}, task_type: {task_type}, status: {normalized_status}")
        except KeyError:
            raise HTTPException(status_code=400, detail=f"无效的任务状态: {status}")
    
    result = {
        "training_tasks": [],
        "prediction_tasks": [],
        "total": 0,
        "page": skip // limit + 1,
        "size": limit
    }
    
    if task_type is None or task_type == "training":
        # 获取训练任务
        training_tasks = model_crud.get_training_tasks(
            db, current_user.id, 0, limit if task_type == "training" else limit // 2, task_status_enum
        )
        training_count = model_crud.get_training_tasks_count(
            db, current_user.id, task_status_enum
        )
        result["training_tasks"] = training_tasks
        result["total"] += training_count
    
    if task_type is None or task_type == "prediction":
        # 获取预测任务
        prediction_tasks = prediction_crud.get_prediction_tasks(
            db, current_user.id, 0, limit if task_type == "prediction" else limit // 2, task_status_enum
        )
        prediction_count = prediction_crud.get_prediction_tasks_count(
            db, current_user.id, task_status_enum
        )
        result["prediction_tasks"] = prediction_tasks
        result["total"] += prediction_count
    
    logger.info(f"查询结果 - 训练任务: {len(result['training_tasks'])}, 预测任务: {len(result['prediction_tasks'])}, 总数: {result['total']}")
    
    return result

@router.get("/training")
def get_training_tasks(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    status: Optional[ModelTaskStatus] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """获取训练任务列表"""
    tasks = model_crud.get_training_tasks(
        db, current_user.id, skip, limit, status
    )
    total = model_crud.get_training_tasks_count(
        db, current_user.id, status
    )
    
    return {
        "tasks": tasks,
        "total": total,
        "page": skip // limit + 1,
        "size": limit
    }

@router.get("/prediction")
def get_prediction_tasks(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    status: Optional[PredictionTaskStatus] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """获取预测任务列表"""
    tasks = prediction_crud.get_prediction_tasks(
        db, current_user.id, skip, limit, status
    )
    total = prediction_crud.get_prediction_tasks_count(
        db, current_user.id, status
    )
    
    return {
        "tasks": tasks,
        "total": total,
        "page": skip // limit + 1,
        "size": limit
    }

@router.get("/training/{task_id}")
def get_training_task(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """获取训练任务详情"""
    task = model_crud.get_training_task(db, task_id, current_user.id)
    if not task:
        raise HTTPException(status_code=404, detail="训练任务不存在")
    return task

@router.get("/prediction/{task_id}")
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

@router.post("/training/{task_id}/cancel")
def cancel_training_task(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """取消训练任务"""
    success = model_crud.cancel_training_task(db, task_id, current_user.id)
    if not success:
        raise HTTPException(status_code=400, detail="无法取消该任务")
    
    return {"message": "训练任务已取消", "task_type": "training"}

@router.post("/prediction/{task_id}/cancel")
def cancel_prediction_task(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """取消预测任务"""
    success = prediction_crud.cancel_prediction_task(db, task_id, current_user.id)
    if not success:
        raise HTTPException(status_code=400, detail="无法取消该任务")
    
    return {"message": "预测任务已取消", "task_type": "prediction"}

@router.get("/stats")
def get_task_statistics(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """获取任务统计信息"""
    # 训练任务统计
    training_total = model_crud.get_training_tasks_count(db, current_user.id)
    training_running = model_crud.get_training_tasks_count(
        db, current_user.id, ModelTaskStatus.RUNNING
    )
    training_completed = model_crud.get_training_tasks_count(
        db, current_user.id, ModelTaskStatus.COMPLETED
    )
    training_failed = model_crud.get_training_tasks_count(
        db, current_user.id, ModelTaskStatus.FAILED
    )
    
    # 预测任务统计
    prediction_total = prediction_crud.get_prediction_tasks_count(db, current_user.id)
    prediction_running = prediction_crud.get_prediction_tasks_count(
        db, current_user.id, PredictionTaskStatus.RUNNING
    )
    prediction_completed = prediction_crud.get_prediction_tasks_count(
        db, current_user.id, PredictionTaskStatus.COMPLETED
    )
    prediction_failed = prediction_crud.get_prediction_tasks_count(
        db, current_user.id, PredictionTaskStatus.FAILED
    )
    
    return {
        "training_tasks": {
            "total": training_total,
            "running": training_running,
            "completed": training_completed,
            "failed": training_failed
        },
        "prediction_tasks": {
            "total": prediction_total,
            "running": prediction_running,
            "completed": prediction_completed,
            "failed": prediction_failed
        },
        "summary": {
            "total_tasks": training_total + prediction_total,
            "running_tasks": training_running + prediction_running,
            "completed_tasks": training_completed + prediction_completed,
            "failed_tasks": training_failed + prediction_failed
        }
    }

# 通用任务操作端点
@router.get("/{task_id}")
def get_task_detail(
    task_id: int,
    task_type: str = Query(..., regex="^(training|prediction)$"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """获取任务详情（通用）"""
    if task_type == "training":
        task = model_crud.get_training_task(db, task_id, current_user.id)
    else:
        task = prediction_crud.get_prediction_task(db, task_id, current_user.id)
    
    if not task:
        raise HTTPException(status_code=404, detail="任务不存在")
    
    # 添加额外的任务详情
    return {
        **task.__dict__,
        "task_type": task_type,
        "execution_time": getattr(task, 'execution_time', 0),
        "steps": getattr(task, 'steps', []),
        "error_message": getattr(task, 'error_message', None)
    }

@router.get("/{task_id}/logs")
def get_task_logs(
    task_id: int,
    task_type: str = Query(..., regex="^(training|prediction)$"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """获取任务日志"""
    if task_type == "training":
        logs = model_crud.get_training_task_logs(db, task_id, current_user.id)
    else:
        logs = prediction_crud.get_prediction_task_logs(db, task_id, current_user.id)
    
    if logs is None:
        raise HTTPException(status_code=404, detail="任务不存在或无权限访问")
    
    return logs

@router.get("/{task_id}/logs/download")
def download_task_logs(
    task_id: int,
    task_type: str = Query(..., regex="^(training|prediction)$"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """下载任务日志"""
    from fastapi.responses import Response
    
    if task_type == "training":
        logs = model_crud.get_training_task_logs(db, task_id, current_user.id)
    else:
        logs = prediction_crud.get_prediction_task_logs(db, task_id, current_user.id)
    
    if logs is None:
        raise HTTPException(status_code=404, detail="任务不存在或无权限访问")
    
    # 格式化日志为文本
    log_text = "\n".join([f"[{log['timestamp']}] {log['message']}" for log in logs])
    
    return Response(
        content=log_text,
        media_type="text/plain",
        headers={"Content-Disposition": f"attachment; filename=task_{task_id}_logs.txt"}
    )

@router.post("/{task_id}/retry")
def retry_task(
    task_id: int,
    task_type: str = Query(..., regex="^(training|prediction)$"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """重试任务"""
    if task_type == "training":
        success = model_crud.retry_training_task(db, task_id, current_user.id)
    else:
        success = prediction_crud.retry_prediction_task(db, task_id, current_user.id)
    
    if not success:
        raise HTTPException(status_code=400, detail="无法重试该任务")
    
    return {"message": f"{task_type}任务重试已启动"}

@router.post("/{task_id}/cancel")
def cancel_task(
    task_id: int,
    task_type: str = Query(..., regex="^(training|prediction)$"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """取消任务（通用）"""
    if task_type == "training":
        success = model_crud.cancel_training_task(db, task_id, current_user.id)
    else:
        success = prediction_crud.cancel_prediction_task(db, task_id, current_user.id)
    
    if not success:
        raise HTTPException(status_code=400, detail="无法取消该任务")
    
    return {"message": f"{task_type}任务已取消"}

@router.delete("/{task_id}")
def delete_task(
    task_id: int,
    task_type: str = Query(..., regex="^(training|prediction)$"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """删除任务"""
    if task_type == "training":
        success = model_crud.delete_training_task(db, task_id, current_user.id)
    else:
        success = prediction_crud.delete_prediction_task(db, task_id, current_user.id)
    
    if not success:
        raise HTTPException(status_code=404, detail="任务不存在或无权限删除")
    
    return {"message": f"{task_type}任务已删除"}

@router.post("/batch/cancel")
def batch_cancel_tasks(
    task_ids: List[int],
    task_type: str = Query(..., regex="^(training|prediction)$"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """批量取消任务"""
    if task_type == "training":
        count = model_crud.batch_cancel_training_tasks(db, task_ids, current_user.id)
    else:
        count = prediction_crud.batch_cancel_prediction_tasks(db, task_ids, current_user.id)
    
    return {"message": f"已取消 {count} 个{task_type}任务"}

@router.post("/batch/delete")
def batch_delete_tasks(
    task_ids: List[int],
    task_type: str = Query(..., regex="^(training|prediction)$"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """批量删除任务"""
    if task_type == "training":
        count = model_crud.batch_delete_training_tasks(db, task_ids, current_user.id)
    else:
        count = prediction_crud.batch_delete_prediction_tasks(db, task_ids, current_user.id)
    
    return {"message": f"已删除 {count} 个{task_type}任务"}