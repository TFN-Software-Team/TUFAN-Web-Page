from typing import List, Optional
from pydantic import BaseModel

# Admin Giriş Şeması
class LoginRequest(BaseModel):
    username: str
    password: str

class AdminUserInfo(BaseModel):
    id: int = 0
    username: str
    display_name: str
    role_template: str
    role_label: str
    permissions: List[str]
    is_super_admin: bool = False
    is_active: bool = True
    created_at: Optional[str] = None

class LoginResponse(BaseModel):
    success: bool
    token: Optional[str] = None
    message: str
    locked: Optional[bool] = False
    remaining_seconds: Optional[int] = 0
    user: Optional[AdminUserInfo] = None

class AdminUserCreate(BaseModel):
    username: str
    display_name: str
    password: str
    role_template: str = "custom"
    role_label: Optional[str] = None
    permissions: List[str] = []
    is_active: bool = True

class AdminUserUpdate(BaseModel):
    display_name: Optional[str] = None
    password: Optional[str] = None
    role_template: Optional[str] = None
    role_label: Optional[str] = None
    permissions: Optional[List[str]] = None
    is_active: Optional[bool] = None

class AuditLogItem(BaseModel):
    id: int
    actor_username: str
    actor_name: str
    role_label: str
    action: str
    resource: str
    detail: str
    ip_address: Optional[str] = None
    created_at: str

    class Config:
        from_attributes = True

# Temel proje özellikleri
class ProjectBase(BaseModel):
    title: str
    description: Optional[str] = None

# Veri oluştururken kullanılacak şema (Şimdilik Base ile aynı)
class ProjectCreate(ProjectBase):
    pass

# Veritabanından okurken dönecek şema (ID içerir)
class Project(ProjectBase):
    id: int

    class Config:
        from_attributes = True

# Medya ögeleri şeması
class MediaBase(BaseModel):
    title: Optional[str] = None
    date: Optional[str] = None
    location: Optional[str] = None
    image_url: Optional[str] = None
    imageUrl: Optional[str] = None
    description: Optional[str] = None

class MediaCreate(MediaBase):
    pass

class Media(MediaBase):
    id: int

    class Config:
        from_attributes = True

# Başvuru formu özellikleri
class ApplicationBase(BaseModel):
    first_name: str
    last_name: str
    phone: str
    email: str
    faculty: str
    department: str
    student_class: str
    team: Optional[str] = None
    reason: str
    about_me: str
    admin_note: Optional[str] = None

class ApplicationCreate(ApplicationBase):
    pass

class ApplicationUpdate(BaseModel):
    admin_note: Optional[str] = None

class Application(ApplicationBase):
    id: int

    class Config:
        from_attributes = True

class SettingBase(BaseModel):
    key: str
    value: str

class Setting(SettingBase):
    class Config:
        from_attributes = True

# Sponsor / Destekçi şeması
class SponsorBase(BaseModel):
    name: str
    logo_url: Optional[str] = None
    logoUrl: Optional[str] = None
    website_url: Optional[str] = None
    websiteUrl: Optional[str] = None
    end_date: Optional[str] = None
    endDate: Optional[str] = None

class SponsorCreate(SponsorBase):
    pass

class Sponsor(SponsorBase):
    id: int

    class Config:
        from_attributes = True
