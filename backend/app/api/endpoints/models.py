from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks, Query
from sqlalchemy.orm import Session
from typing import List, Optional

from app.db.database import get_db
from app.schemas.model import (
    ModelResponse, ModelUpdate, ModelListResponse,
    TrainingTaskCreate, TrainingTaskResponse, TaskListResponse,
    AlgorithmTypeEnum, TaskStatusEnum
)
from app.crud import model as model_crud, dataset as dataset_crud
from app.api.dependencies import get_current_active_user
from app.db.models.user import User
from app.services.tasks import train_model_task

router = APIRouter()

# 训练任务端点（放在前面避免路由冲突）
@router.post("/training-tasks", response_model=TrainingTaskResponse)
def create_training_task(
    task_data: TrainingTaskCreate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """创建训练任务"""
    # 验证数据集存在性
    for dataset_id in task_data.dataset_ids:
        dataset = dataset_crud.get_dataset(db, dataset_id, current_user.id)
        if not dataset:
            raise HTTPException(status_code=400, detail=f"数据集 {dataset_id} 不存在")
        if dataset.dataset_type != "sequence":
            raise HTTPException(status_code=400, detail=f"数据集 {dataset_id} 不是测序数据")
    
    # 验证表型数据集
    phenotype_dataset = dataset_crud.get_dataset(db, task_data.phenotype_dataset_id, current_user.id)
    if not phenotype_dataset:
        raise HTTPException(status_code=400, detail="表型数据集不存在")
    if phenotype_dataset.dataset_type != "phenotype":
        raise HTTPException(status_code=400, detail="表型数据集类型错误")
    
    # 创建训练任务
    task = model_crud.create_training_task(db, task_data, current_user.id)
    
    # 启动异步训练任务
    background_tasks.add_task(train_model_task.delay, task.id, current_user.id)
    
    return task

@router.get("/training-tasks", response_model=TaskListResponse)
def get_training_tasks(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    status: Optional[TaskStatusEnum] = Query(None),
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
    
    return TaskListResponse(
        tasks=tasks,
        total=total,
        page=skip // limit + 1,
        size=limit
    )

@router.get("/training-tasks/{task_id}", response_model=TrainingTaskResponse)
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

@router.post("/training-tasks/{task_id}/cancel")
def cancel_training_task(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """取消训练任务"""
    success = model_crud.cancel_training_task(db, task_id, current_user.id)
    if not success:
        raise HTTPException(status_code=400, detail="无法取消该任务")
    
    return {"message": "训练任务已取消"}

# 模型管理端点
@router.get("/", response_model=ModelListResponse)
def get_models(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    algorithm: Optional[str] = Query(None, description="算法类型: random_forest, logistic_regression, svm, neural_network, xgboost"),
    search: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """获取模型列表"""
    import logging
    logger = logging.getLogger(__name__)
    
    # 将字符串参数转换为数据库枚举类型
    algorithm_enum = None
    if algorithm is not None:
        try:
            # 验证算法类型是否有效
            valid_algorithms = ['random_forest', 'logistic_regression', 'svm', 'neural_network', 'xgboost']
            normalized_algorithm = algorithm.lower()
            if normalized_algorithm not in valid_algorithms:
                raise HTTPException(status_code=400, detail=f"无效的算法类型: {algorithm}。支持的类型: {', '.join(valid_algorithms)}")
            
            # 转换为数据库枚举类型
            from app.db.models.model import AlgorithmType
            algorithm_mapping = {
                'random_forest': AlgorithmType.RANDOM_FOREST,
                'logistic_regression': AlgorithmType.LOGISTIC_REGRESSION,
                'svm': AlgorithmType.SVM,
                'neural_network': AlgorithmType.NEURAL_NETWORK,
                'xgboost': AlgorithmType.XGB
            }
            algorithm_enum = algorithm_mapping[normalized_algorithm]
            logger.info(f"查询模型 - user_id: {current_user.id}, algorithm: {normalized_algorithm}, skip: {skip}, limit: {limit}")
        except KeyError:
            raise HTTPException(status_code=400, detail=f"无效的算法类型: {algorithm}")
    
    models = model_crud.get_models(
        db, current_user.id, skip, limit, algorithm_enum, search
    )
    total = model_crud.get_models_count(
        db, current_user.id, algorithm_enum, search
    )
    
    logger.info(f"查询结果 - 找到 {len(models)} 个模型，总数: {total}")
    
    return ModelListResponse(
        models=models,
        total=total,
        page=skip // limit + 1,
        size=limit
    )

@router.get("/{model_id}", response_model=ModelResponse)
def get_model(
    model_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """获取模型详情"""
    model = model_crud.get_model(db, model_id, current_user.id)
    if not model:
        raise HTTPException(status_code=404, detail="模型不存在")
    return model

@router.put("/{model_id}", response_model=ModelResponse)
def update_model(
    model_id: int,
    model_update: ModelUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """更新模型信息"""
    model = model_crud.update_model(db, model_id, current_user.id, model_update)
    if not model:
        raise HTTPException(status_code=404, detail="模型不存在")
    return model

@router.delete("/{model_id}")
def delete_model(
    model_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """删除模型"""
    # 获取模型信息用于删除文件
    model = model_crud.get_model(db, model_id, current_user.id)
    if not model:
        raise HTTPException(status_code=404, detail="模型不存在")
    
    # 删除模型文件
    if model.model_path:
        from app.services.file_storage import file_storage_service
        file_storage_service.delete_file(model.model_path)
    
    # 删除数据库记录
    success = model_crud.delete_model(db, model_id, current_user.id)
    if not success:
        raise HTTPException(status_code=404, detail="模型不存在")
    
    return {"message": "模型删除成功"}