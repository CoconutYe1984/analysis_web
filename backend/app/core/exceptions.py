from fastapi import HTTPException, Request
from fastapi.responses import JSONResponse
import logging

logger = logging.getLogger(__name__)

class BioAnalysisException(Exception):
    """业务异常基类"""
    def __init__(self, message: str, error_code: str = None):
        self.message = message
        self.error_code = error_code
        super().__init__(self.message)

class FileValidationError(BioAnalysisException):
    """文件验证异常"""
    pass

class DataProcessingError(BioAnalysisException):
    """数据处理异常"""
    pass

class ModelTrainingError(BioAnalysisException):
    """模型训练异常"""
    pass

class PredictionError(BioAnalysisException):
    """预测异常"""
    pass

async def bio_analysis_exception_handler(request: Request, exc: BioAnalysisException):
    """业务异常处理器"""
    logger.error(f"Business exception: {exc.message}", exc_info=True)
    return JSONResponse(
        status_code=400,
        content={
            "detail": exc.message,
            "error_code": exc.error_code,
            "path": str(request.url)
        }
    )

async def general_exception_handler(request: Request, exc: Exception):
    """通用异常处理器"""
    logger.error(f"Unhandled exception: {str(exc)}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={
            "detail": "内部服务器错误",
            "error_code": "INTERNAL_SERVER_ERROR",
            "path": str(request.url)
        }
    )