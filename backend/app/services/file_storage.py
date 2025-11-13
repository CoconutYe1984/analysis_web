import os
import uuid
import shutil
from pathlib import Path
from typing import Optional
import aiofiles
from fastapi import UploadFile, HTTPException
from app.core.config import settings

class FileStorageService:
    def __init__(self):
        # 创建本地存储目录
        self.local_storage_path = Path("storage")
        self.local_storage_path.mkdir(exist_ok=True)
        
        # 创建不同类型文件的子目录
        (self.local_storage_path / "sequence").mkdir(exist_ok=True)
        (self.local_storage_path / "phenotype").mkdir(exist_ok=True)
        (self.local_storage_path / "models").mkdir(exist_ok=True)
        (self.local_storage_path / "predictions").mkdir(exist_ok=True)

    async def save_file(self, file: UploadFile, file_type: str = "sequence") -> dict:
        """保存上传的文件"""
        # 验证文件大小
        if file.size > settings.MAX_FILE_SIZE:
            raise HTTPException(
                status_code=400,
                detail=f"文件大小超过限制 ({settings.MAX_FILE_SIZE / 1024 / 1024:.0f}MB)"
            )
        
        # 验证文件类型
        file_extension = Path(file.filename).suffix.lower()
        if file_extension not in settings.ALLOWED_FILE_TYPES:
            raise HTTPException(
                status_code=400,
                detail=f"不支持的文件类型。允许的类型: {', '.join(settings.ALLOWED_FILE_TYPES)}"
            )
        
        # 生成唯一文件名
        file_id = str(uuid.uuid4())
        filename = f"{file_id}{file_extension}"
        file_path = self.local_storage_path / file_type / filename
        
        # 保存文件
        try:
            async with aiofiles.open(file_path, 'wb') as f:
                content = await file.read()
                await f.write(content)
            
            return {
                "filename": file.filename,
                "saved_filename": filename,
                "file_path": str(file_path),
                "file_size": len(content),
                "file_format": file_extension,
                "upload_id": file_id
            }
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"文件保存失败: {str(e)}")

    def delete_file(self, file_path: str) -> bool:
        """删除文件"""
        try:
            if os.path.exists(file_path):
                os.remove(file_path)
                return True
            return False
        except Exception:
            return False

    def get_file_info(self, file_path: str) -> Optional[dict]:
        """获取文件信息"""
        try:
            if os.path.exists(file_path):
                stat = os.stat(file_path)
                return {
                    "file_path": file_path,
                    "file_size": stat.st_size,
                    "created_time": stat.st_ctime,
                    "modified_time": stat.st_mtime
                }
            return None
        except Exception:
            return None

    async def validate_sequence_file(self, file_path: str) -> dict:
        """验证测序文件格式"""
        try:
            import logging
            logger = logging.getLogger(__name__)
            
            sample_count = 0
            file_format = Path(file_path).suffix.lower()
            
            if file_format == '.vcf':
                # VCF文件验证 - 需要找到#CHROM行来计算样本数量
                header_found = False
                with open(file_path, 'r', encoding='utf-8', errors='ignore') as f:
                    for line in f:
                        line = line.strip()
                        if line.startswith('##'):
                            continue
                        elif line.startswith('#CHROM'):
                            header_found = True
                            # 计算样本数量 (列数-9: CHROM, POS, ID, REF, ALT, QUAL, FILTER, INFO, FORMAT)
                            columns = line.split('\t')
                            sample_count = max(0, len(columns) - 9)
                            logger.info(f"VCF文件样本数量: {sample_count} (总列数: {len(columns)})")
                            break
                
                if not header_found:
                    raise ValueError("无效的VCF文件格式：未找到#CHROM行")
                
                if sample_count == 0:
                    raise ValueError("VCF文件中没有检测到样本列")
            
            elif file_format in ['.fastq', '.fq']:
                # FASTQ文件验证 - 需要读取更多行来准确计算
                read_count = 0
                with open(file_path, 'r', encoding='utf-8', errors='ignore') as f:
                    lines = []
                    for i, line in enumerate(f):
                        if i >= 1000:  # 读取前1000行来验证格式和计算样本数
                            break
                        lines.append(line.strip())
                
                if len(lines) < 4:
                    raise ValueError("无效的FASTQ文件格式：文件太短")
                
                # 验证FASTQ格式
                for i in range(0, min(len(lines), 100), 4):
                    if i < len(lines) and not lines[i].startswith('@'):
                        raise ValueError(f"无效的FASTQ文件格式：第{i+1}行应该以@开头")
                
                # 计算样本数量（每4行为一个read）
                sample_count = len(lines) // 4
                logger.info(f"FASTQ文件样本数量（基于前1000行）: {sample_count}")
            
            else:
                raise ValueError(f"不支持的文件格式: {file_format}")
            
            return {
                "valid": True,
                "sample_count": sample_count,
                "file_format": file_format,
                "message": f"文件格式验证通过，检测到 {sample_count} 个样本"
            }
            
        except Exception as e:
            import logging
            logger = logging.getLogger(__name__)
            logger.error(f"测序文件验证失败: {str(e)}", exc_info=True)
            return {
                "valid": False,
                "sample_count": 0,
                "file_format": file_format if 'file_format' in locals() else 'unknown',
                "message": f"文件验证失败: {str(e)}"
            }

    async def validate_phenotype_file(self, file_path: str) -> dict:
        """验证表型文件格式"""
        try:
            import pandas as pd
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
                            df = pd.read_csv(file_path, encoding=encoding, sep=sep, skipinitialspace=True)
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
            
            # 检查必需列
            required_columns = ['sample_id']
            missing_columns = [col for col in required_columns if col not in df.columns]
            
            if missing_columns:
                raise ValueError(f"缺少必需列: {', '.join(missing_columns)}。当前列: {', '.join(df.columns.tolist())}")
            
            # 去除空行
            df = df.dropna(subset=['sample_id'])
            
            if len(df) == 0:
                raise ValueError("文件中没有有效的数据行")
            
            # 获取表型列（除了sample_id的其他列）
            trait_columns = [col for col in df.columns if col != 'sample_id']
            
            if len(trait_columns) == 0:
                raise ValueError("文件中除了sample_id列外，没有其他表型列")
            
            sample_count = len(df)
            logger.info(f"表型文件验证成功: {sample_count} 个样本, {len(trait_columns)} 个性状列")
            
            return {
                "valid": True,
                "sample_count": sample_count,
                "trait_columns": trait_columns,
                "message": f"表型文件格式验证通过，共 {sample_count} 个样本"
            }
            
        except Exception as e:
            import logging
            logger = logging.getLogger(__name__)
            logger.error(f"表型文件验证失败: {str(e)}", exc_info=True)
            return {
                "valid": False,
                "sample_count": 0,
                "trait_columns": [],
                "message": f"表型文件验证失败: {str(e)}"
            }

# 创建全局文件存储服务实例
file_storage_service = FileStorageService()