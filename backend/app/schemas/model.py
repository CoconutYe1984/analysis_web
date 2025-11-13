from datetime import datetime
from enum import Enum
from typing import Optional, List, Dict, Any

from pydantic import BaseModel, ConfigDict

class TaskStatusEnum(str, Enum):
    PENDING = "pending"
    RUNNING = "running"
    COMPLETED = "completed"
    FAILED = "failed"
    CANCELLED = "cancelled"

class AlgorithmTypeEnum(str, Enum):
    RANDOM_FOREST = "random_forest"
    LOGISTIC_REGRESSION = "logistic_regression"
    SVM = "svm"
    NEURAL_NETWORK = "neural_network"
    XGB = "xgboost"

class ModelBase(BaseModel):
    name: str
    description: Optional[str] = None
    algorithm: AlgorithmTypeEnum

class ModelCreate(ModelBase):
    pass

class ModelUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None

class ModelResponse(ModelBase):
    id: int
    model_path: Optional[str] = None
    model_size: Optional[int] = None
    accuracy: Optional[float] = None
    precision: Optional[float] = None
    recall: Optional[float] = None
    f1_score: Optional[float] = None
    metrics: Optional[Dict[str, Any]] = None
    training_params: Optional[Dict[str, Any]] = None
    cross_validation_folds: int = 5
    owner_id: int
    training_task_id: Optional[int] = None
    created_at: datetime
    updated_at: Optional[datetime] = None
    
    model_config = ConfigDict(from_attributes=True, protected_namespaces=())

class TrainingTaskCreate(BaseModel):
    name: str
    dataset_ids: List[int]
    phenotype_dataset_id: int
    algorithm: AlgorithmTypeEnum
    parameters: Optional[Dict[str, Any]] = {}
    cross_validation_folds: int = 5

class TrainingTaskResponse(BaseModel):
    id: int
    name: str
    status: TaskStatusEnum
    dataset_ids: List[int]
    phenotype_dataset_id: int
    algorithm: AlgorithmTypeEnum
    parameters: Dict[str, Any]
    celery_task_id: Optional[str] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    error_message: Optional[str] = None
    logs: Optional[str] = None
    owner_id: int
    created_at: datetime
    
    # 关联的模型信息
    model: Optional[ModelResponse] = None
    
    model_config = ConfigDict(from_attributes=True)

class TrainingTaskUpdate(BaseModel):
    status: Optional[TaskStatusEnum] = None
    error_message: Optional[str] = None
    logs: Optional[str] = None

class ModelListResponse(BaseModel):
    models: List[ModelResponse]
    total: int
    page: int
    size: int

class TaskListResponse(BaseModel):
    tasks: List[TrainingTaskResponse]
    total: int
    page: int
    size: int