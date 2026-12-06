import base64
import hashlib
import hmac
import json
import os
import secrets
import time
from datetime import datetime, timezone
from fastapi import Depends, HTTPException, Request
from sqlalchemy.orm import Session
from . import models
from .database import SessionLocal

# Desteklenen tüm admin paneli sekme/işlem yetkileri
ALL_PERMISSIONS = [
    "about",
    "features",
    "projects",
    "media",
    "sponsors",
    "faq",
    "social",
    "applications",
    "users",
    "logs",
]

# Hazır rol şablonları (admin panelde tek tıkla seçilir, istenirse kutucuklarla özelleştirilir)
ROLE_TEMPLATES = {
    "captain": {
        "label": "Takım Kaptanı (Tam Yetki)",
        "permissions": list(ALL_PERMISSIONS),
    },
    "media": {
        "label": "Medya & Sosyal Medya Ekibi",
        "permissions": ["media", "social"],
    },
    "sponsors": {
        "label": "Sponsorluk & Kurumsal Ekip",
        "permissions": ["sponsors", "social"],
    },
    "applications": {
        "label": "Başvuru / İK Sorumlusu",
        "permissions": ["applications"],
    },
    "content": {
        "label": "İçerik & Proje Editörü",
        "permissions": ["about", "features", "projects", "media", "faq"],
    },
    "custom": {
        "label": "Özel Yetki",
        "permissions": [],
    },
}

# Ayar anahtarlarının gerektirdiği yetkiler
SETTING_PERMISSION_MAP = {
    "site_about_text": "about",
    "site_about_text_en": "about",
    "site_hero_title1": "about",
    "site_hero_title1_en": "about",
    "site_hero_title2": "about",
    "site_hero_title2_en": "about",
    "site_feature_cards": "features",
    "site_social_links": "social",
    "site_contact_info": "social",
    "site_sponsors": "sponsors",
    "site_faqs": "faq",
    "site_seasonal_theme": "about",
    "site_media_locations": "media",
    "site_apps_open": "applications",
    "site_teams": "applications",
}

TOKEN_TTL_SECONDS = 24 * 60 * 60  # 24 saat
PBKDF2_ITERATIONS = 260_000
MAX_AUDIT_LOGS = 500


def get_primary_admin_credentials():
    """Ana süper admin bilgilerini yalnızca ortam değişkenlerinden (Render Secrets) okur."""
    has_prod_db = bool(os.getenv("DATABASE_URL"))
    username = os.getenv("ADMIN_USERNAME")
    password = os.getenv("ADMIN_PASSWORD")
    if username and password:
        return username, password
    if not has_prod_db:
        # Yalnızca yerel geliştirmede (SQLite) env tanımlı değilse izin ver
        return username or "admin", password or "admin"
    return None, None


def _get_signing_key() -> bytes:
    secret = os.getenv("AUTH_SECRET")
    if not secret:
        seed = "|".join([
            os.getenv("ADMIN_PASSWORD", "local-dev-only"),
            os.getenv("ADMIN_USERNAME", "admin"),
            os.getenv("DATABASE_URL", "sqlite"),
            "tufan-rbac-v1",
        ])
        secret = hashlib.sha256(seed.encode("utf-8")).hexdigest()
    return secret.encode("utf-8")


def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt.encode("utf-8"),
        PBKDF2_ITERATIONS,
    )
    return f"pbkdf2_sha256${PBKDF2_ITERATIONS}${salt}${dk.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        scheme, iter_str, salt, expected_hex = stored_hash.split("$", 3)
        if scheme != "pbkdf2_sha256":
            return False
        iterations = int(iter_str)
        dk = hashlib.pbkdf2_hmac(
            "sha256",
            password.encode("utf-8"),
            salt.encode("utf-8"),
            iterations,
        )
        return hmac.compare_digest(dk.hex(), expected_hex)
    except Exception:
        return False


def sanitize_permissions(perms) -> list:
    if not isinstance(perms, list):
        return []
    seen = set()
    cleaned = []
    for p in perms:
        if isinstance(p, str) and p in ALL_PERMISSIONS and p not in seen:
            seen.add(p)
            cleaned.append(p)
    return cleaned


def parse_permissions_json(raw: str) -> list:
    try:
        parsed = json.loads(raw or "[]")
        return sanitize_permissions(parsed)
    except Exception:
        return []


def _password_fingerprint(secret_material: str) -> str:
    """Tek yönlü kısa parmak izi — şifre değiştiğinde eski token'ları anında geçersiz kılar."""
    return hashlib.sha256((secret_material or "").encode("utf-8")).hexdigest()[:16]


def create_session_token(
    username: str,
    is_super_admin: bool,
    user_id: int = 0,
    pw_material: str = "",
) -> str:
    payload = {
        "sub": username,
        "super": bool(is_super_admin),
        "uid": int(user_id),
        "pwv": _password_fingerprint(pw_material),
        "exp": int(time.time()) + TOKEN_TTL_SECONDS,
    }
    raw_bytes = json.dumps(payload, separators=(",", ":")).encode("utf-8")
    payload_b64 = base64.urlsafe_b64encode(raw_bytes).decode("ascii").rstrip("=")
    sig = hmac.new(_get_signing_key(), payload_b64.encode("ascii"), hashlib.sha256).hexdigest()
    return f"{payload_b64}.{sig}"


