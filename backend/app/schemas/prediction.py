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

class PredictionBase(BaseModel):
    name: str

class PredictionCreate(PredictionBase):
    model_id: int
    input_dataset_id: int
    result_path: Optional[str] = None
    results: Optional[List[Dict[str, Any]]] = None
    confidence_scores: Optional[List[float]] = None
    prediction_task_id: Optional[int] = None
    owner_id: int

class PredictionResponse(PredictionBase):
    id: int
    result_path: Optional[str] = None
    results: Optional[List[Dict[str, Any]]] = None
    confidence_scores: Optional[List[float]] = None
    model_id: int
    input_dataset_id: int
    prediction_task_id: Optional[int] = None
    owner_id: int
    created_at: datetime
    
    model_config = ConfigDict(from_attributes=True)

class PredictionTaskCreate(BaseModel):
    name: str
    model_id: int
    input_dataset_id: int
    parameters: Optional[Dict[str, Any]] = {}

class PredictionTaskResponse(BaseModel):
    id: int
    name: str
    status: TaskStatusEnum
    model_id: int
    input_dataset_id: int
    parameters: Dict[str, Any]
    celery_task_id: Optional[str] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    error_message: Optional[str] = None
    logs: Optional[str] = None
    owner_id: int
    created_at: datetime
    
    # 关联的预测结果
    prediction: Optional[PredictionResponse] = None
    
    model_config = ConfigDict(from_attributes=True)

class PredictionListResponse(BaseModel):
    predictions: List[PredictionResponse]
    total: int
    page: int
    size: int

class PredictionTaskListResponse(BaseModel):
    tasks: List[PredictionTaskResponse]
    total: int
    page: int
    size: int