from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Query
from sqlalchemy.orm import Session
from typing import List, Optional
import pandas as pd
from io import StringIO
from enum import Enum

from app.db.database import get_db
from app.schemas.dataset import (
    DatasetCreate, DatasetResponse, DatasetUpdate, DatasetListResponse, 
    DatasetTypeEnum, FileUploadResponse, PhenotypeDataResponse
)
from app.crud import dataset as dataset_crud
from app.api.dependencies import get_current_active_user
from app.services.file_storage import file_storage_service
from app.db.models.user import User

router = APIRouter()

@router.post("/upload/sequence", response_model=DatasetResponse)
async def upload_sequence_data(
    file: UploadFile = File(...),
    name: str = Form(...),
    description: Optional[str] = Form(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """上传测序数据"""
    # 保存文件
    file_info = await file_storage_service.save_file(file, "sequence")
    
    # 验证文件格式
    validation_result = await file_storage_service.validate_sequence_file(file_info["file_path"])
    
    if not validation_result["valid"]:
        # 删除无效文件
        file_storage_service.delete_file(file_info["file_path"])
        raise HTTPException(status_code=400, detail=validation_result["message"])
    
    # 创建数据集记录
    dataset_create = DatasetCreate(
        name=name,
        description=description,
        dataset_type=DatasetTypeEnum.SEQUENCE
    )
    
    file_info.update({
        "sample_count": validation_result["sample_count"]
    })
    
    dataset = dataset_crud.create_dataset(db, dataset_create, current_user.id, file_info)
    
    # 确保返回的 dataset_type 为小写
    dataset_dict = DatasetResponse.model_validate(dataset, from_attributes=True).dict()
    if dataset_dict.get('dataset_type'):
        dataset_dict['dataset_type'] = str(dataset_dict['dataset_type']).lower()
    return DatasetResponse(**dataset_dict)

@router.post("/upload/phenotype", response_model=DatasetResponse)
async def upload_phenotype_data(
    file: UploadFile = File(...),
    name: str = Form(...),
    description: Optional[str] = Form(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """上传表型数据"""
    # 保存文件
    file_info = await file_storage_service.save_file(file, "phenotype")
    
    # 验证文件格式
    validation_result = await file_storage_service.validate_phenotype_file(file_info["file_path"])
    
    if not validation_result["valid"]:
        file_storage_service.delete_file(file_info["file_path"])
        raise HTTPException(status_code=400, detail=validation_result["message"])
    
    # 创建数据集记录
    dataset_create = DatasetCreate(
        name=name,
        description=description,
        dataset_type=DatasetTypeEnum.PHENOTYPE
    )
    
    file_info.update({
        "sample_count": validation_result["sample_count"]
    })
    
    dataset = dataset_crud.create_dataset(db, dataset_create, current_user.id, file_info)
    
    # 解析并存储表型数据
    try:
        import logging
        logger = logging.getLogger(__name__)
        
        # 尝试多种编码方式读取CSV文件
        encodings = ['utf-8', 'utf-8-sig', 'gbk', 'gb18030', 'latin-1']
        df = None
        encoding_used = None
        
        for encoding in encodings:
            try:
                # 尝试不同的分隔符
                for sep in [',', '\t', ';']:
                    try:
                        df = pd.read_csv(file_info["file_path"], encoding=encoding, sep=sep, skipinitialspace=True)
                        if len(df.columns) > 1:  # 确保有多个列
                            encoding_used = encoding
                            logger.info(f"成功使用编码 {encoding} 和分隔符 '{sep}' 读取文件")
                            break
                    except Exception:
                        continue
                if df is not None and encoding_used:
                    break
            except Exception:
                continue
        
        if df is None or df.empty:
            raise ValueError("无法读取CSV文件，请检查文件格式和编码")
        
        # 清理列名（去除前后空格）
        df.columns = df.columns.str.strip()
        
        # 去除空行
        df = df.dropna(subset=['sample_id'])
        
        trait_columns = [col for col in df.columns if col != 'sample_id']
        
        if len(trait_columns) == 0:
            raise ValueError("文件中除了sample_id列外，没有其他表型列")
        
        phenotype_list = []
        for _, row in df.iterrows():
            for trait in trait_columns:
                phenotype_list.append({
                    "sample_id": str(row['sample_id']).strip(),
                    "trait_name": trait.strip(),
                    "trait_value": str(row[trait]) if pd.notna(row[trait]) else ""
                })
        
        # 批量插入表型数据
        dataset_crud.create_phenotype_data_batch(db, dataset.id, phenotype_list)
        logger.info(f"成功插入 {len(phenotype_list)} 条表型数据记录")
        
    except Exception as e:
        import logging
        logger = logging.getLogger(__name__)
        logger.error(f"表型数据解析失败: {str(e)}", exc_info=True)
        # 删除数据集和文件
        dataset_crud.delete_dataset(db, dataset.id, current_user.id)
        file_storage_service.delete_file(file_info["file_path"])
        raise HTTPException(status_code=400, detail=f"表型数据解析失败: {str(e)}")
    
    return dataset

@router.post("/upload/oss", response_model=DatasetResponse)
async def create_dataset_from_oss(
    dataset_data: DatasetCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """从OSS路径创建数据集"""
    if not dataset_data.file_path:
        raise HTTPException(status_code=400, detail="OSS路径不能为空")
    
    # 这里应该验证OSS路径的有效性，暂时跳过
    file_info = {
        "filename": dataset_data.file_path.split('/')[-1],
        "file_path": dataset_data.file_path,
        "file_size": None,
        "file_format": dataset_data.file_path.split('.')[-1] if '.' in dataset_data.file_path else None
    }
    
    dataset = dataset_crud.create_dataset(db, dataset_data, current_user.id, file_info)
    return dataset

@router.get("/", response_model=DatasetListResponse)
def get_datasets(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    dataset_type: Optional[str] = Query(None, description="数据集类型: sequence 或 phenotype"),
    search: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """获取数据集列表"""
    import logging
    logger = logging.getLogger(__name__)
    
    # 统一将参数转换为小写，支持字符串直接传入
    dt_value = None
    if dataset_type is not None:
        # 支持枚举和字符串两种格式
        if isinstance(dataset_type, Enum):
            dt_value = dataset_type.value.lower()
        elif isinstance(dataset_type, str):
            # 验证字符串值是否有效
            normalized = dataset_type.lower()
            if normalized not in ['sequence', 'phenotype']:
                raise HTTPException(status_code=400, detail=f"无效的数据集类型: {dataset_type}。支持的类型: sequence, phenotype")
            dt_value = normalized
        else:
            dt_value = str(dataset_type).lower()
    
    logger.info(f"查询数据集 - user_id: {current_user.id}, dataset_type: {dt_value}, skip: {skip}, limit: {limit}, search: {search}")

    datasets = dataset_crud.get_datasets(
        db, current_user.id, skip, limit, dt_value, search
    )
    total = dataset_crud.get_datasets_count(
        db, current_user.id, dt_value, search
    )
    
    logger.info(f"查询结果 - 找到 {len(datasets)} 个数据集，总数: {total}")
    
    # 将 ORM 对象转换为 Pydantic 模型，确保 dataset_type 为小写
    dataset_items = []
    for d in datasets:
        dataset_dict = DatasetResponse.model_validate(d, from_attributes=True).dict()
        # 确保 dataset_type 为小写
        if dataset_dict.get('dataset_type'):
            dataset_dict['dataset_type'] = str(dataset_dict['dataset_type']).lower()
        dataset_items.append(DatasetResponse(**dataset_dict))
    
    return DatasetListResponse(
        datasets=dataset_items,
        total=total,
        page=skip // limit + 1,
        size=limit
    )

@router.get("/{dataset_id}", response_model=DatasetResponse)
def get_dataset(
    dataset_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """获取数据集详情"""
    dataset = dataset_crud.get_dataset(db, dataset_id, current_user.id)
    if not dataset:
        raise HTTPException(status_code=404, detail="数据集不存在")
    
    # 确保返回的 dataset_type 为小写
    dataset_dict = DatasetResponse.model_validate(dataset, from_attributes=True).dict()
    if dataset_dict.get('dataset_type'):
        dataset_dict['dataset_type'] = str(dataset_dict['dataset_type']).lower()
    return DatasetResponse(**dataset_dict)

@router.put("/{dataset_id}", response_model=DatasetResponse)
def update_dataset(
    dataset_id: int,
    dataset_update: DatasetUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """更新数据集"""
    dataset = dataset_crud.update_dataset(db, dataset_id, current_user.id, dataset_update)
    if not dataset:
        raise HTTPException(status_code=404, detail="数据集不存在")
    
    # 确保返回的 dataset_type 为小写
    dataset_dict = DatasetResponse.model_validate(dataset, from_attributes=True).dict()
    if dataset_dict.get('dataset_type'):
        dataset_dict['dataset_type'] = str(dataset_dict['dataset_type']).lower()
    return DatasetResponse(**dataset_dict)

@router.delete("/{dataset_id}")
def delete_dataset(
    dataset_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """删除数据集"""
    # 获取数据集信息用于删除文件
    dataset = dataset_crud.get_dataset(db, dataset_id, current_user.id)
    if not dataset:
        raise HTTPException(status_code=404, detail="数据集不存在")
    
    # 删除文件
    if dataset.file_path and not dataset.file_path.startswith('http'):
        file_storage_service.delete_file(dataset.file_path)
    
    # 删除数据库记录
    success = dataset_crud.delete_dataset(db, dataset_id, current_user.id)
    if not success:
        raise HTTPException(status_code=404, detail="数据集不存在")
    
    return {"message": "数据集删除成功"}

@router.get("/{dataset_id}/phenotype", response_model=List[PhenotypeDataResponse])
def get_phenotype_data(
    dataset_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """获取表型数据"""
    # 验证数据集所有权
    dataset = dataset_crud.get_dataset(db, dataset_id, current_user.id)
    if not dataset:
        raise HTTPException(status_code=404, detail="数据集不存在")
    
    # 统一使用小写进行比较
    if dataset.dataset_type and dataset.dataset_type.lower() != "phenotype":
        raise HTTPException(status_code=400, detail="该数据集不是表型数据")
    
    phenotype_data = dataset_crud.get_phenotype_data(db, dataset_id)
    return phenotype_data