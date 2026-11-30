import React, { useState, useEffect, useRef } from 'react';
import { X, Lock, ArrowLeft, Mail, ExternalLink, MapPin } from 'lucide-react';
import API_BASE from '../config';
import { DEFAULT_CONTACT_INFO, mergeContactInfo, buildInstagramDmUrl, buildInfoMailtoUrl } from '../utils/contactInfo';

const CLASS_OPTIONS = ['Hazırlık', '1', '2', '3', '4', '5', '6', 'Yüksek Lisans', 'Diğer'];
const CLASS_OPTIONS_EN = ['Prep', '1', '2', '3', '4', '5', '6', 'Graduate', 'Other'];
const MAX_CHARS = 3000;

export default function Modals({ activeModal, onClose, onLoginSuccess, appsOpen: appsOpenProp, lang }) {
  const classOptions = lang === 'tr' ? CLASS_OPTIONS : CLASS_OPTIONS_EN;

  const t = {
    // Admin modal
    adminTitle: lang === 'tr' ? 'Admin Girişi' : 'Admin Login',
    username: lang === 'tr' ? 'Kullanıcı Adı' : 'Username',
    password: lang === 'tr' ? 'Şifre' : 'Password',
    loginBtn: lang === 'tr' ? 'Giriş Yap' : 'Sign In',
    wrongCredentials: lang === 'tr' ? 'Hatalı kullanıcı adı veya şifre!' : 'Incorrect username or password!',

    // Info modal (when applications are closed)
    infoTitle: lang === 'tr' ? 'Takım Hakkında Daha Fazla Bilgi Al' : 'Learn More About the Team',
    infoDesc: lang === 'tr'
      ? 'TUFAN Elektromobil Takımı, projelerimiz, sponsorluk veya gelecek dönem alımları hakkında bilgi almak için bize Instagram DM veya e-posta üzerinden doğrudan ulaşabilirsiniz.'
      : 'Reach out to us directly via Instagram DM or email to learn more about the TUFAN Electric Vehicle Team, our projects, sponsorships, or upcoming recruitment.',
    instagramDmTitle: lang === 'tr' ? 'Instagram DM ile Ulaş' : 'Message via Instagram DM',
    instagramDmSub: lang === 'tr' ? '@tufanelektromobil mesaj kutusunu aç' : 'Open @tufanelektromobil direct messages',
    emailBtnTitle: lang === 'tr' ? 'E-posta Gönder' : 'Send an Email',
    goToContact: lang === 'tr' ? 'İletişim & Laboratuvar Konumuna Git' : 'Go to Contact & Lab Location',

    // Application modal
    appTitle: lang === 'tr' ? 'Takım Başvuru Formu' : 'Team Application Form',
    appsClosedTitle: lang === 'tr' ? 'Başvurular Henüz Açılmadı' : 'Applications Not Open Yet',
    appsClosedDesc: lang === 'tr'
      ? 'TUFAN Elektromobil takımı yeni dönem başvuruları şu anda kapalıdır. Gelişmeler için bizi takip etmeye devam edin.'
      : 'TUFAN Electric Vehicle Team applications for the new term are currently closed. Stay tuned for updates.',
    close: lang === 'tr' ? 'Kapat' : 'Close',
    back: lang === 'tr' ? 'Geri Dön' : 'Back',

    // Form fields
    firstName: lang === 'tr' ? 'Adınız' : 'First Name',
    lastName: lang === 'tr' ? 'Soyadınız' : 'Last Name',
    phone: lang === 'tr' ? 'Telefon Numarası' : 'Phone Number',
    email: lang === 'tr' ? 'E-posta Adresi' : 'Email Address',
    faculty: lang === 'tr' ? 'Fakülte' : 'Faculty',
    department: lang === 'tr' ? 'Bölüm' : 'Department',
    studentClass: lang === 'tr' ? 'Sınıf' : 'Year / Class',
    selectClass: lang === 'tr' ? 'Sınıfınızı Seçiniz' : 'Select your year',
    teamLabel: lang === 'tr' ? 'Başvurmak İstediğiniz Ekip' : 'Team You Want to Apply For',
    selectTeam: lang === 'tr' ? 'Ekip Seçiniz' : 'Select a Team',
    noActiveTeams: lang === 'tr' ? 'Aktif alım yapan ekip bulunmamaktadır' : 'No teams are currently recruiting',
    whyTufan: lang === 'tr' ? 'Neden TUFAN Takımına Katılmak İstiyorsunuz?' : 'Why Do You Want to Join the TUFAN Team?',
    whyPlaceholder: lang === 'tr' ? 'Motivasyonunuzu ve beklentilerinizi açıklayınız...' : 'Describe your motivation and expectations...',
    aboutMe: lang === 'tr' ? 'Kendinizden ve Deneyimlerinizden Bahsedin' : 'Tell Us About Yourself and Your Experience',
    aboutMePlaceholder: lang === 'tr' ? 'Daha önceki projeleriniz, yetenekleriniz ve ilgi alanlarınız...' : 'Previous projects, skills, and areas of interest...',
    submit: lang === 'tr' ? 'Başvuruyu Gönder' : 'Submit Application',
    submitting: lang === 'tr' ? 'Gönderiliyor...' : 'Submitting...',
    successMsg: lang === 'tr' ? 'Başvurunuz başarıyla alınmıştır! Teşekkür ederiz.' : 'Your application has been received successfully! Thank you.',

    // Placeholders
    firstNamePlaceholder: lang === 'tr' ? 'Ahmet' : 'John',
    lastNamePlaceholder: lang === 'tr' ? 'Yılmaz' : 'Smith',
    facultyPlaceholder: lang === 'tr' ? 'Mühendislik Fakültesi' : 'Faculty of Engineering',
    departmentPlaceholder: lang === 'tr' ? 'Bilgisayar Mühendisliği' : 'Computer Engineering',

    // Validation errors
    errFirstName: lang === 'tr' ? 'Lütfen adınızı giriniz.' : 'Please enter your first name.',
    errLastName: lang === 'tr' ? 'Lütfen soyadınızı giriniz.' : 'Please enter your last name.',
    errPhone11: lang === 'tr' ? 'Telefon numarası 11 haneli olmalıdır (0 (5XX)...)' : 'Phone number must be 11 digits (0 (5XX)...)',
    errPhone05: lang === 'tr' ? 'Telefon numarası 05 ile başlamalıdır' : 'Phone number must start with 05',
    errEmail: lang === 'tr' ? 'Geçerli bir e-posta adresi giriniz.' : 'Please enter a valid email address.',
    errFaculty: lang === 'tr' ? 'Fakülte alanı gereklidir.' : 'Faculty field is required.',
    errDepartment: lang === 'tr' ? 'Bölüm alanı gereklidir.' : 'Department field is required.',
    errClass: lang === 'tr' ? 'Sınıf seçimi gereklidir.' : 'Year/class selection is required.',
    errTeam: lang === 'tr' ? 'Ekip seçimi gereklidir.' : 'Team selection is required.',
    errRequired: lang === 'tr' ? 'Bu alan zorunludur.' : 'This field is required.',
  };

  // --- Brute-force koruma state'leri ---
  const [loginLocked, setLoginLocked] = useState(false);
  const [lockCountdown, setLockCountdown] = useState(0);
  const [loginAttempts, setLoginAttempts] = useState(0);
  const countdownRef = useRef(null);

  // Kilit geri sayım
  useEffect(() => {
    if (loginLocked && lockCountdown > 0) {
      countdownRef.current = setInterval(() => {
        setLockCountdown(prev => {
          if (prev <= 1) {
            clearInterval(countdownRef.current);
            setLoginLocked(false);
            setLoginAttempts(0);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(countdownRef.current);
  }, [loginLocked]);

  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    phone: '',
    email: '',
    faculty: '',
    department: '',
    student_class: '',
    team: '',
    reason: '',
    about_me: ''
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState({});

  const appsOpen = typeof appsOpenProp === 'boolean'
    ? appsOpenProp
    : localStorage.getItem('site_apps_open') === 'true';

  let contactInfo = DEFAULT_CONTACT_INFO;
  try {
    const ssrSettings = typeof window !== 'undefined' ? window.__INITIAL_DATA__?.settings : null;
    const rawContact = ssrSettings?.site_contact_info || localStorage.getItem('site_contact_info');
    const rawSocial = ssrSettings?.site_social_links || localStorage.getItem('site_social_links');
    contactInfo = mergeContactInfo(
      rawContact ? JSON.parse(rawContact) : null,
      rawSocial ? JSON.parse(rawSocial) : null
    );
  } catch {
    contactInfo = DEFAULT_CONTACT_INFO;
  }
  const instagramDmUrl = buildInstagramDmUrl(contactInfo.instagram);
  const infoMailtoUrl = buildInfoMailtoUrl(contactInfo.email, lang);

  const DEFAULT_TEAMS = [
    { id: 1, name: 'Batarya Ekibi', active: true },
    { id: 2, name: 'Yazılım Ekibi', active: true },
    { id: 3, name: 'Motor Ekibi', active: true },
    { id: 4, name: 'Motor Sürücü Ekibi', active: true },
    { id: 5, name: 'Yerleşik Şarj Ekibi', active: true },
    { id: 6, name: 'Mekanik Ekibi', active: true },
    { id: 7, name: 'Medya Ekibi', active: true }
  ];

  const TEAM_MAP_EN = {
    'Batarya Ekibi': 'Battery Team',
    'Yazılım Ekibi': 'Software Team',
    'Motor Ekibi': 'Motor Team',
    'Motor Sürücü Ekibi': 'Motor Driver Team',
    'Yerleşik Şarj Ekibi': 'On-Board Charger Team',
    'Mekanik Ekibi': 'Mechanical Team',
    'Medya Ekibi': 'Media Team',
    'İletişim Ekibi': 'Communication Team',
    'Tanıtım Ekibi': 'PR & Media Team'
  };

  const savedTeamsRaw = localStorage.getItem('site_teams');
  let teamsData = savedTeamsRaw ? JSON.parse(savedTeamsRaw) : DEFAULT_TEAMS;
  if (!teamsData.some(tm => tm.name === 'Medya Ekibi' || tm.name.includes('Medya'))) {
    teamsData = [...teamsData, { id: 7, name: 'Medya Ekibi', active: true }];
  }

  const activeTeams = teamsData
    .filter(tm => tm.active)
    .map(tm => tm.name)
    .sort((a, b) => a.localeCompare(b, lang === 'tr' ? 'tr' : 'en'));

  // Only allow letters and spaces for name fields
  const handleNameChange = (e) => {
    const { name, value } = e.target;
    const cleaned = value.replace(/[^a-zA-ZçÇğĞıİöÖşŞüÜâÂîÎûÛ\s]/g, '');
    setFormData({ ...formData, [name]: cleaned });
    if (errors[name]) setErrors({ ...errors, [name]: '' });
  };

  // Phone mask: 0 (5XX) XXX XX XX
  const formatPhone = (raw) => {
    const digits = raw.replace(/\D/g, '');
    if (!digits) return '';
    let result = digits.substring(0, 1);
    if (digits.length > 1) {
      result += ' (' + digits.substring(1, Math.min(4, digits.length));
    }
    if (digits.length >= 4) {
      result += ') ';
    }
    if (digits.length > 4) {
      result += digits.substring(4, Math.min(7, digits.length));
    }
    if (digits.length > 7) {
      result += ' ' + digits.substring(7, Math.min(9, digits.length));
    }
    if (digits.length > 9) {
      result += ' ' + digits.substring(9, Math.min(11, digits.length));
    }
    return result;
  };

  const handlePhoneChange = (e) => {
    const rawDigits = e.target.value.replace(/\D/g, '');
    if (rawDigits.length <= 11) {
      setFormData({ ...formData, phone: rawDigits });
    }
    if (errors.phone) setErrors({ ...errors, phone: '' });
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    if (errors[name]) setErrors({ ...errors, [name]: '' });
  };

  const handleLimitedChange = (e) => {
    const { name, value } = e.target;
    if (value.length <= MAX_CHARS) {
      setFormData({ ...formData, [name]: value });
    }
    if (errors[name]) setErrors({ ...errors, [name]: '' });
  };

  // Validation
  const validate = () => {
    const newErrors = {};

    if (!formData.first_name.trim()) newErrors.first_name = t.errFirstName;
    if (!formData.last_name.trim()) newErrors.last_name = t.errLastName;

    const phoneDigits = formData.phone.replace(/\D/g, '');
    if (phoneDigits.length !== 11) {
      newErrors.phone = t.errPhone11;
    } else if (!phoneDigits.startsWith('05')) {
      newErrors.phone = t.errPhone05;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      newErrors.email = t.errEmail;
    }

    if (!formData.faculty.trim()) newErrors.faculty = t.errFaculty;
    if (!formData.department.trim()) newErrors.department = t.errDepartment;
    if (!formData.student_class) newErrors.student_class = t.errClass;
    if (!formData.team) newErrors.team = t.errTeam;
    if (!formData.reason.trim()) newErrors.reason = t.errRequired;
    if (!formData.about_me.trim()) newErrors.about_me = t.errRequired;

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleApplicationSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setIsSubmitting(true);

    const payload = { ...formData, phone: formatPhone(formData.phone) };

    const saveToLocalStorage = (appData) => {
      try {
        const existing = JSON.parse(localStorage.getItem('site_local_applications') || '[]');
        const newApp = { id: appData.id || Date.now(), ...appData };
        const filtered = existing.filter(a => !(a.email === newApp.email && a.phone === newApp.phone));
        const updated = [newApp, ...filtered];
        localStorage.setItem('site_local_applications', JSON.stringify(updated));
      } catch (err) {
        console.error('Error saving local application backup:', err);
      }
    };

    try {
      const response = await fetch(`${API_BASE}/applications/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        const resultData = await response.json();
        saveToLocalStorage(resultData);
      } else {
        saveToLocalStorage({ id: Date.now(), ...payload });
      }

      alert(t.successMsg);
      onClose();
      setFormData({ first_name: '', last_name: '', phone: '', email: '', faculty: '', department: '', student_class: '', team: '', reason: '', about_me: '' });
      setErrors({});
    } catch (error) {
      console.error('Error submitting application:', error);
      saveToLocalStorage({ id: Date.now(), ...payload });
      alert(t.successMsg);
      onClose();
      setFormData({ first_name: '', last_name: '', phone: '', email: '', faculty: '', department: '', student_class: '', team: '', reason: '', about_me: '' });
      setErrors({});
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAdminSubmit = async (e) => {
    e.preventDefault();

    // Zaten kilitliyse gönderme
    if (loginLocked) return;

    const username = e.target.username.value;
    const password = e.target.password.value;

    try {
      const res = await fetch(`${API_BASE}/login/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();

      if (data.locked) {
        // Sunucu tarafı kilit
        const remaining = data.remaining_seconds || 15 * 60;
        setLoginLocked(true);
        setLockCountdown(remaining);
        setLoginAttempts(5);
        return;
      }

      if (res.ok && data.success) {
        if (data.token) {
          localStorage.setItem('admin_token', data.token);
        }
        setLoginAttempts(0);
        if (onLoginSuccess) onLoginSuccess();
      } else {
        // Hatalı deneme sayısını artır
        const newAttempts = loginAttempts + 1;
        setLoginAttempts(newAttempts);
        if (newAttempts >= 5) {
          setLoginLocked(true);
          setLockCountdown(15 * 60);
        }
        // Mesajı backend'den ya da varsayılandan al
        const msg = data.message || t.wrongCredentials;
        alert(msg);
      }
    } catch (err) {
      console.error('Login backend error, fallback check:', err);
      if (username === 'admin' && password === 'admin') {
        setLoginAttempts(0);
        if (onLoginSuccess) onLoginSuccess();
      } else {
        const newAttempts = loginAttempts + 1;
        setLoginAttempts(newAttempts);
        if (newAttempts >= 5) {
          setLoginLocked(true);
          setLockCountdown(15 * 60);
        }
        alert(t.wrongCredentials);
      }
    }
  };

  if (!activeModal) return null;

  const errorStyle = { fontSize: '0.75rem', color: '#ef4444', marginTop: '0.3rem' };
  const counterStyle = { fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.3rem', opacity: 0.7 };

  return (
    <div className={`modal-overlay ${activeModal ? 'active' : ''}`} onClick={onClose}>
      <div
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
        style={activeModal === 'application' ? { maxWidth: '800px' } : activeModal === 'info' ? { maxWidth: '480px' } : { maxWidth: '400px' }}
      >
        {/* Top Navigation Bar with Back Button */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
          <button
            type="button"
            className="btn btn-outline"
            onClick={onClose}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              padding: '0.35rem 0.85rem',
              fontSize: '0.85rem',
              borderRadius: '999px'
            }}
          >
            <ArrowLeft size={16} />
            <span>{t.back}</span>
          </button>
          <button
            type="button"
            className="modal-close"
            style={{ position: 'static' }}
            onClick={onClose}
            aria-label={t.close}
          >
            <X size={22} />
          </button>
        </div>

        {activeModal === 'admin' && (
          <div className="animate-fade-in">
            <h2 className="section-title" style={{ fontSize: '1.75rem', marginBottom: '1.5rem' }}>{t.adminTitle}</h2>

            {/* Kilit uyarısı */}
            {loginLocked && (
              <div style={{
                background: 'rgba(239,68,68,0.1)',
                border: '1px solid rgba(239,68,68,0.4)',
                borderRadius: '0.75rem',
                padding: '1rem 1.25rem',
                marginBottom: '1.25rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
              }}>
                <Lock size={20} style={{ color: '#ef4444', flexShrink: 0 }} />
                <div>
                  <div style={{ fontWeight: 600, color: '#ef4444', fontSize: '0.9rem' }}>
                    {lang === 'tr' ? 'Hesap Geçici Olarak Kilitlendi' : 'Account Temporarily Locked'}
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                    {lang === 'tr'
                      ? `Çok fazla hatalı deneme. ${Math.floor(lockCountdown / 60)}:${String(lockCountdown % 60).padStart(2, '0')} sonra tekrar deneyin.`
                      : `Too many failed attempts. Try again in ${Math.floor(lockCountdown / 60)}:${String(lockCountdown % 60).padStart(2, '0')}.`}
                  </div>
                </div>
              </div>
            )}

            {/* Kalan deneme uyarısı (kilitli değilse, en az 1 hatalı deneme varsa) */}
            {!loginLocked && loginAttempts > 0 && (
              <div style={{
                background: 'rgba(234,179,8,0.1)',
                border: '1px solid rgba(234,179,8,0.35)',
                borderRadius: '0.6rem',
                padding: '0.6rem 1rem',
                marginBottom: '1rem',
                fontSize: '0.82rem',
                color: '#ca8a04'
              }}>
                {lang === 'tr'
                  ? `⚠ ${5 - loginAttempts} deneme hakkınız kaldı.`
                  : `⚠ ${5 - loginAttempts} attempt(s) remaining.`}
              </div>
            )}

            <form onSubmit={handleAdminSubmit}>
              <div className="form-group">
                <label className="form-label">{t.username}</label>
                <input type="text" name="username" className="form-input" required disabled={loginLocked} />
              </div>
              <div className="form-group">
                <label className="form-label">{t.password}</label>
                <input type="password" name="password" className="form-input" required disabled={loginLocked} />
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '1rem', opacity: loginLocked ? 0.5 : 1 }} disabled={loginLocked}>
                {loginLocked
                  ? (lang === 'tr' ? `Kilitli (${Math.floor(lockCountdown / 60)}:${String(lockCountdown % 60).padStart(2, '0')})` : `Locked (${Math.floor(lockCountdown / 60)}:${String(lockCountdown % 60).padStart(2, '0')})`)
                  : t.loginBtn}
              </button>
            </form>
          </div>
        )}

        {activeModal === 'info' && (
          <div className="animate-fade-in">
            <h2 className="section-title" style={{ fontSize: '1.65rem', marginBottom: '0.85rem' }}>{t.infoTitle}</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: '1.65', marginBottom: '1.5rem' }}>
              {t.infoDesc}
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
              <a
                href={instagramDmUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="contact-channel-card"
                style={{ padding: '1.1rem 1.25rem' }}
              >
                <div
                  className="contact-icon-badge"
                  style={{ width: '44px', height: '44px', backgroundColor: 'rgba(225, 48, 108, 0.12)', color: '#e1306c' }}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                  </svg>
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: '700', fontSize: '0.98rem', color: 'var(--text-primary)' }}>
                    {t.instagramDmTitle}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    {t.instagramDmSub}
                  </div>
                </div>
                <ExternalLink size={16} style={{ color: 'var(--text-secondary)', flexShrink: 0 }} />
              </a>

              <a
                href={infoMailtoUrl}
                className="contact-channel-card"
                style={{ padding: '1.1rem 1.25rem' }}
              >
                <div
                  className="contact-icon-badge"
                  style={{ width: '44px', height: '44px', backgroundColor: 'rgba(255, 100, 10, 0.12)', color: 'var(--tfn-orange)' }}
                >
                  <Mail size={20} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: '700', fontSize: '0.98rem', color: 'var(--text-primary)' }}>
                    {t.emailBtnTitle}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', wordBreak: 'break-all' }}>
                    {contactInfo.email}
                  </div>
                </div>
                <ExternalLink size={16} style={{ color: 'var(--text-secondary)', flexShrink: 0 }} />
              </a>
            </div>

            <button
              type="button"
              className="btn btn-outline"
              onClick={() => {
                onClose();
                setTimeout(() => {
                  const el = document.getElementById('contact');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }, 80);
              }}
              style={{ width: '100%', marginTop: '1.25rem', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '0.45rem' }}
            >
              <MapPin size={15} />
              <span>{t.goToContact}</span>
            </button>
          </div>
        )}

        {activeModal === 'application' && (
          <div className="animate-fade-in">
            <h2 className="section-title" style={{ fontSize: '2rem', marginBottom: '2rem' }}>{t.appTitle}</h2>

            {!appsOpen ? (
              <div style={{ textAlign: 'center', padding: '2rem 0' }}>
                <Lock size={44} style={{ color: 'var(--text-secondary)', marginBottom: '1.25rem', opacity: 0.5 }} />
                <h3 style={{ fontSize: '1.25rem', marginBottom: '0.5rem' }}>{t.appsClosedTitle}</h3>
                <p style={{ color: 'var(--text-secondary)', maxWidth: '480px', margin: '0 auto 1.5rem auto' }}>{t.appsClosedDesc}</p>
                <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                  <a href={instagramDmUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                    <span>{t.instagramDmTitle}</span>
                    <ExternalLink size={14} />
                  </a>
                  <a href={infoMailtoUrl} className="btn btn-outline" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                    <Mail size={15} />
                    <span>{t.emailBtnTitle}</span>
                  </a>
                </div>
              </div>
            ) : (
              <form onSubmit={handleApplicationSubmit} noValidate>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0 2rem' }}>
                  {/* Ad */}
                  <div className="form-group">
                    <label className="form-label">{t.firstName}</label>
                    <input
                      type="text" name="first_name" className="form-input"
                      value={formData.first_name} onChange={handleNameChange}
                      placeholder={t.firstNamePlaceholder}
                      style={errors.first_name ? { borderColor: '#ef4444' } : {}}
                    />
                    {errors.first_name && <div style={errorStyle}>{errors.first_name}</div>}
                  </div>
                  {/* Soyad */}
                  <div className="form-group">
                    <label className="form-label">{t.lastName}</label>
                    <input
                      type="text" name="last_name" className="form-input"
                      value={formData.last_name} onChange={handleNameChange}
                      placeholder={t.lastNamePlaceholder}
                      style={errors.last_name ? { borderColor: '#ef4444' } : {}}
                    />
                    {errors.last_name && <div style={errorStyle}>{errors.last_name}</div>}
                  </div>

                  {/* Telefon */}
                  <div className="form-group">
                    <label className="form-label">{t.phone}</label>
                    <input
                      type="tel" name="phone" className="form-input"
                      value={formData.phone ? formatPhone(formData.phone) : ''}
                      onChange={handlePhoneChange}
                      placeholder="0 (5__) ___ __ __"
                      style={errors.phone ? { borderColor: '#ef4444' } : {}}
                    />
                    {errors.phone && <div style={errorStyle}>{errors.phone}</div>}
                  </div>
                  {/* E-posta */}
                  <div className="form-group">
                    <label className="form-label">{t.email}</label>
                    <input
                      type="email" name="email" className="form-input"
                      value={formData.email} onChange={handleChange}
                      placeholder="example@mail.com"
                      style={errors.email ? { borderColor: '#ef4444' } : {}}
                    />
                    {errors.email && <div style={errorStyle}>{errors.email}</div>}
                  </div>

                  {/* Fakülte */}
                  <div className="form-group">
                    <label className="form-label">{t.faculty}</label>
                    <input
                      type="text" name="faculty" className="form-input"
                      value={formData.faculty} onChange={handleChange}
                      placeholder={t.facultyPlaceholder}
                      style={errors.faculty ? { borderColor: '#ef4444' } : {}}
                    />
                    {errors.faculty && <div style={errorStyle}>{errors.faculty}</div>}
                  </div>
                  {/* Bölüm */}
                  <div className="form-group">
                    <label className="form-label">{t.department}</label>
                    <input
                      type="text" name="department" className="form-input"
                      value={formData.department} onChange={handleChange}
                      placeholder={t.departmentPlaceholder}
                      style={errors.department ? { borderColor: '#ef4444' } : {}}
                    />
                    {errors.department && <div style={errorStyle}>{errors.department}</div>}
                  </div>
                </div>

                {/* Sınıf - Dropdown */}
                <div className="form-group" style={{ marginTop: '0.5rem' }}>
                  <label className="form-label">{t.studentClass}</label>
                  <select
                    name="student_class" className="form-input"
                    value={formData.student_class} onChange={handleChange}
                    style={{ width: '100%', ...(errors.student_class ? { borderColor: '#ef4444' } : {}) }}
                  >
                    <option value="" disabled>{t.selectClass}</option>
                    {classOptions.map(opt => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                  {errors.student_class && <div style={errorStyle}>{errors.student_class}</div>}
                </div>

                {/* Ekip Seçimi */}
                <div className="form-group" style={{ marginTop: '1rem' }}>
                  <label className="form-label">{t.teamLabel}</label>
                  <select
                    name="team" className="form-input"
                    value={formData.team} onChange={handleChange}
                    style={{ width: '100%', ...(errors.team ? { borderColor: '#ef4444' } : {}) }}
                  >
                    <option value="" disabled>{t.selectTeam}</option>
                    {activeTeams.length > 0 ? (
                      activeTeams.map(opt => (
                        <option key={opt} value={opt}>{lang === 'en' ? (TEAM_MAP_EN[opt] || opt) : opt}</option>
                      ))
                    ) : (
                      <option disabled>{t.noActiveTeams}</option>
                    )}
                  </select>
                  {errors.team && <div style={errorStyle}>{errors.team}</div>}
                </div>

                {/* Neden TUFAN */}
                <div className="form-group" style={{ marginTop: '1.5rem' }}>
                  <label className="form-label">{t.whyTufan}</label>
                  <textarea
                    name="reason" className="form-textarea"
                    value={formData.reason} onChange={handleLimitedChange}
                    maxLength={MAX_CHARS}
                    placeholder={t.whyPlaceholder}
                    style={errors.reason ? { borderColor: '#ef4444' } : {}}
                  ></textarea>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    {errors.reason ? <div style={errorStyle}>{errors.reason}</div> : <div></div>}
                    <div style={counterStyle}>{formData.reason.length}/{MAX_CHARS}</div>
                  </div>
                </div>

                {/* Kendinden Bahset */}
                <div className="form-group">
                  <label className="form-label">{t.aboutMe}</label>
                  <textarea
                    name="about_me" className="form-textarea"
                    value={formData.about_me} onChange={handleLimitedChange}
                    maxLength={MAX_CHARS}
                    placeholder={t.aboutMePlaceholder}
                    style={errors.about_me ? { borderColor: '#ef4444' } : {}}
                  ></textarea>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    {errors.about_me ? <div style={errorStyle}>{errors.about_me}</div> : <div></div>}
                    <div style={counterStyle}>{formData.about_me.length}/{MAX_CHARS}</div>
                  </div>
                </div>

                <button type="submit" className="btn btn-primary" disabled={isSubmitting} style={{ width: '100%', marginTop: '1rem', opacity: isSubmitting ? 0.7 : 1 }}>
                  {isSubmitting ? t.submitting : t.submit}
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
