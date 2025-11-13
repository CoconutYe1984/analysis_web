from sqlalchemy.orm import Session
from sqlalchemy import and_, or_
from typing import List, Optional
from app.db.models.dataset import Dataset, DatasetType, PhenotypeData
from app.schemas.dataset import DatasetCreate, DatasetUpdate, PhenotypeDataCreate

def get_dataset(db: Session, dataset_id: int, user_id: int) -> Optional[Dataset]:
    return db.query(Dataset).filter(
        and_(Dataset.id == dataset_id, Dataset.owner_id == user_id)
    ).first()

def get_datasets(
    db: Session, 
    user_id: int, 
    skip: int = 0, 
    limit: int = 100,
    dataset_type: Optional[str] = None,
    search: Optional[str] = None
) -> List[Dataset]:
    import logging
    logger = logging.getLogger(__name__)
    
    query = db.query(Dataset).filter(Dataset.owner_id == user_id)
    
    if dataset_type:
        # 统一使用小写进行查询
        normalized_type = str(dataset_type).lower()
        logger.info(f"过滤数据集类型: {normalized_type}")
        # 使用 ilike 进行大小写不敏感的比较，以防数据库中有大写数据
        query = query.filter(Dataset.dataset_type.ilike(normalized_type))
    
    if search:
        query = query.filter(
            or_(
                Dataset.name.contains(search),
                Dataset.description.contains(search),
                Dataset.file_name.contains(search)
            )
        )
    
    result = query.offset(skip).limit(limit).all()
    logger.info(f"查询到 {len(result)} 个数据集")
    return result

def get_datasets_count(
    db: Session, 
    user_id: int,
    dataset_type: Optional[str] = None,
    search: Optional[str] = None
) -> int:
    import logging
    logger = logging.getLogger(__name__)
    
    query = db.query(Dataset).filter(Dataset.owner_id == user_id)
    
    if dataset_type:
        # 统一使用小写进行查询
        normalized_type = str(dataset_type).lower()
        logger.info(f"统计数据集类型: {normalized_type}")
        # 使用 ilike 进行大小写不敏感的比较，以防数据库中有大写数据
        query = query.filter(Dataset.dataset_type.ilike(normalized_type))
    
    if search:
        query = query.filter(
            or_(
                Dataset.name.contains(search),
                Dataset.description.contains(search),
                Dataset.file_name.contains(search)
            )
        )
    
    count = query.count()
    logger.info(f"数据集总数: {count}")
    return count

def create_dataset(db: Session, dataset: DatasetCreate, user_id: int, file_info: dict = None) -> Dataset:
    # 统一使用小写存储，保持与前端一致
    dataset_type_value = str(dataset.dataset_type).lower() if dataset.dataset_type is not None else None
    
    db_dataset = Dataset(
        name=dataset.name,
        description=dataset.description,
        dataset_type=dataset_type_value,
        file_path=dataset.file_path or file_info.get('file_path') if file_info else None,
        file_name=file_info.get('filename') if file_info else (dataset.file_path.split('/')[-1] if dataset.file_path else None),
        file_size=file_info.get('file_size') if file_info else None,
        file_format=file_info.get('file_format') if file_info else None,
        sample_count=file_info.get('sample_count') if file_info else None,
        owner_id=user_id
    )
    db.add(db_dataset)
    db.commit()
    db.refresh(db_dataset)
    return db_dataset

def update_dataset(db: Session, dataset_id: int, user_id: int, dataset_update: DatasetUpdate) -> Optional[Dataset]:
    db_dataset = db.query(Dataset).filter(
        and_(Dataset.id == dataset_id, Dataset.owner_id == user_id)
    ).first()
    
    if db_dataset:
        update_data = dataset_update.dict(exclude_unset=True)
        for field, value in update_data.items():
            setattr(db_dataset, field, value)
        db.commit()
        db.refresh(db_dataset)
    
    return db_dataset

def delete_dataset(db: Session, dataset_id: int, user_id: int) -> bool:
    db_dataset = db.query(Dataset).filter(
        and_(Dataset.id == dataset_id, Dataset.owner_id == user_id)
    ).first()
    
    if db_dataset:
        # 删除关联的表型数据
        db.query(PhenotypeData).filter(PhenotypeData.dataset_id == dataset_id).delete()
        # 删除数据集
        db.delete(db_dataset)
        db.commit()
        return True
    
    return False

def create_phenotype_data(db: Session, phenotype_data: PhenotypeDataCreate) -> PhenotypeData:
    db_phenotype = PhenotypeData(**phenotype_data.dict())
    db.add(db_phenotype)
    db.commit()
    db.refresh(db_phenotype)
    return db_phenotype

def get_phenotype_data(db: Session, dataset_id: int) -> List[PhenotypeData]:
    return db.query(PhenotypeData).filter(PhenotypeData.dataset_id == dataset_id).all()

def create_phenotype_data_batch(db: Session, dataset_id: int, phenotype_list: List[dict]):
    phenotype_objects = []
    for item in phenotype_list:
        phenotype_objects.append(PhenotypeData(
            dataset_id=dataset_id,
            sample_id=item['sample_id'],
            trait_name=item['trait_name'],
            trait_value=item['trait_value']
        ))
    
    db.add_all(phenotype_objects)
    db.commit()
    return len(phenotype_objects)