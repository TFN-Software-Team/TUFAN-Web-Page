import os
import secrets
import time
from datetime import date
from fastapi import FastAPI, Depends, HTTPException, Query, Request
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
from sqlalchemy.orm import Session
from sqlalchemy import text
from . import models, schemas
from .database import SessionLocal, engine

# Veritabanı tablolarını otomatik oluştur
models.Base.metadata.create_all(bind=engine)

# Mevcut tabloya 'admin_note' ve 'team' sütunlarını otomatik ekleme (Migration yerine basit çözüm)
with engine.connect() as conn:
    try:
        conn.execute(text("ALTER TABLE applications ADD COLUMN admin_note VARCHAR;"))
        conn.commit()
    except Exception:
        pass
    try:
        conn.execute(text("ALTER TABLE applications ADD COLUMN team VARCHAR;"))
        conn.commit()
    except Exception:
        pass
    try:
        conn.execute(text("ALTER TABLE media ADD COLUMN location VARCHAR;"))
        conn.commit()
    except Exception:
        pass

# Rate Limiter (IP bazlı istek sınırlaması)
limiter = Limiter(key_func=get_remote_address)

app = FastAPI(title="TUFAN Web API")
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

from fastapi.middleware.cors import CORSMiddleware

# --- CORS AYARLARI BAŞLANGICI ---
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)
# --- CORS AYARLARI BİTİŞİ ---

# Aktif oturum token'ları
VALID_TOKENS = set()

# Brute-force saldırı koruması (IP bazlı deneme takibi ve kilitleme)
LOGIN_ATTEMPTS = {}
MAX_LOGIN_ATTEMPTS = 5
LOCKOUT_DURATION_SECONDS = 15 * 60  # 15 dakika

# Health check endpoint — Cron job ve uptime monitor için
@app.get("/health")
@app.get("/health/")
def health_check():
    return {"status": "ok"}

