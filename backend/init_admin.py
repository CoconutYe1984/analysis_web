#!/usr/bin/env python3
"""
Initialize admin user for the bioanalysis system
"""
from sqlalchemy.orm import Session
from app.db.database import SessionLocal
from app.schemas.user import UserCreate
from app.crud import user as user_crud
from app.core.security import get_password_hash
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def init_admin_user():
    db = SessionLocal()
    try:
        # Check if admin already exists
        admin_user = user_crud.get_user_by_username(db, "admin")
        if admin_user:
            logger.info("Admin user already exists")
            return
        
        # Create admin user
        admin_create = UserCreate(
            username="admin",
            email="admin@bioanalysis.com",
            password="admin123",
            full_name="System Administrator",
            is_active=True,
            is_admin=True
        )
        
        admin_user = user_crud.create_user(db=db, user=admin_create)
        logger.info(f"Admin user created successfully: {admin_user.username}")
        logger.info("Default admin credentials: username=admin, password=admin123")
        
    except Exception as e:
        logger.error(f"Failed to create admin user: {e}")
        raise
    finally:
        db.close()

if __name__ == "__main__":
    init_admin_user()