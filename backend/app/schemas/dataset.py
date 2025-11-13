from datetime import datetime
from enum import Enum
from typing import Optional, List, Dict, Any

from pydantic import BaseModel, ConfigDict

class DatasetTypeEnum(str, Enum):
    SEQUENCE = "sequence"
    PHENOTYPE = "phenotype"

class DatasetBase(BaseModel):
    name: str
    description: Optional[str] = None
    dataset_type: str

class DatasetCreate(DatasetBase):
    file_path: Optional[str] = None  # OSS路径，如果不是文件上传
    
class DatasetUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None

class DatasetResponse(DatasetBase):
    id: int
    file_name: str
    file_size: Optional[int] = None
    file_format: Optional[str] = None
    sample_count: Optional[int] = None
    extra_metadata: Optional[Dict[str, Any]] = None
    owner_id: int
    created_at: datetime
    updated_at: Optional[datetime] = None
    
    model_config = ConfigDict(from_attributes=True)

class DatasetListResponse(BaseModel):
    datasets: List[DatasetResponse]
    total: int
    page: int
    size: int

class PhenotypeDataCreate(BaseModel):
    dataset_id: int
    sample_id: str
    trait_name: str
    trait_value: str

class PhenotypeDataResponse(BaseModel):
    id: int
    dataset_id: int
    sample_id: str
    trait_name: str
    trait_value: str
    
    model_config = ConfigDict(from_attributes=True)

class FileUploadResponse(BaseModel):
    filename: str
    file_path: str
    file_size: int
    upload_id: str