import hmac
import json
import os
import re
import time
from datetime import date, datetime, timezone
from fastapi import FastAPI, Depends, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
from sqlalchemy import func, text
from sqlalchemy.orm import Session
from . import auth, models, schemas
from .database import SessionLocal, engine

# Veritabanı tablolarını otomatik oluştur (projects, media, applications, settings, sponsors, admin_users, audit_logs)
models.Base.metadata.create_all(bind=engine)

# Mevcut tablolara eksik sütunları ayrı transaction'larda güvenle ekle
# (PostgreSQL'de bir hata aynı transaction'daki sonraki ALTER TABLE komutlarını iptal eder)
for _migration_sql in (
    "ALTER TABLE applications ADD COLUMN admin_note VARCHAR;",
    "ALTER TABLE applications ADD COLUMN team VARCHAR;",
    "ALTER TABLE media ADD COLUMN location VARCHAR;",
):
    try:
        with engine.begin() as conn:
            conn.execute(text(_migration_sql))
    except Exception:
        pass

# Rate Limiter (IP bazlı istek sınırlaması)
limiter = Limiter(key_func=get_remote_address)

app = FastAPI(title="TUFAN Web API")
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# --- CORS AYARLARI BAŞLANGICI (Domain Kısıtlamalı) ---
_DEFAULT_CORS_ORIGINS = [
    "https://tufanelektromobil.com",
    "https://www.tufanelektromobil.com",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]
_EXTRA_CORS_ORIGINS = [
    o.strip() for o in os.getenv("ALLOWED_ORIGINS", "").split(",") if o.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=_DEFAULT_CORS_ORIGINS + _EXTRA_CORS_ORIGINS,
    allow_origin_regex=(
        r"^https://[a-zA-Z0-9-]*tufan[a-zA-Z0-9-]*\.vercel\.app$"
        r"|^http://(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?$"
    ),
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-Admin-Token"],
)
# --- CORS AYARLARI BİTİŞİ ---


# Güvenlik HTTP başlıkları middleware'i
@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    return response


# Brute-force saldırı koruması (hem IP hem kullanıcı adı bazlı deneme takibi ve kilitleme)
LOGIN_ATTEMPTS = {}
ACCOUNT_LOGIN_ATTEMPTS = {}
MAX_LOGIN_ATTEMPTS = 5
LOCKOUT_DURATION_SECONDS = 15 * 60  # 15 dakika
MAX_TRACKED_LOCKOUT_KEYS = 5000


def _cleanup_attempt_store(store: dict, now: float):
    if len(store) > MAX_TRACKED_LOCKOUT_KEYS:
        expired_keys = [
            k for k, v in store.items()
            if v.get("lockout_until", 0) <= now and (now - v.get("last_attempt", 0)) > 3600
        ]
        for k in expired_keys:
            store.pop(k, None)
        if len(store) > MAX_TRACKED_LOCKOUT_KEYS:
            store.clear()


def _check_lockout(store: dict, key: str, now: float):
    data = store.get(key)
    if not data:
        return None, 0
    lock_until = data.get("lockout_until", 0)
    if lock_until > now:
        return data, int(lock_until - now)
    if now - data.get("last_attempt", 0) > 3600:
        store.pop(key, None)
        return None, 0
    return data, 0


def _record_failed_attempt(store: dict, key: str, now: float) -> tuple:
    _cleanup_attempt_store(store, now)
    data = store.get(key)
    if not data:
        data = {"attempts": 1, "lockout_until": 0, "last_attempt": now}
        store[key] = data
    else:
        data["attempts"] = data.get("attempts", 0) + 1
        data["last_attempt"] = now

    remaining = MAX_LOGIN_ATTEMPTS - data["attempts"]
    if remaining <= 0:
        data["lockout_until"] = now + LOCKOUT_DURATION_SECONDS
        return True, 0
    return False, remaining

USERNAME_RE = re.compile(r"^[a-zA-Z0-9._-]{3,32}$")

