from celery import Celery
from app.core.config import settings

# 创建Celery应用
celery_app = Celery(
    "bioanalysis",
    broker=settings.REDIS_URL,
    backend=settings.REDIS_URL,
    include=['app.services.tasks']
)

# 配置Celery
celery_app.conf.update(
    task_serializer='json',
    accept_content=['json'],
    result_serializer='json',
    timezone='UTC',
    enable_utc=True,
    task_routes={
        'app.services.tasks.train_model': {'queue': 'training'},
        'app.services.tasks.predict_model': {'queue': 'prediction'},
    },
    worker_prefetch_multiplier=1,
    task_acks_late=True,
)