// Admin Panel RBAC (Role-Based Access Control) helpers & role templates.
// No credentials or passwords are ever stored in source code.

export const PERMISSION_ITEMS = [
  { key: 'about', label: 'Biz Kimiz', desc: 'Ana başlıklar ve takım açıklaması' },
  { key: 'features', label: 'Özellik Kartları', desc: 'Ana sayfa öne çıkan kartlar' },
  { key: 'projects', label: 'Projeler', desc: 'Proje ekleme, düzenleme ve silme' },
  { key: 'media', label: 'Medya', desc: 'Etkinlik fotoğrafları, tarih ve konumlar' },
  { key: 'sponsors', label: 'Sponsorlar', desc: 'Süreli sponsor ekleme ve düzenleme' },
  { key: 'faq', label: 'S.S.S.', desc: 'Sıkça sorulan sorular ve cevapları' },
  { key: 'social', label: 'İletişim', desc: 'E-posta, sosyal medya ve lab konumu' },
  { key: 'applications', label: 'Gelen Başvurular', desc: 'Başvuruları görüntüleme, indirme ve ekip ayarları' },
  { key: 'users', label: 'Yetkililer', desc: 'Yeni admin hesabı oluşturma ve yetki atama' },
  { key: 'logs', label: 'İşlem Geçmişi', desc: 'Kimin ne zaman ne değiştirdiğini görme' },
];

export const ALL_PERMISSION_KEYS = PERMISSION_ITEMS.map(item => item.key);

export const ROLE_TEMPLATES = {
  captain: {
    key: 'captain',
    label: 'Takım Kaptanı (Tam Yetki)',
    permissions: [...ALL_PERMISSION_KEYS],
  },
  media: {
    key: 'media',
    label: 'Medya & Sosyal Medya Ekibi',
    permissions: ['media', 'social'],
  },
  sponsors: {
    key: 'sponsors',
    label: 'Sponsorluk & Kurumsal Ekip',
    permissions: ['sponsors', 'social'],
  },
  applications: {
    key: 'applications',
    label: 'Başvuru / İK Sorumlusu',
    permissions: ['applications'],
  },
  content: {
    key: 'content',
    label: 'İçerik & Proje Editörü',
    permissions: ['about', 'features', 'projects', 'media', 'faq'],
  },
  custom: {
    key: 'custom',
    label: 'Özel Yetki',
    permissions: [],
  },
};

export function getAdminToken() {
  try {
    return localStorage.getItem('admin_token') || '';
  } catch {
    return '';
  }
}

export function getAuthHeaders(includeJsonContentType = false) {
  const headers = {};
  if (includeJsonContentType) {
    headers['Content-Type'] = 'application/json';
  }
  const token = getAdminToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

export function getStoredAdminUser() {
  try {
    const raw = localStorage.getItem('admin_user');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

export function setStoredAdminSession(token, user) {
  try {
    if (token) localStorage.setItem('admin_token', token);
    if (user) {
      localStorage.setItem('admin_user', JSON.stringify(user));
    } else {
      // Eski backend uyumluluğu (henüz /login user nesnesi dönmüyorsa)
      localStorage.setItem(
        'admin_user',
        JSON.stringify({
          id: 0,
          username: 'admin',
          display_name: 'Takım Kaptanı',
          role_template: 'captain',
          role_label: 'Takım Kaptanı (Süper Admin)',
          permissions: [...ALL_PERMISSION_KEYS],
          is_super_admin: true,
        })
      );
    }
  } catch {
    // ignore storage errors
  }
}

export function clearAdminSession() {
  try {
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_user');
  } catch {
    // ignore
  }
}

export function hasPermission(user, permissionKey) {
  if (!user) return false;
  if (user.is_super_admin) return true;
  return Array.isArray(user.permissions) && user.permissions.includes(permissionKey);
}

export function formatAuditTimestamp(isoStr) {
  if (!isoStr) return '';
  try {
    const dt = new Date(isoStr);
    if (Number.isNaN(dt.getTime())) return isoStr;
    return dt.toLocaleString('tr-TR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return isoStr;
  }
}

