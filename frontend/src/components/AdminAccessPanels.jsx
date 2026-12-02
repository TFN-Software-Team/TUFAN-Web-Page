import React, { useState, useEffect } from 'react';
import {
  Shield, Users, Plus, Edit, Trash2, X, CheckCircle, XCircle,
  Clock, RefreshCw, History, Lock, KeyRound, Filter
} from 'lucide-react';
import API_BASE from '../config';
import {
  PERMISSION_ITEMS,
  ROLE_TEMPLATES,
  getAuthHeaders,
  formatAuditTimestamp
} from '../utils/adminAuth';

const RESOURCE_LABELS = {
  all: 'Tümü',
  auth: 'Giriş',
  about: 'Biz Kimiz',
  features: 'Özellik Kartları',
  projects: 'Projeler',
  media: 'Medya',
  sponsors: 'Sponsorlar',
  social: 'İletişim',
  applications: 'Başvurular',
  users: 'Yetkililer',
  logs: 'Loglar',
};

const ACTION_BADGES = {
  login: { label: 'Giriş', color: '#2563eb', bg: 'rgba(37, 99, 235, 0.12)' },
  create: { label: 'Eklendi', color: '#10b981', bg: 'rgba(16, 185, 129, 0.12)' },
  update: { label: 'Güncellendi', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.12)' },
  delete: { label: 'Silindi', color: '#ef4444', bg: 'rgba(239, 68, 68, 0.12)' },
  delete_all: { label: 'Toplu Silme', color: '#dc2626', bg: 'rgba(220, 38, 38, 0.14)' },
};