# Admin Login Endpoint (Brute-force korumalı: Maks 5 deneme, ardından 15 dk IP kilidi)
@app.post("/login", response_model=schemas.LoginResponse)
@app.post("/login/", response_model=schemas.LoginResponse)
@limiter.limit("20/minute")
def login(request: Request, req: schemas.LoginRequest):
    # İstemci IP adresini al
    client_ip = request.client.host if request.client else "unknown"
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        client_ip = forwarded.split(",")[0].strip()

    now = time.time()
    ip_data = LOGIN_ATTEMPTS.get(client_ip)

    # 1. Kilitli mi kontrol et
    if ip_data:
        lock_until = ip_data.get("lockout_until", 0)
        if lock_until > now:
            remaining_seconds = int(lock_until - now)
            remaining_minutes = max(1, (remaining_seconds + 59) // 60)
            return {
                "success": False,
                "token": None,
                "locked": True,
                "remaining_seconds": remaining_seconds,
                "message": f"Çok fazla hatalı deneme yaptınız. Güvenlik nedeniyle girişiniz {remaining_minutes} dakika boyunca kilitlendi."
            }
        # Kilit süresi dolmuşsa ve son denemenin üzerinden 1 saat geçtiyse sıfırla
        if now - ip_data.get("last_attempt", 0) > 3600:
            LOGIN_ATTEMPTS.pop(client_ip, None)
            ip_data = None

    expected_user = os.getenv("ADMIN_USERNAME", "admin")
    expected_pass = os.getenv("ADMIN_PASSWORD", "admin")

    # 2. Doğrulama başarılı mı?
    if req.username == expected_user and req.password == expected_pass:
        LOGIN_ATTEMPTS.pop(client_ip, None)
        token = secrets.token_hex(16)
        VALID_TOKENS.add(token)
        return {
            "success": True,
            "token": token,
            "locked": False,
            "remaining_seconds": 0,
            "message": "Giriş başarılı"
        }

    # 3. Hatalı deneme kaydı
    if not ip_data:
        ip_data = {"attempts": 1, "lockout_until": 0, "last_attempt": now}
        LOGIN_ATTEMPTS[client_ip] = ip_data
    else:
        ip_data["attempts"] = ip_data.get("attempts", 0) + 1
        ip_data["last_attempt"] = now

    remaining = MAX_LOGIN_ATTEMPTS - ip_data["attempts"]
    if remaining <= 0:
        ip_data["lockout_until"] = now + LOCKOUT_DURATION_SECONDS
        return {
            "success": False,
            "token": None,
            "locked": True,
            "remaining_seconds": LOCKOUT_DURATION_SECONDS,
            "message": f"5 kez hatalı giriş yapıldı. Güvenlik nedeniyle {LOCKOUT_DURATION_SECONDS // 60} dakika boyunca kilitlendiniz."
        }

    return {
        "success": False,
        "token": None,
        "locked": False,
        "remaining_seconds": 0,
        "message": f"Hatalı kullanıcı adı veya şifre! Kalan deneme hakkı: {remaining}"
    }

# Token Doğrulama Endpoint
@app.get("/verify-token")
@app.get("/verify-token/")
def verify_token(token: str = Query(default="")):
    if token and token in VALID_TOKENS:
        return {"valid": True}
    return {"valid": False}


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# Tek istekte tüm site verisini dönen bootstrap endpoint (SSR & hızlı ilk yükleme için)
@app.get("/bootstrap")
@app.get("/bootstrap/")
def get_bootstrap_data(db: Session = Depends(get_db)):
    settings_rows = db.query(models.Setting).all()
    settings_map = {s.key: s.value for s in settings_rows}

    projects_rows = db.query(models.Project).all()
    projects_list = [
        {"id": p.id, "title": p.title, "description": p.description}
        for p in projects_rows
    ]

    media_rows = db.query(models.Media).all()
    media_list = [
        {
            "id": m.id,
            "title": m.title,
            "date": m.date,
            "location": m.location,
            "image_url": m.image_url,
            "imageUrl": m.image_url,
            "description": m.description,
        }
        for m in media_rows
    ]

    sponsor_rows = db.query(models.Sponsor).order_by(models.Sponsor.id.asc()).all()
    sponsors_list = [
        {
            "id": s.id,
            "name": s.name,
            "logo_url": s.logo_url,
            "logoUrl": s.logo_url,
            "website_url": s.website_url,
            "websiteUrl": s.website_url,
            "end_date": s.end_date,
            "endDate": s.end_date,
        }
        for s in sponsor_rows
    ]

    return {
        "settings": settings_map,
        "projects": projects_list,
        "media": media_list,
        "sponsors": sponsors_list,
    }

# 2. PROJE EKLEME (POST) - Çift rota desteği (slash'li ve slash'siz)
@app.post("/projeler", response_model=schemas.Project)
@app.post("/projeler/", response_model=schemas.Project)
def proje_olustur(proje: schemas.ProjectCreate, db: Session = Depends(get_db)):
    yeni_proje = models.Project(**proje.model_dump())
    db.add(yeni_proje)
    db.commit()
    db.refresh(yeni_proje)
    return yeni_proje

# 3. PROJELERİ LİSTELEME (GET)
@app.get("/projeler", response_model=list[schemas.Project])
@app.get("/projeler/", response_model=list[schemas.Project])
def projeleri_listele(db: Session = Depends(get_db)):
    projeler = db.query(models.Project).all()
    return projeler

# 4. PROJE GÜNCELLEME (PUT)
@app.put("/projeler/{proje_id}", response_model=schemas.Project)
@app.put("/projeler/{proje_id}/", response_model=schemas.Project)
def proje_guncelle(proje_id: int, proje: schemas.ProjectCreate, db: Session = Depends(get_db)):
    db_proje = db.query(models.Project).filter(models.Project.id == proje_id).first()
    if not db_proje:
        raise HTTPException(status_code=404, detail="Proje bulunamadı")
    
    for key, value in proje.model_dump().items():
        setattr(db_proje, key, value)
    
    db.commit()
    db.refresh(db_proje)
    return db_proje

# 5. PROJE SİLME (DELETE)
@app.delete("/projeler/{proje_id}")
@app.delete("/projeler/{proje_id}/")
def proje_sil(proje_id: int, db: Session = Depends(get_db)):
    db_proje = db.query(models.Project).filter(models.Project.id == proje_id).first()
    if not db_proje:
        raise HTTPException(status_code=404, detail="Proje bulunamadı")
    
    db.delete(db_proje)
    db.commit()
    return {"message": "Proje silindi"}

# 6. TÜM PROJELERİ SİLME (DELETE ALL)
@app.delete("/projeler")
@app.delete("/projeler/")
def projeleri_sil(db: Session = Depends(get_db)):
    db.query(models.Project).delete()
    db.commit()
    return {"message": "Tüm projeler silindi"}

# --- MEDYA / ETKİNLİK ENDPOINT'LERİ ---
@app.get("/media", response_model=list[schemas.Media])
@app.get("/media/", response_model=list[schemas.Media])
def medyala_listele(db: Session = Depends(get_db)):
    items = db.query(models.Media).all()
    result = []
    for item in items:
        result.append({
            "id": item.id,
            "title": item.title,
            "date": item.date,
            "location": item.location,
            "image_url": item.image_url,
            "imageUrl": item.image_url,
            "description": item.description
        })
    return result

@app.post("/media", response_model=schemas.Media)
@app.post("/media/", response_model=schemas.Media)
def medya_olustur(medya: schemas.MediaCreate, db: Session = Depends(get_db)):
    m_dict = medya.model_dump()
    img = m_dict.get("imageUrl") or m_dict.get("image_url") or ""
    yeni_medya = models.Media(
        title=m_dict.get("title"),
        date=m_dict.get("date"),
        location=m_dict.get("location"),
        image_url=img,
        description=m_dict.get("description")
    )
    db.add(yeni_medya)
    db.commit()
    db.refresh(yeni_medya)
    return {
        "id": yeni_medya.id,
        "title": yeni_medya.title,
        "date": yeni_medya.date,
        "location": yeni_medya.location,
        "image_url": yeni_medya.image_url,
        "imageUrl": yeni_medya.image_url,
        "description": yeni_medya.description
    }

@app.put("/media/{media_id}", response_model=schemas.Media)
@app.put("/media/{media_id}/", response_model=schemas.Media)
def medya_guncelle(media_id: int, medya: schemas.MediaCreate, db: Session = Depends(get_db)):
    db_medya = db.query(models.Media).filter(models.Media.id == media_id).first()
    if not db_medya:
        raise HTTPException(status_code=404, detail="Medya bulunamadı")
    m_dict = medya.model_dump()
    if "title" in m_dict and m_dict["title"] is not None: db_medya.title = m_dict["title"]
    if "date" in m_dict and m_dict["date"] is not None: db_medya.date = m_dict["date"]
    if "location" in m_dict and m_dict["location"] is not None: db_medya.location = m_dict["location"]
    if "description" in m_dict and m_dict["description"] is not None: db_medya.description = m_dict["description"]
    img = m_dict.get("imageUrl") or m_dict.get("image_url")
    if img is not None: db_medya.image_url = img
    
    db.commit()
    db.refresh(db_medya)
    return {
        "id": db_medya.id,
        "title": db_medya.title,
        "date": db_medya.date,
        "location": db_medya.location,
        "image_url": db_medya.image_url,
        "imageUrl": db_medya.image_url,
        "description": db_medya.description
    }

@app.delete("/media/{media_id}")
@app.delete("/media/{media_id}/")
def medya_sil(media_id: int, db: Session = Depends(get_db)):
    db_medya = db.query(models.Media).filter(models.Media.id == media_id).first()
    if not db_medya:
        raise HTTPException(status_code=404, detail="Medya bulunamadı")
    db.delete(db_medya)
    db.commit()
    return {"message": "Medya silindi"}

@app.delete("/media", response_model=dict)
@app.delete("/media/", response_model=dict)
def tum_medyalari_sil(db: Session = Depends(get_db)):
    db.query(models.Media).delete()
    db.commit()
    return {"message": "Tüm medyalar silindi"}

# 7. BAŞVURU EKLEME (POST - Dakikada maks 5 başvuru)
@app.post("/applications", response_model=schemas.Application)
@app.post("/applications/", response_model=schemas.Application)
@limiter.limit("5/minute")
def create_application(request: Request, application: schemas.ApplicationCreate, db: Session = Depends(get_db)):
    db_application = models.Application(**application.model_dump())
    db.add(db_application)
    db.commit()
    db.refresh(db_application)
    return db_application

# 8. BAŞVURULARI LİSTELEME (GET)
@app.get("/applications", response_model=list[schemas.Application])
@app.get("/applications/", response_model=list[schemas.Application])
def list_applications(db: Session = Depends(get_db)):
    applications = db.query(models.Application).all()
    return applications

# 8.5. BAŞVURU GÜNCELLEME (PUT - Admin Notu İçin)
@app.put("/applications/{application_id}", response_model=schemas.Application)
@app.put("/applications/{application_id}/", response_model=schemas.Application)
def update_application(application_id: int, application_update: schemas.ApplicationUpdate, db: Session = Depends(get_db)):
    db_application = db.query(models.Application).filter(models.Application.id == application_id).first()
    if not db_application:
        raise HTTPException(status_code=404, detail="Başvuru bulunamadı")
    
    db_application.admin_note = application_update.admin_note
    db.commit()
    db.refresh(db_application)
    return db_application

# 9. BAŞVURU SİLME (DELETE)
@app.delete("/applications/{application_id}")
@app.delete("/applications/{application_id}/")
def delete_application(application_id: int, db: Session = Depends(get_db)):
    db_application = db.query(models.Application).filter(models.Application.id == application_id).first()
    if not db_application:
        raise HTTPException(status_code=404, detail="Başvuru bulunamadı")
    
    db.delete(db_application)
    db.commit()
    return {"message": "Başvuru silindi"}

# 10. TÜM BAŞVURULARI SİLME (DELETE ALL)
@app.delete("/applications", response_model=dict)
@app.delete("/applications/", response_model=dict)
def delete_all_applications(db: Session = Depends(get_db)):
    db.query(models.Application).delete()
    db.commit()
    return {"message": "Tüm başvurular silindi"}

# 11. AYARLAR (SETTINGS)
@app.get("/settings", response_model=list[schemas.Setting])
@app.get("/settings/", response_model=list[schemas.Setting])
def get_settings(db: Session = Depends(get_db)):
    return db.query(models.Setting).all()

@app.put("/settings/{key}", response_model=schemas.Setting)
@app.put("/settings/{key}/", response_model=schemas.Setting)
def update_setting(key: str, setting: schemas.SettingBase, db: Session = Depends(get_db)):
    db_setting = db.query(models.Setting).filter(models.Setting.key == key).first()
    if db_setting:
        db_setting.value = setting.value
    else:
        db_setting = models.Setting(key=key, value=setting.value)
        db.add(db_setting)
    db.commit()
    db.refresh(db_setting)
    return db_setting

# 12. SPONSORLAR / DESTEKÇİLER (SPONSORS)
def _serialize_sponsor(item: models.Sponsor) -> dict:
    return {
        "id": item.id,
        "name": item.name,
        "logo_url": item.logo_url,
        "logoUrl": item.logo_url,
        "website_url": item.website_url,
        "websiteUrl": item.website_url,
        "end_date": item.end_date,
        "endDate": item.end_date,
    }

def _is_sponsor_active(end_date_str) -> bool:
    if not end_date_str:
        return True
    try:
        return date.fromisoformat(end_date_str.strip()[:10]) >= date.today()
    except ValueError:
        return True

@app.get("/sponsors", response_model=list[schemas.Sponsor])
@app.get("/sponsors/", response_model=list[schemas.Sponsor])
def list_sponsors(active_only: bool = Query(default=False), db: Session = Depends(get_db)):
    items = db.query(models.Sponsor).order_by(models.Sponsor.id.asc()).all()
    if active_only:
        items = [s for s in items if _is_sponsor_active(s.end_date)]
    return [_serialize_sponsor(item) for item in items]

@app.post("/sponsors", response_model=schemas.Sponsor)
@app.post("/sponsors/", response_model=schemas.Sponsor)
def create_sponsor(sponsor: schemas.SponsorCreate, db: Session = Depends(get_db)):
    s_dict = sponsor.model_dump()
    logo = s_dict.get("logoUrl") or s_dict.get("logo_url") or ""
    website = s_dict.get("websiteUrl") or s_dict.get("website_url") or ""
    end_date = s_dict.get("endDate") if s_dict.get("endDate") is not None else s_dict.get("end_date")
    if end_date is not None:
        end_date = end_date.strip() or None

    yeni_sponsor = models.Sponsor(
        name=s_dict["name"].strip(),
        logo_url=logo,
        website_url=website,
        end_date=end_date,
    )
    db.add(yeni_sponsor)
    db.commit()
    db.refresh(yeni_sponsor)
    return _serialize_sponsor(yeni_sponsor)

@app.put("/sponsors/{sponsor_id}", response_model=schemas.Sponsor)
@app.put("/sponsors/{sponsor_id}/", response_model=schemas.Sponsor)
def update_sponsor(sponsor_id: int, sponsor: schemas.SponsorCreate, db: Session = Depends(get_db)):
    db_sponsor = db.query(models.Sponsor).filter(models.Sponsor.id == sponsor_id).first()
    if not db_sponsor:
        raise HTTPException(status_code=404, detail="Sponsor bulunamadı")
    s_dict = sponsor.model_dump()
    if s_dict.get("name") is not None:
        db_sponsor.name = s_dict["name"].strip()
    logo = s_dict.get("logoUrl") if s_dict.get("logoUrl") is not None else s_dict.get("logo_url")
    if logo is not None:
        db_sponsor.logo_url = logo
    website = s_dict.get("websiteUrl") if s_dict.get("websiteUrl") is not None else s_dict.get("website_url")
    if website is not None:
        db_sponsor.website_url = website
    end_date = s_dict.get("endDate") if s_dict.get("endDate") is not None else s_dict.get("end_date")
    db_sponsor.end_date = end_date.strip() if isinstance(end_date, str) and end_date.strip() else None

    db.commit()
    db.refresh(db_sponsor)
    return _serialize_sponsor(db_sponsor)

@app.delete("/sponsors/{sponsor_id}")
@app.delete("/sponsors/{sponsor_id}/")
def delete_sponsor(sponsor_id: int, db: Session = Depends(get_db)):
    db_sponsor = db.query(models.Sponsor).filter(models.Sponsor.id == sponsor_id).first()
    if not db_sponsor:
        raise HTTPException(status_code=404, detail="Sponsor bulunamadı")
    db.delete(db_sponsor)
    db.commit()
    return {"message": "Sponsor silindi"}

@app.delete("/sponsors", response_model=dict)
@app.delete("/sponsors/", response_model=dict)
def delete_all_sponsors(db: Session = Depends(get_db)):
    db.query(models.Sponsor).delete()
    db.commit()
    return {"message": "Tüm sponsorlar silindi"}