def decode_session_token(token: str):
    if not token or "." not in token:
        return None
    try:
        payload_b64, provided_sig = token.rsplit(".", 1)
        expected_sig = hmac.new(
            _get_signing_key(), payload_b64.encode("ascii"), hashlib.sha256
        ).hexdigest()
        if not hmac.compare_digest(provided_sig, expected_sig):
            return None
        padding = "=" * (-len(payload_b64) % 4)
        payload = json.loads(base64.urlsafe_b64decode(payload_b64 + padding).decode("utf-8"))
        if int(payload.get("exp", 0)) < int(time.time()):
            return None
        return payload
    except Exception:
        return None


def extract_token_from_request(request: Request, query_token: str = "") -> str:
    auth_header = request.headers.get("authorization") or ""
    if auth_header.lower().startswith("bearer "):
        return auth_header[7:].strip()
    custom_header = request.headers.get("x-admin-token") or ""
    if custom_header.strip():
        return custom_header.strip()
    return (query_token or "").strip()


def get_client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


def serialize_admin_user(user: models.AdminUser) -> dict:
    perms = parse_permissions_json(user.permissions)
    return {
        "id": user.id,
        "username": user.username,
        "display_name": user.display_name,
        "role_template": user.role_template,
        "role_label": user.role_label,
        "permissions": perms,
        "is_super_admin": False,
        "is_active": bool(user.is_active),
        "created_at": user.created_at,
    }


def build_super_admin_info(username: str) -> dict:
    return {
        "id": 0,
        "username": username,
        "display_name": "Takım Kaptanı",
        "role_template": "captain",
        "role_label": "Takım Kaptanı (Süper Admin)",
        "permissions": list(ALL_PERMISSIONS),
        "is_super_admin": True,
        "is_active": True,
        "created_at": None,
    }


def resolve_admin_from_token(token: str, db: Session):
    payload = decode_session_token(token)
    if not payload:
        return None
    username = payload.get("sub")
    token_pwv = payload.get("pwv", "")
    if not token_pwv:
        return None
    if payload.get("super"):
        primary_user, primary_pass = get_primary_admin_credentials()
        if (
            primary_user
            and primary_pass
            and hmac.compare_digest(username or "", primary_user)
            and hmac.compare_digest(token_pwv, _password_fingerprint(primary_pass))
        ):
            return build_super_admin_info(primary_user)
        return None

    uid = payload.get("uid")
    db_user = db.query(models.AdminUser).filter(models.AdminUser.id == uid).first()
    if not db_user or not db_user.is_active:
        return None
    if db_user.username != username:
        return None
    if not hmac.compare_digest(token_pwv, _password_fingerprint(db_user.password_hash)):
        return None
    return serialize_admin_user(db_user)


def _get_db_dep():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def get_current_admin(request: Request, db: Session = Depends(_get_db_dep)) -> dict:
    token = extract_token_from_request(request)
    admin = resolve_admin_from_token(token, db)
    if not admin:
        raise HTTPException(status_code=401, detail="Oturum geçersiz veya süresi dolmuş. Lütfen tekrar giriş yapın.")
    return admin


def require_permission(permission: str):
    def _checker(admin: dict = Depends(get_current_admin)) -> dict:
        if admin.get("is_super_admin") or permission in admin.get("permissions", []):
            return admin
        raise HTTPException(
            status_code=403,
            detail="Bu işlem için yetkiniz bulunmamaktadır.",
        )
    return _checker


def record_audit_log(
    db: Session,
    admin: dict,
    request: Request,
    action: str,
    resource: str,
    detail: str,
):
    try:
        entry = models.AuditLog(
            actor_username=admin.get("username", "unknown"),
            actor_name=admin.get("display_name", "Yetkili"),
            role_label=admin.get("role_label", "Yetkili"),
            action=action,
            resource=resource,
            detail=detail,
            ip_address=get_client_ip(request) if request else None,
            created_at=datetime.now(timezone.utc).isoformat(),
        )
        db.add(entry)
        db.commit()

        # En fazla MAX_AUDIT_LOGS kayıt tut (veritabanı şişmesini önle)
        total = db.query(models.AuditLog).count()
        if total > MAX_AUDIT_LOGS:
            overflow = total - MAX_AUDIT_LOGS
            oldest_ids = [
                row[0]
                for row in db.query(models.AuditLog.id)
                .order_by(models.AuditLog.id.asc())
                .limit(overflow)
                .all()
            ]
            if oldest_ids:
                db.query(models.AuditLog).filter(models.AuditLog.id.in_(oldest_ids)).delete(
                    synchronize_session=False
                )
                db.commit()
    except Exception:
        db.rollback()

