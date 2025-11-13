from celery import Celery
from sqlalchemy.orm import Session
from app.core.celery_app import celery_app
from app.db.database import SessionLocal
from app.crud import dataset as dataset_crud
from app.crud import model as model_crud
from app.services.mock_algorithm import mock_algorithm_service
from app.services.file_storage import file_storage_service
import json
import uuid
from pathlib import Path

def get_db():
    db = SessionLocal()
    try:
        return db
    finally:
        db.close()

@celery_app.task(bind=True)
def train_model_task(self, task_id: int, user_id: int):
    """异步模型训练任务"""
    db = SessionLocal()
    try:
        # 更新任务状态为运行中
        task = model_crud.get_training_task(db, task_id, user_id)
        if not task:
            return {"error": "训练任务不存在"}
        
        model_crud.update_training_task_status(db, task_id, "running", self.request.id)
        
        # 获取数据集文件路径
        dataset_paths = []
        for dataset_id in task.dataset_ids:
            dataset = dataset_crud.get_dataset(db, dataset_id, user_id)
            if dataset and dataset.file_path:
                dataset_paths.append(dataset.file_path)
        
        # 获取表型数据文件路径
        phenotype_dataset = dataset_crud.get_dataset(db, task.phenotype_dataset_id, user_id)
        if not phenotype_dataset or not phenotype_dataset.file_path:
            model_crud.update_training_task_status(
                db, task_id, "failed", error_message="表型数据文件不存在"
            )
            return {"error": "表型数据文件不存在"}
        
        # 执行模拟算法训练
        try:
            training_result = mock_algorithm_service.train_model(
                algorithm=task.algorithm.value,
                dataset_paths=dataset_paths,
                phenotype_path=phenotype_dataset.file_path,
                parameters=task.parameters
            )
            
            # 保存模型文件（模拟）
            model_id = str(uuid.uuid4())
            model_filename = f"model_{model_id}.pkl"
            model_path = file_storage_service.local_storage_path / "models" / model_filename
            
            # 创建模型文件（实际应该保存真实的模型）
            model_data = {
                "model_id": model_id,
                "algorithm": task.algorithm.value,
                "training_result": training_result,
                "parameters": task.parameters
            }
            
            with open(model_path, 'w') as f:
                json.dump(model_data, f)
            
            # 创建模型记录
            model_create = {
                "name": task.name,
                "description": f"使用{task.algorithm.value}算法训练的模型",
                "algorithm": task.algorithm,
                "model_path": str(model_path),
                "model_size": model_path.stat().st_size,
                "training_params": task.parameters,
                "owner_id": user_id,
                "training_task_id": task_id,
                **training_result['performance']
            }
            
            model = model_crud.create_model_from_training(db, model_create)
            
            # 更新任务状态为完成
            model_crud.update_training_task_status(
                db, task_id, "completed", 
                logs=f"模型训练完成。精度: {training_result['performance']['accuracy']:.4f}"
            )
            
            return {
                "status": "completed",
                "model_id": model.id,
                "performance": training_result['performance']
            }
            
        except Exception as e:
            error_msg = f"模型训练失败: {str(e)}"
            model_crud.update_training_task_status(
                db, task_id, "failed", error_message=error_msg
            )
            return {"error": error_msg}
    
    finally:
        db.close()

@celery_app.task(bind=True)
def predict_model_task(self, prediction_task_id: int, user_id: int):
    """异步预测任务"""
    db = SessionLocal()
    try:
        from app.crud import prediction as prediction_crud
        
        # 获取预测任务
        task = prediction_crud.get_prediction_task(db, prediction_task_id, user_id)
        if not task:
            return {"error": "预测任务不存在"}
        
        # 更新任务状态
        prediction_crud.update_prediction_task_status(db, prediction_task_id, "running", self.request.id)
        
        # 获取模型和输入数据
        model = model_crud.get_model(db, task.model_id, user_id)
        input_dataset = dataset_crud.get_dataset(db, task.input_dataset_id, user_id)
        
        if not model or not input_dataset:
            prediction_crud.update_prediction_task_status(
                db, prediction_task_id, "failed", error_message="模型或数据文件不存在"
            )
            return {"error": "模型或数据文件不存在"}
        
        # 执行预测
        try:
            prediction_result = mock_algorithm_service.predict(
                model_path=model.model_path,
                data_path=input_dataset.file_path
            )
            
            # 保存预测结果文件
            result_id = str(uuid.uuid4())
            result_filename = f"prediction_{result_id}.json"
            result_path = file_storage_service.local_storage_path / "predictions" / result_filename
            
            with open(result_path, 'w') as f:
                json.dump(prediction_result, f)
            
            # 创建预测记录
            prediction_create = {
                "name": task.name,
                "result_path": str(result_path),
                "results": prediction_result['predictions'][:100],  # 只存储前100个结果
                "confidence_scores": [p['confidence'] for p in prediction_result['predictions'][:100]],
                "model_id": task.model_id,
                "input_dataset_id": task.input_dataset_id,
                "prediction_task_id": prediction_task_id,
                "owner_id": user_id
            }
            
            prediction = prediction_crud.create_prediction_from_task(db, prediction_create)
            
            # 更新任务状态
            prediction_crud.update_prediction_task_status(
                db, prediction_task_id, "completed",
                logs=f"预测完成。处理了{prediction_result['summary']['sample_count']}个样本"
            )
            
            return {
                "status": "completed",
                "prediction_id": prediction.id,
                "summary": prediction_result['summary']
            }
            
        except Exception as e:
            error_msg = f"预测失败: {str(e)}"
            prediction_crud.update_prediction_task_status(
                db, prediction_task_id, "failed", error_message=error_msg
            )
            return {"error": error_msg}
    
    finally:
        db.close()