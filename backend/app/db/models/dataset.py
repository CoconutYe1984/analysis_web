from sqlalchemy import Column, Integer, String, DateTime, Text, ForeignKey, JSON, BigInteger, Enum
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
import enum
from app.db.database import Base

class DatasetType(enum.Enum):
    SEQUENCE = "sequence"
    PHENOTYPE = "phenotype"

class Dataset(Base):
    __tablename__ = "datasets"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    description = Column(Text)
    dataset_type = Column(String, nullable=False)
    
    # 文件信息
    file_path = Column(String, nullable=False)  # OSS路径或本地路径
    file_name = Column(String, nullable=False)
    file_size = Column(BigInteger)  # 字节
    file_format = Column(String)  # .vcf, .fastq, .csv等
    
    # 元数据
    sample_count = Column(Integer)
    extra_metadata = Column(JSON)  # 存储其他元数据
    
    # 关联信息
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # 关联关系
    owner = relationship("User", back_populates="datasets")
    phenotype_data = relationship("PhenotypeData", back_populates="dataset")

class PhenotypeData(Base):
    __tablename__ = "phenotype_data"
    
    id = Column(Integer, primary_key=True, index=True)
    dataset_id = Column(Integer, ForeignKey("datasets.id"), nullable=False)
    sample_id = Column(String, nullable=False)
    trait_name = Column(String, nullable=False)
    trait_value = Column(String, nullable=False)
    
    # 关联关系
    dataset = relationship("Dataset", back_populates="phenotype_data")