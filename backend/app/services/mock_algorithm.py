import random
import json
import time
from typing import Dict, List, Any
import pandas as pd
import numpy as np
from pathlib import Path

class MockAlgorithmService:
    """模拟算法服务，用于测试"""
    
    def __init__(self):
        self.algorithms = {
            "random_forest": self._random_forest_simulate,
            "logistic_regression": self._logistic_regression_simulate,
            "svm": self._svm_simulate,
            "neural_network": self._neural_network_simulate,
            "xgboost": self._xgboost_simulate
        }
    
    def train_model(self, algorithm: str, dataset_paths: List[str], phenotype_path: str, 
                   parameters: Dict[str, Any] = None) -> Dict[str, Any]:
        """模拟模型训练"""
        if algorithm not in self.algorithms:
            raise ValueError(f"不支持的算法: {algorithm}")
        
        # 模拟训练时间 (5-15秒)
        training_time = random.uniform(5, 15)
        time.sleep(training_time)
        
        # 调用对应的算法模拟函数
        return self.algorithms[algorithm](dataset_paths, phenotype_path, parameters)
    
    def predict(self, model_path: str, data_path: str) -> Dict[str, Any]:
        """模拟预测"""
        # 模拟预测时间 (2-8秒)
        prediction_time = random.uniform(2, 8)
        time.sleep(prediction_time)
        
        # 生成模拟预测结果
        sample_count = random.randint(50, 200)
        predictions = []
        confidence_scores = []
        
        for i in range(sample_count):
            # 生成模拟预测值
            prediction = random.choice(['High', 'Medium', 'Low']) if random.random() > 0.5 else random.uniform(0, 100)
            confidence = random.uniform(0.6, 0.99)
            
            predictions.append({
                'sample_id': f'sample_{i+1}',
                'prediction': prediction,
                'confidence': round(confidence, 3)
            })
            confidence_scores.append(confidence)
        
        return {
            'predictions': predictions,
            'summary': {
                'sample_count': sample_count,
                'mean_confidence': round(np.mean(confidence_scores), 3),
                'prediction_distribution': self._get_prediction_distribution(predictions)
            }
        }
    
    def _random_forest_simulate(self, dataset_paths: List[str], phenotype_path: str, 
                              parameters: Dict[str, Any]) -> Dict[str, Any]:
        """模拟随机森林算法"""
        n_estimators = parameters.get('n_estimators', 100)
        max_depth = parameters.get('max_depth', 10)
        
        # 模拟性能指标
        accuracy = random.uniform(0.75, 0.95)
        precision = random.uniform(0.70, 0.92)
        recall = random.uniform(0.68, 0.90)
        f1_score = 2 * (precision * recall) / (precision + recall)
        
        return {
            'model_type': 'random_forest',
            'performance': {
                'accuracy': round(accuracy, 4),
                'precision': round(precision, 4),
                'recall': round(recall, 4),
                'f1_score': round(f1_score, 4),
                'feature_importance': self._generate_feature_importance(),
                'confusion_matrix': self._generate_confusion_matrix()
            },
            'parameters': {
                'n_estimators': n_estimators,
                'max_depth': max_depth,
                'random_state': 42
            },
            'training_info': {
                'samples_count': random.randint(1000, 5000),
                'features_count': random.randint(100, 1000),
                'training_time': random.uniform(30, 120)
            }
        }
    
    def _logistic_regression_simulate(self, dataset_paths: List[str], phenotype_path: str, 
                                    parameters: Dict[str, Any]) -> Dict[str, Any]:
        """模拟逻辑回归算法"""
        regularization = parameters.get('regularization', 1.0)
        
        accuracy = random.uniform(0.65, 0.85)
        precision = random.uniform(0.62, 0.82)
        recall = random.uniform(0.60, 0.80)
        f1_score = 2 * (precision * recall) / (precision + recall)
        
        return {
            'model_type': 'logistic_regression',
            'performance': {
                'accuracy': round(accuracy, 4),
                'precision': round(precision, 4),
                'recall': round(recall, 4),
                'f1_score': round(f1_score, 4),
                'auc_score': round(random.uniform(0.70, 0.90), 4),
                'coefficients': self._generate_coefficients()
            },
            'parameters': {
                'regularization': regularization,
                'solver': 'liblinear',
                'random_state': 42
            },
            'training_info': {
                'samples_count': random.randint(1000, 5000),
                'features_count': random.randint(100, 1000),
                'training_time': random.uniform(10, 60)
            }
        }
    
    def _svm_simulate(self, dataset_paths: List[str], phenotype_path: str, 
                     parameters: Dict[str, Any]) -> Dict[str, Any]:
        """模拟SVM算法"""
        kernel = parameters.get('kernel', 'rbf')
        C = parameters.get('C', 1.0)
        
        accuracy = random.uniform(0.70, 0.88)
        precision = random.uniform(0.68, 0.85)
        recall = random.uniform(0.65, 0.83)
        f1_score = 2 * (precision * recall) / (precision + recall)
        
        return {
            'model_type': 'svm',
            'performance': {
                'accuracy': round(accuracy, 4),
                'precision': round(precision, 4),
                'recall': round(recall, 4),
                'f1_score': round(f1_score, 4),
                'support_vectors': random.randint(100, 500)
            },
            'parameters': {
                'kernel': kernel,
                'C': C,
                'gamma': 'scale'
            },
            'training_info': {
                'samples_count': random.randint(1000, 5000),
                'features_count': random.randint(100, 1000),
                'training_time': random.uniform(60, 300)
            }
        }
    
    def _neural_network_simulate(self, dataset_paths: List[str], phenotype_path: str, 
                               parameters: Dict[str, Any]) -> Dict[str, Any]:
        """模拟神经网络算法"""
        hidden_layers = parameters.get('hidden_layers', [100])
        epochs = parameters.get('epochs', 100)
        
        accuracy = random.uniform(0.72, 0.92)
        precision = random.uniform(0.70, 0.90)
        recall = random.uniform(0.68, 0.88)
        f1_score = 2 * (precision * recall) / (precision + recall)
        
        return {
            'model_type': 'neural_network',
            'performance': {
                'accuracy': round(accuracy, 4),
                'precision': round(precision, 4),
                'recall': round(recall, 4),
                'f1_score': round(f1_score, 4),
                'loss': round(random.uniform(0.1, 0.5), 4),
                'val_loss': round(random.uniform(0.15, 0.6), 4)
            },
            'parameters': {
                'hidden_layers': hidden_layers,
                'epochs': epochs,
                'learning_rate': 0.001,
                'activation': 'relu'
            },
            'training_info': {
                'samples_count': random.randint(1000, 5000),
                'features_count': random.randint(100, 1000),
                'training_time': random.uniform(120, 600)
            }
        }
    
    def _xgboost_simulate(self, dataset_paths: List[str], phenotype_path: str, 
                        parameters: Dict[str, Any]) -> Dict[str, Any]:
        """模拟XGBoost算法"""
        n_estimators = parameters.get('n_estimators', 100)
        learning_rate = parameters.get('learning_rate', 0.1)
        
        accuracy = random.uniform(0.78, 0.96)
        precision = random.uniform(0.75, 0.93)
        recall = random.uniform(0.73, 0.91)
        f1_score = 2 * (precision * recall) / (precision + recall)
        
        return {
            'model_type': 'xgboost',
            'performance': {
                'accuracy': round(accuracy, 4),
                'precision': round(precision, 4),
                'recall': round(recall, 4),
                'f1_score': round(f1_score, 4),
                'feature_importance': self._generate_feature_importance(),
                'auc_score': round(random.uniform(0.80, 0.95), 4)
            },
            'parameters': {
                'n_estimators': n_estimators,
                'learning_rate': learning_rate,
                'max_depth': 6,
                'subsample': 0.8
            },
            'training_info': {
                'samples_count': random.randint(1000, 5000),
                'features_count': random.randint(100, 1000),
                'training_time': random.uniform(45, 180)
            }
        }
    
    def _generate_feature_importance(self) -> Dict[str, float]:
        """生成模拟特征重要性"""
        features = [f'feature_{i}' for i in range(1, 11)]
        importance = [random.uniform(0.01, 0.3) for _ in features]
        # 归一化
        total = sum(importance)
        importance = [round(imp/total, 4) for imp in importance]
        return dict(zip(features, importance))
    
    def _generate_coefficients(self) -> Dict[str, float]:
        """生成模拟回归系数"""
        features = [f'feature_{i}' for i in range(1, 11)]
        coefficients = [random.uniform(-2, 2) for _ in features]
        return dict(zip(features, [round(coef, 4) for coef in coefficients]))
    
    def _generate_confusion_matrix(self) -> List[List[int]]:
        """生成模拟混淆矩阵"""
        # 简单的2x2混淆矩阵
        tp = random.randint(80, 150)
        fp = random.randint(5, 25)
        fn = random.randint(8, 30)
        tn = random.randint(70, 140)
        return [[tn, fp], [fn, tp]]
    
    def _get_prediction_distribution(self, predictions: List[Dict]) -> Dict[str, int]:
        """获取预测结果分布"""
        distribution = {}
        for pred in predictions:
            value = pred['prediction']
            if isinstance(value, str):
                distribution[value] = distribution.get(value, 0) + 1
            else:
                # 数值型预测，分段统计
                if value < 33:
                    range_key = 'Low (0-33)'
                elif value < 67:
                    range_key = 'Medium (33-67)'
                else:
                    range_key = 'High (67-100)'
                distribution[range_key] = distribution.get(range_key, 0) + 1
        
        return distribution

# 创建全局算法服务实例
mock_algorithm_service = MockAlgorithmService()