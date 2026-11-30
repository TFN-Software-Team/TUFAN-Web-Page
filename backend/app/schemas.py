from typing import Optional
from pydantic import BaseModel

# Admin Giriş Şeması
class LoginRequest(BaseModel):
    username: str
    password: str

class LoginResponse(BaseModel):
    success: bool
    token: Optional[str] = None
    message: str
    locked: Optional[bool] = False
    remaining_seconds: Optional[int] = 0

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
