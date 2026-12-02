from sqlalchemy import Column, Integer, String
from .database import Base

class Project(Base):
    __tablename__ = "projects"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, index=True)
    description = Column(String)

class Media(Base):
    __tablename__ = "media"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, index=True, nullable=True)
    date = Column(String, nullable=True)
    location = Column(String, nullable=True)
    image_url = Column(String, nullable=True)
    description = Column(String, nullable=True)

class Application(Base):
    __tablename__ = "applications"

    id = Column(Integer, primary_key=True, index=True)
    first_name = Column(String)
    last_name = Column(String)
    phone = Column(String)
    email = Column(String)
    faculty = Column(String)
    department = Column(String)
    student_class = Column(String)
    team = Column(String, nullable=True)
    reason = Column(String)
    about_me = Column(String)
    admin_note = Column(String, nullable=True)

class Setting(Base):
    __tablename__ = "settings"
    
    key = Column(String, primary_key=True, index=True)
    value = Column(String)

class Sponsor(Base):
    __tablename__ = "sponsors"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    logo_url = Column(String, nullable=True)
    website_url = Column(String, nullable=True)
    end_date = Column(String, nullable=True)  # ISO calendar date: YYYY-MM-DD

class AdminUser(Base):
    __tablename__ = "admin_users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True, nullable=False)
    display_name = Column(String, nullable=False)
    password_hash = Column(String, nullable=False)
    role_template = Column(String, nullable=False, default="custom")
    role_label = Column(String, nullable=False, default="Yetkili")
    permissions = Column(String, nullable=False, default="[]")  # JSON array of permission keys
    is_active = Column(Integer, nullable=False, default=1)
    created_at = Column(String, nullable=False)

class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    actor_username = Column(String, index=True, nullable=False)
    actor_name = Column(String, nullable=False)
    role_label = Column(String, nullable=False)
    action = Column(String, nullable=False)
    resource = Column(String, index=True, nullable=False)
    detail = Column(String, nullable=False)
    ip_address = Column(String, nullable=True)
    created_at = Column(String, index=True, nullable=False)