SETTING_LABELS = {
    "site_about_text": "Biz Kimiz metni",
    "site_about_text_en": "Biz Kimiz metni (EN)",
    "site_hero_title1": "Ana başlık (1. satır)",
    "site_hero_title1_en": "Ana başlık (1. satır EN)",
    "site_hero_title2": "Ana başlık (2. satır)",
    "site_hero_title2_en": "Ana başlık (2. satır EN)",
    "site_feature_cards": "Özellik kartları",
    "site_social_links": "Sosyal medya linkleri",
    "site_contact_info": "İletişim ve lab konumu",
    "site_sponsors": "Sponsor listesi ayarı",
    "site_faqs": "Sıkça sorulan sorular (S.S.S.)",
    "site_seasonal_theme": "Yılbaşı / Sezonluk tema ayarı",
    "site_media_locations": "Medya konumları",
    "site_apps_open": "Başvuru açıklık durumu",
    "site_teams": "Başvuru ekipleri listesi",
}


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# Health check endpoint — Cron job ve uptime monitor için
@app.get("/health")
@app.get("/health/")
def health_check():
    return {"status": "ok"}


# Admin Login Endpoint (Brute-force korumalı: IP + Hesap bazlı 5 deneme / 15 dk kilit)
@app.post("/login", response_model=schemas.LoginResponse)
@app.post("/login/", response_model=schemas.LoginResponse)
@limiter.limit("20/minute")
def login(request: Request, req: schemas.LoginRequest, db: Session = Depends(get_db)):
    client_ip = auth.get_client_ip(request)
    input_user = (req.username or "").strip()
    user_key = input_user.lower()
    input_pass = req.password or ""
    now = time.time()

    # 1. Hem IP hem de kullanıcı adı bazlı kilit kontrolü
    _, ip_lock_rem = _check_lockout(LOGIN_ATTEMPTS, client_ip, now)
    _, acc_lock_rem = _check_lockout(ACCOUNT_LOGIN_ATTEMPTS, user_key, now) if user_key else (None, 0)
    active_lock_rem = max(ip_lock_rem, acc_lock_rem)
    if active_lock_rem > 0:
        remaining_minutes = max(1, (active_lock_rem + 59) // 60)
        return {
            "success": False,
            "token": None,
            "locked": True,
            "remaining_seconds": active_lock_rem,
            "message": f"Çok fazla hatalı deneme yaptınız. Güvenlik nedeniyle girişiniz {remaining_minutes} dakika boyunca kilitlendi.",
            "user": None,
        }

    # 2A. Ana Süper Admin (Takım Kaptanı — ortam değişkenlerinden)
    primary_user, primary_pass = auth.get_primary_admin_credentials()
    if (
        primary_user
        and primary_pass
        and hmac.compare_digest(input_user, primary_user)
        and hmac.compare_digest(input_pass, primary_pass)
    ):
        LOGIN_ATTEMPTS.pop(client_ip, None)
        if user_key:
            ACCOUNT_LOGIN_ATTEMPTS.pop(user_key, None)
        user_info = auth.build_super_admin_info(primary_user)
        token = auth.create_session_token(
            primary_user,
            is_super_admin=True,
            user_id=0,
            pw_material=primary_pass,
        )
        auth.record_audit_log(db, user_info, request, "login", "auth", "Yönetici paneline giriş yapıldı")
        return {
            "success": True,
            "token": token,
            "locked": False,
            "remaining_seconds": 0,
            "message": "Giriş başarılı",
            "user": user_info,
        }

    # 2B. Veritabanındaki yetkili kullanıcı hesapları (PBKDF2-SHA256 hash doğrulaması)
    db_user = (
        db.query(models.AdminUser)
        .filter(func.lower(models.AdminUser.username) == user_key)
        .first()
    )
    if db_user and auth.verify_password(input_pass, db_user.password_hash):
        if not db_user.is_active:
            return {
                "success": False,
                "token": None,
                "locked": False,
                "remaining_seconds": 0,
                "message": "Bu hesap pasif durumdadır. Takım kaptanı ile iletişime geçin.",
                "user": None,
            }
        LOGIN_ATTEMPTS.pop(client_ip, None)
        if user_key:
            ACCOUNT_LOGIN_ATTEMPTS.pop(user_key, None)
        user_info = auth.serialize_admin_user(db_user)
        token = auth.create_session_token(
            db_user.username,
            is_super_admin=False,
            user_id=db_user.id,
            pw_material=db_user.password_hash,
        )
        auth.record_audit_log(db, user_info, request, "login", "auth", "Yönetici paneline giriş yapıldı")
        return {
            "success": True,
            "token": token,
            "locked": False,
            "remaining_seconds": 0,
            "message": "Giriş başarılı",
            "user": user_info,
        }

    # 3. Hatalı deneme kaydı (hem IP hem kullanıcı adı için)
    ip_locked, ip_rem = _record_failed_attempt(LOGIN_ATTEMPTS, client_ip, now)
    acc_locked, acc_rem = (
        _record_failed_attempt(ACCOUNT_LOGIN_ATTEMPTS, user_key, now) if user_key else (False, MAX_LOGIN_ATTEMPTS)
    )

    if ip_locked or acc_locked:
        return {
            "success": False,
            "token": None,
            "locked": True,
            "remaining_seconds": LOCKOUT_DURATION_SECONDS,
            "message": f"5 kez hatalı giriş yapıldı. Güvenlik nedeniyle {LOCKOUT_DURATION_SECONDS // 60} dakika boyunca kilitlendiniz.",
            "user": None,
        }

    remaining = min(ip_rem, acc_rem)
    return {
        "success": False,
        "token": None,
        "locked": False,
        "remaining_seconds": 0,
        "message": f"Hatalı kullanıcı adı veya şifre! Kalan deneme hakkı: {remaining}",
        "user": None,
    }


# Token Doğrulama & Aktif Oturum Bilgisi
@app.get("/verify-token")
@app.get("/verify-token/")
def verify_token(request: Request, token: str = Query(default=""), db: Session = Depends(get_db)):
    resolved_token = auth.extract_token_from_request(request, token)
    admin = auth.resolve_admin_from_token(resolved_token, db)
    if admin:
        return {"valid": True, "user": admin}
    return {"valid": False, "user": None}


@app.get("/me")
@app.get("/me/")
def get_me(admin: dict = Depends(auth.get_current_admin)):
    return {"valid": True, "user": admin}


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


# 2. PROJE EKLEME (POST - Yetki: projects)
@app.post("/projeler", response_model=schemas.Project)
@app.post("/projeler/", response_model=schemas.Project)
def proje_olustur(
    request: Request,
    proje: schemas.ProjectCreate,
    db: Session = Depends(get_db),
    admin: dict = Depends(auth.require_permission("projects")),
):
    yeni_proje = models.Project(**proje.model_dump())
    db.add(yeni_proje)
    db.commit()
    db.refresh(yeni_proje)
    auth.record_audit_log(db, admin, request, "create", "projects", f"Yeni proje eklendi: {yeni_proje.title}")
    return yeni_proje


# 3. PROJELERİ LİSTELEME (GET - Herkese açık)
@app.get("/projeler", response_model=list[schemas.Project])
@app.get("/projeler/", response_model=list[schemas.Project])
def projeleri_listele(db: Session = Depends(get_db)):
    return db.query(models.Project).all()


# 4. PROJE GÜNCELLEME (PUT - Yetki: projects)
@app.put("/projeler/{proje_id}", response_model=schemas.Project)
@app.put("/projeler/{proje_id}/", response_model=schemas.Project)
def proje_guncelle(
    request: Request,
    proje_id: int,
    proje: schemas.ProjectCreate,
    db: Session = Depends(get_db),
    admin: dict = Depends(auth.require_permission("projects")),
):
    db_proje = db.query(models.Project).filter(models.Project.id == proje_id).first()
    if not db_proje:
        raise HTTPException(status_code=404, detail="Proje bulunamadı")

    for key, value in proje.model_dump().items():
        setattr(db_proje, key, value)

    db.commit()
    db.refresh(db_proje)
    auth.record_audit_log(db, admin, request, "update", "projects", f"Proje güncellendi: {db_proje.title}")
    return db_proje


# 5. PROJE SİLME (DELETE - Yetki: projects)
@app.delete("/projeler/{proje_id}")
@app.delete("/projeler/{proje_id}/")
def proje_sil(
    request: Request,
    proje_id: int,
    db: Session = Depends(get_db),
    admin: dict = Depends(auth.require_permission("projects")),
):
    db_proje = db.query(models.Project).filter(models.Project.id == proje_id).first()
    if not db_proje:
        raise HTTPException(status_code=404, detail="Proje bulunamadı")

    title = db_proje.title
    db.delete(db_proje)
    db.commit()
    auth.record_audit_log(db, admin, request, "delete", "projects", f"Proje silindi: {title}")
    return {"message": "Proje silindi"}


# 6. TÜM PROJELERİ SİLME (DELETE ALL - Yetki: projects)
@app.delete("/projeler")
@app.delete("/projeler/")
def projeleri_sil(
    request: Request,
    db: Session = Depends(get_db),
    admin: dict = Depends(auth.require_permission("projects")),
):
    db.query(models.Project).delete()
    db.commit()
    auth.record_audit_log(db, admin, request, "delete_all", "projects", "Tüm projeler silindi")
    return {"message": "Tüm projeler silindi"}


# --- MEDYA / ETKİNLİK ENDPOINT'LERİ ---
@app.get("/media", response_model=list[schemas.Media])
@app.get("/media/", response_model=list[schemas.Media])
def medyala_listele(db: Session = Depends(get_db)):
    items = db.query(models.Media).all()
    return [
        {
            "id": item.id,
            "title": item.title,
            "date": item.date,
            "location": item.location,
            "image_url": item.image_url,
            "imageUrl": item.image_url,
            "description": item.description,
        }
        for item in items
    ]


@app.post("/media", response_model=schemas.Media)
@app.post("/media/", response_model=schemas.Media)
def medya_olustur(
    request: Request,
    medya: schemas.MediaCreate,
    db: Session = Depends(get_db),
    admin: dict = Depends(auth.require_permission("media")),
):
    m_dict = medya.model_dump()
    img = m_dict.get("imageUrl") or m_dict.get("image_url") or ""
    yeni_medya = models.Media(
        title=m_dict.get("title"),
        date=m_dict.get("date"),
        location=m_dict.get("location"),
        image_url=img,
        description=m_dict.get("description"),
    )
    db.add(yeni_medya)
    db.commit()
    db.refresh(yeni_medya)
    auth.record_audit_log(db, admin, request, "create", "media", f"Yeni medya/etkinlik eklendi: {yeni_medya.title}")
    return {
        "id": yeni_medya.id,
        "title": yeni_medya.title,
        "date": yeni_medya.date,
        "location": yeni_medya.location,
        "image_url": yeni_medya.image_url,
        "imageUrl": yeni_medya.image_url,
        "description": yeni_medya.description,
    }


@app.put("/media/{media_id}", response_model=schemas.Media)
@app.put("/media/{media_id}/", response_model=schemas.Media)
def medya_guncelle(
    request: Request,
    media_id: int,
    medya: schemas.MediaCreate,
    db: Session = Depends(get_db),
    admin: dict = Depends(auth.require_permission("media")),
):
    db_medya = db.query(models.Media).filter(models.Media.id == media_id).first()
    if not db_medya:
        raise HTTPException(status_code=404, detail="Medya bulunamadı")
    m_dict = medya.model_dump()
    if "title" in m_dict and m_dict["title"] is not None:
        db_medya.title = m_dict["title"]
    if "date" in m_dict and m_dict["date"] is not None:
        db_medya.date = m_dict["date"]
    if "location" in m_dict and m_dict["location"] is not None:
        db_medya.location = m_dict["location"]
    if "description" in m_dict and m_dict["description"] is not None:
        db_medya.description = m_dict["description"]
    img = m_dict.get("imageUrl") or m_dict.get("image_url")
    if img is not None:
        db_medya.image_url = img

    db.commit()
    db.refresh(db_medya)
    auth.record_audit_log(db, admin, request, "update", "media", f"Medya/etkinlik güncellendi: {db_medya.title}")
    return {
        "id": db_medya.id,
        "title": db_medya.title,
        "date": db_medya.date,
        "location": db_medya.location,
        "image_url": db_medya.image_url,
        "imageUrl": db_medya.image_url,
        "description": db_medya.description,
    }


@app.delete("/media/{media_id}")
@app.delete("/media/{media_id}/")
def medya_sil(
    request: Request,
    media_id: int,
    db: Session = Depends(get_db),
    admin: dict = Depends(auth.require_permission("media")),
):
    db_medya = db.query(models.Media).filter(models.Media.id == media_id).first()
    if not db_medya:
        raise HTTPException(status_code=404, detail="Medya bulunamadı")
    title = db_medya.title
    db.delete(db_medya)
    db.commit()
    auth.record_audit_log(db, admin, request, "delete", "media", f"Medya/etkinlik silindi: {title}")
    return {"message": "Medya silindi"}


@app.delete("/media", response_model=dict)
@app.delete("/media/", response_model=dict)
def tum_medyalari_sil(
    request: Request,
    db: Session = Depends(get_db),
    admin: dict = Depends(auth.require_permission("media")),
):
    db.query(models.Media).delete()
    db.commit()
    auth.record_audit_log(db, admin, request, "delete_all", "media", "Tüm medya ögeleri silindi")
    return {"message": "Tüm medyalar silindi"}


# 7. BAŞVURU EKLEME (POST - Herkese açık, dakikada maks 5 başvuru)
@app.post("/applications", response_model=schemas.Application)
@app.post("/applications/", response_model=schemas.Application)
@limiter.limit("5/minute")
def create_application(request: Request, application: schemas.ApplicationCreate, db: Session = Depends(get_db)):
    db_application = models.Application(**application.model_dump())
    db.add(db_application)
    db.commit()
    db.refresh(db_application)
    return db_application


# 8. BAŞVURULARI LİSTELEME (GET - Yetki: applications — KVKK korumalı)
@app.get("/applications", response_model=list[schemas.Application])
@app.get("/applications/", response_model=list[schemas.Application])
def list_applications(
    db: Session = Depends(get_db),
    admin: dict = Depends(auth.require_permission("applications")),
):
    return db.query(models.Application).all()


# 8.5. BAŞVURU GÜNCELLEME (PUT - Yetki: applications)
@app.put("/applications/{application_id}", response_model=schemas.Application)
@app.put("/applications/{application_id}/", response_model=schemas.Application)
def update_application(
    request: Request,
    application_id: int,
    application_update: schemas.ApplicationUpdate,
    db: Session = Depends(get_db),
    admin: dict = Depends(auth.require_permission("applications")),
):
    db_application = db.query(models.Application).filter(models.Application.id == application_id).first()
    if not db_application:
        raise HTTPException(status_code=404, detail="Başvuru bulunamadı")

    db_application.admin_note = application_update.admin_note
    db.commit()
    db.refresh(db_application)
    auth.record_audit_log(
        db,
        admin,
        request,
        "update",
        "applications",
        f"Başvuru notu güncellendi: {db_application.first_name} {db_application.last_name} (#{application_id})",
    )
    return db_application


# 9. BAŞVURU SİLME (DELETE - Yetki: applications)
@app.delete("/applications/{application_id}")
@app.delete("/applications/{application_id}/")
def delete_application(
    request: Request,
    application_id: int,
    db: Session = Depends(get_db),
    admin: dict = Depends(auth.require_permission("applications")),
):
    db_application = db.query(models.Application).filter(models.Application.id == application_id).first()
    if not db_application:
        raise HTTPException(status_code=404, detail="Başvuru bulunamadı")

    full_name = f"{db_application.first_name} {db_application.last_name}"
    db.delete(db_application)
    db.commit()
    auth.record_audit_log(db, admin, request, "delete", "applications", f"Başvuru silindi: {full_name} (#{application_id})")
    return {"message": "Başvuru silindi"}


# 10. TÜM BAŞVURULARI SİLME (DELETE ALL - Yetki: applications)
@app.delete("/applications", response_model=dict)
@app.delete("/applications/", response_model=dict)
def delete_all_applications(
    request: Request,
    db: Session = Depends(get_db),
    admin: dict = Depends(auth.require_permission("applications")),
):
    db.query(models.Application).delete()
    db.commit()
    auth.record_audit_log(db, admin, request, "delete_all", "applications", "Tüm başvurular silindi")
    return {"message": "Tüm başvurular silindi"}


# 11. AYARLAR (SETTINGS)
@app.get("/settings", response_model=list[schemas.Setting])
@app.get("/settings/", response_model=list[schemas.Setting])
def get_settings(db: Session = Depends(get_db)):
    return db.query(models.Setting).all()


@app.put("/settings/{key}", response_model=schemas.Setting)
@app.put("/settings/{key}/", response_model=schemas.Setting)
def update_setting(
    request: Request,
    key: str,
    setting: schemas.SettingBase,
    db: Session = Depends(get_db),
    admin: dict = Depends(auth.get_current_admin),
):
    required_perm = auth.SETTING_PERMISSION_MAP.get(key)
    if not admin.get("is_super_admin"):
        if not required_perm or required_perm not in admin.get("permissions", []):
            raise HTTPException(status_code=403, detail="Bu ayarı değiştirme yetkiniz bulunmamaktadır.")

    db_setting = db.query(models.Setting).filter(models.Setting.key == key).first()
    if db_setting:
        db_setting.value = setting.value
    else:
        db_setting = models.Setting(key=key, value=setting.value)
        db.add(db_setting)
    db.commit()
    db.refresh(db_setting)

    # Otomatik EN çeviri ve yardımcı senkronizasyon kayıtlarını log kirliliği yapmadan filtrele
    if not key.endswith("_en") and key not in ("site_social_links", "site_media_locations"):
        label = SETTING_LABELS.get(key, key)
        auth.record_audit_log(db, admin, request, "update", required_perm or "settings", f"{label} güncellendi")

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
def create_sponsor(
    request: Request,
    sponsor: schemas.SponsorCreate,
    db: Session = Depends(get_db),
    admin: dict = Depends(auth.require_permission("sponsors")),
):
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
    auth.record_audit_log(
        db,
        admin,
        request,
        "create",
        "sponsors",
        f"Yeni sponsor eklendi: {yeni_sponsor.name}" + (f" (Bitiş: {end_date})" if end_date else " (Süresiz)"),
    )
    return _serialize_sponsor(yeni_sponsor)


@app.put("/sponsors/{sponsor_id}", response_model=schemas.Sponsor)
@app.put("/sponsors/{sponsor_id}/", response_model=schemas.Sponsor)
def update_sponsor(
    request: Request,
    sponsor_id: int,
    sponsor: schemas.SponsorCreate,
    db: Session = Depends(get_db),
    admin: dict = Depends(auth.require_permission("sponsors")),
):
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
    auth.record_audit_log(db, admin, request, "update", "sponsors", f"Sponsor güncellendi: {db_sponsor.name}")
    return _serialize_sponsor(db_sponsor)


@app.delete("/sponsors/{sponsor_id}")
@app.delete("/sponsors/{sponsor_id}/")
def delete_sponsor(
    request: Request,
    sponsor_id: int,
    db: Session = Depends(get_db),
    admin: dict = Depends(auth.require_permission("sponsors")),
):
    db_sponsor = db.query(models.Sponsor).filter(models.Sponsor.id == sponsor_id).first()
    if not db_sponsor:
        raise HTTPException(status_code=404, detail="Sponsor bulunamadı")
    name = db_sponsor.name
    db.delete(db_sponsor)
    db.commit()
    auth.record_audit_log(db, admin, request, "delete", "sponsors", f"Sponsor silindi: {name}")
    return {"message": "Sponsor silindi"}


@app.delete("/sponsors", response_model=dict)
@app.delete("/sponsors/", response_model=dict)
def delete_all_sponsors(
    request: Request,
    db: Session = Depends(get_db),
    admin: dict = Depends(auth.require_permission("sponsors")),
):
    db.query(models.Sponsor).delete()
    db.commit()
    auth.record_audit_log(db, admin, request, "delete_all", "sponsors", "Tüm sponsorlar silindi")
    return {"message": "Tüm sponsorlar silindi"}


# 13. YETKİLİ / HESAP YÖNETİMİ (RBAC - Yetki: users)
@app.get("/admin/users")
@app.get("/admin/users/")
def list_admin_users(
    db: Session = Depends(get_db),
    admin: dict = Depends(auth.require_permission("users")),
):
    rows = db.query(models.AdminUser).order_by(models.AdminUser.id.asc()).all()
    return {
        "users": [auth.serialize_admin_user(u) for u in rows],
        "templates": auth.ROLE_TEMPLATES,
        "all_permissions": auth.ALL_PERMISSIONS,
    }


@app.post("/admin/users", response_model=schemas.AdminUserInfo)
@app.post("/admin/users/", response_model=schemas.AdminUserInfo)
def create_admin_user(
    request: Request,
    payload: schemas.AdminUserCreate,
    db: Session = Depends(get_db),
    admin: dict = Depends(auth.require_permission("users")),
):
    username = (payload.username or "").strip().lower()
    display_name = (payload.display_name or "").strip()
    password = payload.password or ""

    if not USERNAME_RE.match(username):
        raise HTTPException(
            status_code=400,
            detail="Kullanıcı adı 3-32 karakter olmalı ve sadece harf, rakam, nokta, alt çizgi veya tire içermelidir.",
        )
    if not display_name:
        raise HTTPException(status_code=400, detail="Ad Soyad alanı boş bırakılamaz.")
    if len(password) < 6:
        raise HTTPException(status_code=400, detail="Şifre en az 6 karakter olmalıdır.")

    primary_user, _ = auth.get_primary_admin_credentials()
    if primary_user and username == primary_user.lower():
        raise HTTPException(status_code=400, detail="Bu kullanıcı adı ana süper admin hesabı için ayrılmıştır.")

    existing = (
        db.query(models.AdminUser)
        .filter(func.lower(models.AdminUser.username) == username)
        .first()
    )
    if existing:
        raise HTTPException(status_code=400, detail="Bu kullanıcı adı zaten kayıtlı.")

    template_key = payload.role_template if payload.role_template in auth.ROLE_TEMPLATES else "custom"
    perms = auth.sanitize_permissions(payload.permissions)
    if not perms and template_key != "custom":
        perms = list(auth.ROLE_TEMPLATES[template_key]["permissions"])
    if not perms:
        raise HTTPException(status_code=400, detail="En az bir yetki sekmesi seçmelisiniz.")

    # Süper admin olmayan biri başka birine 'users' yetkisi veremesin
    if not admin.get("is_super_admin") and "users" in perms:
        perms = [p for p in perms if p != "users"]

    role_label = (payload.role_label or "").strip() or auth.ROLE_TEMPLATES[template_key]["label"]

    new_user = models.AdminUser(
        username=username,
        display_name=display_name,
        password_hash=auth.hash_password(password),
        role_template=template_key,
        role_label=role_label,
        permissions=json.dumps(perms),
        is_active=1 if payload.is_active else 0,
        created_at=datetime.now(timezone.utc).isoformat(),
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    auth.record_audit_log(
        db,
        admin,
        request,
        "create",
        "users",
        f"Yeni yetkili oluşturuldu: {display_name} (@{username}) — {role_label}",
    )
    return auth.serialize_admin_user(new_user)


@app.put("/admin/users/{user_id}", response_model=schemas.AdminUserInfo)
@app.put("/admin/users/{user_id}/", response_model=schemas.AdminUserInfo)
def update_admin_user(
    request: Request,
    user_id: int,
    payload: schemas.AdminUserUpdate,
    db: Session = Depends(get_db),
    admin: dict = Depends(auth.require_permission("users")),
):
    db_user = db.query(models.AdminUser).filter(models.AdminUser.id == user_id).first()
    if not db_user:
        raise HTTPException(status_code=404, detail="Yetkili kullanıcı bulunamadı.")

    if payload.display_name is not None and payload.display_name.strip():
        db_user.display_name = payload.display_name.strip()

    if payload.role_template is not None and payload.role_template in auth.ROLE_TEMPLATES:
        db_user.role_template = payload.role_template

    if payload.role_label is not None and payload.role_label.strip():
        db_user.role_label = payload.role_label.strip()
    elif payload.role_template in auth.ROLE_TEMPLATES:
        db_user.role_label = auth.ROLE_TEMPLATES[payload.role_template]["label"]

    if payload.permissions is not None:
        perms = auth.sanitize_permissions(payload.permissions)
        if not perms:
            raise HTTPException(status_code=400, detail="En az bir yetki sekmesi seçmelisiniz.")
        if not admin.get("is_super_admin") and "users" in perms:
            perms = [p for p in perms if p != "users"]
        db_user.permissions = json.dumps(perms)

    if payload.is_active is not None:
        db_user.is_active = 1 if payload.is_active else 0

    password_changed = False
    if payload.password is not None and payload.password != "":
        if len(payload.password) < 6:
            raise HTTPException(status_code=400, detail="Yeni şifre en az 6 karakter olmalıdır.")
        db_user.password_hash = auth.hash_password(payload.password)
        password_changed = True

    db.commit()
    db.refresh(db_user)

    suffix = " (şifre yenilendi)" if password_changed else ""
    auth.record_audit_log(
        db,
        admin,
        request,
        "update",
        "users",
        f"Yetkili güncellendi: {db_user.display_name} (@{db_user.username}) — {db_user.role_label}{suffix}",
    )
    return auth.serialize_admin_user(db_user)


@app.delete("/admin/users/{user_id}")
@app.delete("/admin/users/{user_id}/")
def delete_admin_user(
    request: Request,
    user_id: int,
    db: Session = Depends(get_db),
    admin: dict = Depends(auth.require_permission("users")),
):
    db_user = db.query(models.AdminUser).filter(models.AdminUser.id == user_id).first()
    if not db_user:
        raise HTTPException(status_code=404, detail="Yetkili kullanıcı bulunamadı.")

    if admin.get("id") == db_user.id:
        raise HTTPException(status_code=400, detail="Kendi hesabınızı silemezsiniz.")

    label = f"{db_user.display_name} (@{db_user.username})"
    db.delete(db_user)
    db.commit()
    auth.record_audit_log(db, admin, request, "delete", "users", f"Yetkili hesabı silindi: {label}")
    return {"message": "Yetkili kullanıcı silindi"}


# 14. İŞLEM GEÇMİŞİ (AUDIT LOGS - Yetki: logs)
@app.get("/admin/logs", response_model=list[schemas.AuditLogItem])
@app.get("/admin/logs/", response_model=list[schemas.AuditLogItem])
def list_audit_logs(
    resource: str = Query(default=""),
    limit: int = Query(default=150, ge=1, le=500),
    db: Session = Depends(get_db),
    admin: dict = Depends(auth.require_permission("logs")),
):
    query = db.query(models.AuditLog)
    if resource and resource != "all":
        query = query.filter(models.AuditLog.resource == resource)
    return query.order_by(models.AuditLog.id.desc()).limit(limit).all()


@app.delete("/admin/logs", response_model=dict)
@app.delete("/admin/logs/", response_model=dict)
def clear_audit_logs(
    request: Request,
    db: Session = Depends(get_db),
    admin: dict = Depends(auth.require_permission("logs")),
):
    db.query(models.AuditLog).delete()
    db.commit()
    auth.record_audit_log(db, admin, request, "delete_all", "logs", "İşlem geçmişi temizlendi")
    return {"message": "İşlem geçmişi temizlendi"}