export function AdminUsersPanel({ adminUser, onRequestConfirm }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  const [form, setForm] = useState({
    username: '',
    display_name: '',
    password: '',
    role_template: 'media',
    role_label: ROLE_TEMPLATES.media.label,
    permissions: [...ROLE_TEMPLATES.media.permissions],
    is_active: true,
  });

  const fetchUsers = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch(`${API_BASE}/admin/users/`, {
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        const data = await res.json();
        setUsers(Array.isArray(data?.users) ? data.users : []);
      } else if (res.status === 404) {
        setErrorMsg('Yetkili yönetim API\'si henüz canlı backend sunucusunda aktif değil (main merge sonrası otomatik devreye girer).');
      } else {
        const err = await res.json().catch(() => ({}));
        setErrorMsg(err.detail || 'Yetkili listesi yüklenemedi.');
      }
    } catch {
      setErrorMsg('Sunucuya bağlanılamadı.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const openModal = (user = null) => {
    if (user) {
      setEditingUser(user);
      setForm({
        username: user.username,
        display_name: user.display_name,
        password: '',
        role_template: user.role_template || 'custom',
        role_label: user.role_label || 'Yetkili',
        permissions: Array.isArray(user.permissions) ? [...user.permissions] : [],
        is_active: user.is_active !== false,
      });
    } else {
      setEditingUser(null);
      setForm({
        username: '',
        display_name: '',
        password: '',
        role_template: 'media',
        role_label: ROLE_TEMPLATES.media.label,
        permissions: [...ROLE_TEMPLATES.media.permissions],
        is_active: true,
      });
    }
    setShowModal(true);
  };

  const handleTemplateSelect = (templateKey) => {
    const tpl = ROLE_TEMPLATES[templateKey] || ROLE_TEMPLATES.custom;
    setForm(prev => ({
      ...prev,
      role_template: templateKey,
      role_label: tpl.label,
      permissions: templateKey === 'custom' ? prev.permissions : [...tpl.permissions],
    }));
  };

  const togglePermission = (permKey) => {
    setForm(prev => {
      const exists = prev.permissions.includes(permKey);
      const nextPerms = exists
        ? prev.permissions.filter(p => p !== permKey)
        : [...prev.permissions, permKey];
      return {
        ...prev,
        permissions: nextPerms,
      };
    });
  };

  const handleSaveUser = async (e) => {
    e.preventDefault();
    if (form.permissions.length === 0) {
      alert('Lütfen en az bir yetki sekmesi seçin.');
      return;
    }
    if (!editingUser && form.password.length < 6) {
      alert('Şifre en az 6 karakter olmalıdır.');
      return;
    }
    if (editingUser && form.password && form.password.length < 6) {
      alert('Yeni şifre en az 6 karakter olmalıdır.');
      return;
    }

    setIsSaving(true);
    try {
      const url = editingUser
        ? `${API_BASE}/admin/users/${editingUser.id}/`
        : `${API_BASE}/admin/users/`;
      const method = editingUser ? 'PUT' : 'POST';

      const payload = editingUser
        ? {
            display_name: form.display_name.trim(),
            role_template: form.role_template,
            role_label: form.role_label.trim() || ROLE_TEMPLATES[form.role_template]?.label || 'Yetkili',
            permissions: form.permissions,
            is_active: form.is_active,
            ...(form.password ? { password: form.password } : {}),
          }
        : {
            username: form.username.trim().toLowerCase(),
            display_name: form.display_name.trim(),
            password: form.password,
            role_template: form.role_template,
            role_label: form.role_label.trim() || ROLE_TEMPLATES[form.role_template]?.label || 'Yetkili',
            permissions: form.permissions,
            is_active: form.is_active,
          };

      const res = await fetch(url, {
        method,
        headers: getAuthHeaders(true),
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setShowModal(false);
        setEditingUser(null);
        await fetchUsers();
      } else {
        const err = await res.json().catch(() => ({}));
        alert(err.detail || 'Yetkili kaydedilemedi.');
      }
    } catch {
      alert('Sunucu hatası: Yetkili kaydedilemedi.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteUser = (user) => {
    onRequestConfirm(`"${user.display_name} (@${user.username})" yetkili hesabını kalıcı olarak silmek istediğinize emin misiniz?`, async () => {
      try {
        const res = await fetch(`${API_BASE}/admin/users/${user.id}/`, {
          method: 'DELETE',
          headers: getAuthHeaders(),
        });
        if (res.ok) {
          await fetchUsers();
        } else {
          const err = await res.json().catch(() => ({}));
          alert(err.detail || 'Hesap silinemedi.');
        }
      } catch {
        alert('Sunucu hatası: Hesap silinemedi.');
      }
    });
  };

  const permissionLabelMap = Object.fromEntries(PERMISSION_ITEMS.map(p => [p.key, p.label]));

  return (
    <div className="animate-fade-in">
      {/* Add/Edit User Modal */}
      <div className={`modal-overlay ${showModal ? 'active' : ''}`} onClick={() => setShowModal(false)}>
        <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '620px' }}>
          <button className="modal-close" onClick={() => setShowModal(false)}><X size={24} /></button>
          <h2 style={{ fontSize: '1.5rem', marginBottom: '1.25rem' }}>
            {editingUser ? `Yetkiliyi Düzenle (@${editingUser.username})` : 'Yeni Yetkili Hesabı Oluştur'}
          </h2>

          <form onSubmit={handleSaveUser}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1.25rem' }}>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">Ad Soyad</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  placeholder="Örn: Ayşe Yılmaz"
                  value={form.display_name}
                  onChange={(e) => setForm({ ...form, display_name: e.target.value })}
                />
              </div>

              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">Kullanıcı Adı</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  disabled={Boolean(editingUser)}
                  placeholder="Örn: ayse.medya"
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                  style={editingUser ? { opacity: 0.65 } : {}}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                <KeyRound size={14} style={{ color: 'var(--tfn-orange)' }} />
                <span>{editingUser ? 'Yeni Şifre (Değiştirmek istemiyorsanız boş bırakın)' : 'Şifre (En az 6 karakter)'}</span>
              </label>
              <input
                type="password"
                className="form-input"
                required={!editingUser}
                minLength={editingUser ? undefined : 6}
                placeholder={editingUser ? 'Boş bırakılırsa mevcut şifre korunur' : 'Güçlü bir şifre belirleyin'}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </div>

            {/* Role Templates */}
            <div className="form-group">
              <label className="form-label">Hazır Rol Şablonu Seçin</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                {Object.values(ROLE_TEMPLATES).map(tpl => {
                  const selected = form.role_template === tpl.key;
                  return (
                    <button
                      key={tpl.key}
                      type="button"
                      onClick={() => handleTemplateSelect(tpl.key)}
                      className={`btn ${selected ? 'btn-primary' : 'btn-outline'}`}
                      style={{ padding: '0.4rem 0.8rem', fontSize: '0.78rem' }}
                    >
                      {tpl.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Rol Etiketi (Panelde Görünecek İsim)</label>
              <input
                type="text"
                className="form-input"
                value={form.role_label}
                onChange={(e) => setForm({ ...form, role_label: e.target.value })}
                placeholder="Örn: Sosyal Medya Sorumlusu"
              />
            </div>

            {/* Per-tab permission checkboxes */}
            <div className="form-group">
              <label className="form-label">Erişebileceği Sekmeler (İstediğiniz gibi özelleştirebilirsiniz)</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.6rem' }}>
                {PERMISSION_ITEMS.map(item => {
                  const isUsersPerm = item.key === 'users';
                  const disabled = isUsersPerm && !adminUser?.is_super_admin;
                  const checked = form.permissions.includes(item.key);
                  return (
                    <label
                      key={item.key}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '0.6rem',
                        padding: '0.65rem 0.8rem',
                        borderRadius: '10px',
                        border: `1px solid ${checked ? 'var(--tfn-orange)' : 'var(--border-color)'}`,
                        backgroundColor: checked ? 'rgba(255, 100, 10, 0.06)' : 'var(--bg-secondary)',
                        cursor: disabled ? 'not-allowed' : 'pointer',
                        opacity: disabled ? 0.5 : 1,
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={disabled}
                        onChange={() => togglePermission(item.key)}
                        style={{ marginTop: '0.2rem' }}
                      />
                      <div>
                        <div style={{ fontSize: '0.86rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                          {item.label}
                        </div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', lineHeight: '1.35' }}>
                          {item.desc}
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            {editingUser && (
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.55rem', marginBottom: '1.25rem', fontSize: '0.9rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                />
                <span>Hesap aktif (işaret kaldırılırsa giriş yapamaz)</span>
              </label>
            )}

            <button type="submit" className="btn btn-primary" disabled={isSaving} style={{ width: '100%' }}>
              {isSaving ? 'Kaydediliyor...' : (editingUser ? 'Değişiklikleri Kaydet' : 'Yetkili Hesabını Oluştur')}
            </button>
          </form>
        </div>
      </div>

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
        <h2 style={{ fontSize: '1.5rem', margin: 0, display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
          <Shield size={22} style={{ color: 'var(--tfn-orange)' }} />
          <span>Yetkililer & Rol Yönetimi</span>
        </h2>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button onClick={fetchUsers} className="btn btn-outline" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
            <RefreshCw size={15} /> Yenile
          </button>
          <button onClick={() => openModal()} className="btn btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
            <Plus size={16} /> Yeni Yetkili Ekle
          </button>
        </div>
      </div>

      {/* Security info banner */}
      <div style={{
        padding: '0.9rem 1.15rem',
        borderRadius: 'var(--radius-md)',
        backgroundColor: 'rgba(16, 185, 129, 0.08)',
        border: '1px solid rgba(16, 185, 129, 0.25)',
        display: 'flex',
        alignItems: 'flex-start',
        gap: '0.65rem',
        marginBottom: '1.5rem',
        fontSize: '0.85rem',
        color: 'var(--text-secondary)',
        lineHeight: '1.55'
      }}>
        <Lock size={17} style={{ color: '#10b981', flexShrink: 0, marginTop: '0.15rem' }} />
        <span>
          <strong>Güvenlik Notu:</strong> Oluşturduğunuz hesaplar ve şifreler <strong>GitHub deposuna asla kaydedilmez</strong>. Şifreler yalnızca sunucu veritabanında PBKDF2-SHA256 ile tek yönlü şifrelenerek saklanır; her işlem backend tarafında yetki kontrolünden geçer.
        </span>
      </div>

      {/* Primary Super Admin Info Card */}
      <div style={{
        padding: '1.15rem 1.25rem',
        borderRadius: 'var(--radius-md)',
        border: '1px solid rgba(17, 57, 150, 0.3)',
        backgroundColor: 'rgba(17, 57, 150, 0.05)',
        marginBottom: '1.25rem',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '0.75rem'
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <strong style={{ fontSize: '1.02rem' }}>Ana Süper Admin (Takım Kaptanı)</strong>
            <span style={{ fontSize: '0.72rem', fontWeight: '700', color: 'var(--tfn-blue)', backgroundColor: 'rgba(17, 57, 150, 0.12)', padding: '0.15rem 0.55rem', borderRadius: '999px' }}>
              Render Secret Env · Tüm Yetkiler
            </span>
          </div>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
            Ana kaptan hesabı Render ortam değişkenlerinden yönetilir; silinemez ve tüm yetkilere sahiptir.
          </div>
        </div>
      </div>

      {errorMsg && (
        <div style={{ padding: '1rem', borderRadius: 'var(--radius-md)', backgroundColor: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.3)', color: '#ef4444', marginBottom: '1rem', fontSize: '0.9rem' }}>
          {errorMsg}
        </div>
      )}

      {loading ? (
        <p style={{ color: 'var(--text-secondary)' }}>Yetkililer yükleniyor...</p>
      ) : users.length === 0 ? (
        <div style={{ padding: '2.25rem', textAlign: 'center', border: '1px dashed var(--border-color)', borderRadius: 'var(--radius-md)', color: 'var(--text-secondary)' }}>
          <Users size={34} style={{ opacity: 0.4, marginBottom: '0.65rem' }} />
          <p style={{ margin: 0 }}>
            Henüz eklenmiş alt yetkili hesabı yok. "Yeni Yetkili Ekle" ile örneğin sadece Medya veya Sponsorlar sekmesine erişebilen hesaplar oluşturabilirsiniz.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {users.map(u => (
            <div
              key={u.id}
              style={{
                padding: '1.25rem',
                border: `1px solid ${u.is_active ? 'var(--border-color)' : 'rgba(239, 68, 68, 0.35)'}`,
                borderRadius: 'var(--radius-md)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '1rem',
                flexWrap: 'wrap',
                opacity: u.is_active ? 1 : 0.72,
              }}
            >
              <div style={{ flex: '1 1 260px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap', marginBottom: '0.45rem' }}>
                  <h3 style={{ fontSize: '1.08rem', margin: 0 }}>{u.display_name}</h3>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>@{u.username}</span>
                  <span style={{ fontSize: '0.73rem', fontWeight: '700', color: 'var(--tfn-orange)', backgroundColor: 'rgba(255, 100, 10, 0.12)', padding: '0.15rem 0.55rem', borderRadius: '999px' }}>
                    {u.role_label}
                  </span>
                  {u.is_active ? (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.72rem', fontWeight: '700', color: '#10b981', backgroundColor: 'rgba(16, 185, 129, 0.12)', padding: '0.15rem 0.5rem', borderRadius: '999px' }}>
                      <CheckCircle size={11} /> Aktif
                    </span>
                  ) : (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.72rem', fontWeight: '700', color: '#ef4444', backgroundColor: 'rgba(239, 68, 68, 0.12)', padding: '0.15rem 0.5rem', borderRadius: '999px' }}>
                      <XCircle size={11} /> Pasif
                    </span>
                  )}
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                  {(u.permissions || []).map(perm => (
                    <span
                      key={perm}
                      style={{
                        fontSize: '0.74rem',
                        color: 'var(--text-primary)',
                        backgroundColor: 'var(--bg-color)',
                        border: '1px solid var(--border-color)',
                        padding: '0.18rem 0.55rem',
                        borderRadius: '6px',
                      }}
                    >
                      {permissionLabelMap[perm] || perm}
                    </span>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', marginLeft: 'auto' }}>
                <button onClick={() => openModal(u)} className="btn-icon" style={{ color: 'var(--text-secondary)' }} title="Düzenle / Yetki veya Şifre Güncelle">
                  <Edit size={18} />
                </button>
                <button onClick={() => handleDeleteUser(u)} className="btn-icon" style={{ color: '#ef4444' }} title="Hesabı Sil">
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function AdminAuditLogsPanel({ onRequestConfirm }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [resourceFilter, setResourceFilter] = useState('all');
  const [errorMsg, setErrorMsg] = useState('');

  const fetchLogs = async (filterVal = resourceFilter) => {
    setLoading(true);
    setErrorMsg('');
    try {
      const qs = filterVal && filterVal !== 'all' ? `?resource=${encodeURIComponent(filterVal)}&limit=150` : '?limit=150';
      const res = await fetch(`${API_BASE}/admin/logs/${qs}`, {
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        const data = await res.json();
        setLogs(Array.isArray(data) ? data : []);
      } else if (res.status === 404) {
        setErrorMsg('İşlem geçmişi API\'si henüz canlı backend sunucusunda aktif değil (main merge sonrası otomatik devreye girer).');
      } else {
        const err = await res.json().catch(() => ({}));
        setErrorMsg(err.detail || 'İşlem geçmişi yüklenemedi.');
      }
    } catch {
      setErrorMsg('Sunucuya bağlanılamadı.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs(resourceFilter);
  }, [resourceFilter]);

  const handleClearLogs = () => {
    onRequestConfirm('Tüm işlem geçmişi kayıtlarını temizlemek istediğinize emin misiniz?', async () => {
      try {
        const res = await fetch(`${API_BASE}/admin/logs/`, {
          method: 'DELETE',
          headers: getAuthHeaders(),
        });
        if (res.ok) {
          await fetchLogs(resourceFilter);
        } else {
          alert('Kayıtlar temizlenemedi.');
        }
      } catch {
        alert('Sunucu hatası: Kayıtlar temizlenemedi.');
      }
    });
  };

  return (
    <div className="animate-fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
        <h2 style={{ fontSize: '1.5rem', margin: 0, display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
          <History size={22} style={{ color: 'var(--tfn-orange)' }} />
          <span>İşlem Geçmişi (Loglar)</span>
        </h2>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button onClick={() => fetchLogs(resourceFilter)} className="btn btn-outline" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
            <RefreshCw size={15} /> Yenile
          </button>
          {logs.length > 0 && (
            <button onClick={handleClearLogs} className="btn btn-outline" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: '#ef4444', borderColor: '#ef4444' }}>
              <Trash2 size={15} /> Geçmişi Temizle
            </button>
          )}
        </div>
      </div>

      {/* Resource Filter Pills */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
        <Filter size={15} style={{ color: 'var(--text-secondary)', marginRight: '0.2rem' }} />
        {Object.entries(RESOURCE_LABELS).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setResourceFilter(key)}
            className={`btn ${resourceFilter === key ? 'btn-primary' : 'btn-outline'}`}
            style={{ padding: '0.3rem 0.7rem', fontSize: '0.76rem' }}
          >
            {label}
          </button>
        ))}
      </div>

      {errorMsg && (
        <div style={{ padding: '1rem', borderRadius: 'var(--radius-md)', backgroundColor: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.3)', color: '#ef4444', marginBottom: '1rem', fontSize: '0.9rem' }}>
          {errorMsg}
        </div>
      )}

      {loading ? (
        <p style={{ color: 'var(--text-secondary)' }}>İşlem geçmişi yükleniyor...</p>
      ) : logs.length === 0 ? (
        <div style={{ padding: '2.25rem', textAlign: 'center', border: '1px dashed var(--border-color)', borderRadius: 'var(--radius-md)', color: 'var(--text-secondary)' }}>
          <History size={34} style={{ opacity: 0.4, marginBottom: '0.65rem' }} />
          <p style={{ margin: 0 }}>Bu filtre için henüz işlem kaydı bulunmamaktadır.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
          {logs.map(log => {
            const badge = ACTION_BADGES[log.action] || { label: log.action, color: 'var(--text-secondary)', bg: 'var(--bg-secondary)' };
            return (
              <div
                key={log.id}
                style={{
                  padding: '0.95rem 1.15rem',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-color)',
                  backgroundColor: 'var(--bg-color)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '1rem',
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ flex: '1 1 280px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.3rem' }}>
                    <span style={{ fontSize: '0.72rem', fontWeight: '700', color: badge.color, backgroundColor: badge.bg, padding: '0.15rem 0.55rem', borderRadius: '999px' }}>
                      {badge.label}
                    </span>
                    <span style={{ fontSize: '0.72rem', fontWeight: '600', color: 'var(--text-secondary)', backgroundColor: 'var(--bg-secondary)', padding: '0.15rem 0.5rem', borderRadius: '999px', border: '1px solid var(--border-color)' }}>
                      {RESOURCE_LABELS[log.resource] || log.resource}
                    </span>
                    <strong style={{ fontSize: '0.88rem', color: 'var(--text-primary)' }}>
                      {log.actor_name}
                    </strong>
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                      (@{log.actor_username} · {log.role_label})
                    </span>
                  </div>
                  <div style={{ fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                    {log.detail}
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.2rem', fontSize: '0.76rem', color: 'var(--text-secondary)', flexShrink: 0 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                    <Clock size={12} /> {formatAuditTimestamp(log.created_at)}
                  </span>
                  {log.ip_address && <span style={{ opacity: 0.7 }}>IP: {log.ip_address}</span>}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

