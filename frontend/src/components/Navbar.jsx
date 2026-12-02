import React, { useState, useEffect } from 'react';
import { Moon, Sun, LogOut, X } from 'lucide-react';


export default function Navbar({ onOpenAdminModal, onOpenApplicationModal, onOpenInfoModal, appsOpen = false, isAdmin, adminUser = null, onLogout, lang, onLangChange }) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const t = {
    about: lang === 'tr' ? 'Hakkımızda' : 'About Us',
    projects: lang === 'tr' ? 'Projelerimiz' : 'Our Projects',
    media: lang === 'tr' ? 'Medya & Basın' : 'Media & Press',
    sponsors: lang === 'tr' ? 'Sponsorlarımız' : 'Sponsors',
    faq: lang === 'tr' ? 'S.S.S.' : 'FAQ',
    contact: lang === 'tr' ? 'İletişim' : 'Contact',
    joinTeam: lang === 'tr' ? 'Takıma Katıl' : 'Join the Team',
    learnMore: lang === 'tr' ? 'Daha Fazla Bilgi Al' : 'Learn More',
    logout: lang === 'tr' ? 'Çıkış Yap' : 'Sign Out',
    toggleTheme: lang === 'tr' ? 'Tema Değiştir' : 'Toggle Theme',
    toggleMenu: lang === 'tr' ? 'Menüyü aç/kapat' : 'Toggle menu',
    adminPanel: lang === 'tr' ? 'Admin Paneli' : 'Admin Panel',
    teamSubtitle: lang === 'tr' ? 'ELEKTROMOBİL TAKIMI' : 'ELECTRIC VEHICLE TEAM',
    dark: lang === 'tr' ? 'KARANLIK' : 'DARK',
    light: lang === 'tr' ? 'AÇIK' : 'LIGHT',
    switchToEn: 'Switch to English',
    switchToTr: "Türkçe'ye Geç",
  };

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);

    const savedTheme = localStorage.getItem('theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (savedTheme === 'dark' || (!savedTheme && prefersDark) || document.documentElement.classList.contains('dark')) {
      document.documentElement.classList.add('dark');
      setIsDark(true);
    } else {
      document.documentElement.classList.remove('dark');
      setIsDark(false);
    }

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleSystemThemeChange = (e) => {
      if (!localStorage.getItem('theme')) {
        if (e.matches) {
          document.documentElement.classList.add('dark');
          setIsDark(true);
        } else {
          document.documentElement.classList.remove('dark');
          setIsDark(false);
        }
      }
    };
    mediaQuery.addEventListener('change', handleSystemThemeChange);

    return () => {
      window.removeEventListener('scroll', handleScroll);
      mediaQuery.removeEventListener('change', handleSystemThemeChange);
    };
  }, []);

  // Close mobile menu on resize to desktop
  useEffect(() => {
    const handleResize = () => { if (window.innerWidth > 1120) setMobileOpen(false); };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Prevent body scroll when menu is open
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [mobileOpen]);

  const toggleTheme = () => {
    if (isDark) {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
      setIsDark(false);
    } else {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
      setIsDark(true);
    }
  };

  const closeMobile = () => setMobileOpen(false);

  const FlagIcon = ({ code, mobile = false }) => {
    const width = mobile ? 22 : 18;
    const height = mobile ? 15 : 13;
    if (code === 'tr') {
      return (
        <svg width={width} height={height} viewBox="0 0 30 20" aria-hidden="true" style={{ borderRadius: '2px', flexShrink: 0, display: 'block', boxShadow: '0 0 0 1px rgba(0,0,0,0.08)' }}>
          <rect width="30" height="20" fill="#E30A17" />
          <circle cx="11.5" cy="10" r="5" fill="#FFFFFF" />
          <circle cx="12.8" cy="10" r="4" fill="#E30A17" />
          <polygon
            fill="#FFFFFF"
            points="17.8,10 20.5,9.12 18.85,11.4 18.85,8.6 20.5,10.88"
          />
        </svg>
      );
    }
    return (
      <svg width={width} height={height} viewBox="0 0 30 20" aria-hidden="true" style={{ borderRadius: '2px', flexShrink: 0, display: 'block', boxShadow: '0 0 0 1px rgba(0,0,0,0.08)' }}>
        <rect width="30" height="20" fill="#012169" />
        <path d="M0,0 L30,20 M30,0 L0,20" stroke="#FFFFFF" strokeWidth="4" />
        <path d="M0,0 L30,20 M30,0 L0,20" stroke="#C8102E" strokeWidth="2" />
        <path d="M15,0 V20 M0,10 H30" stroke="#FFFFFF" strokeWidth="6" />
        <path d="M15,0 V20 M0,10 H30" stroke="#C8102E" strokeWidth="3.2" />
      </svg>
    );
  };

  const LangToggle = ({ mobile = false }) => (
    <button
      onClick={() => onLangChange(lang === 'tr' ? 'en' : 'tr')}
      title={lang === 'tr' ? t.switchToEn : t.switchToTr}
      style={{
        background: 'none',
        border: '1px solid var(--border-color)',
        borderRadius: '6px',
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        gap: '0.4rem',
        padding: '0.35rem 0.6rem',
        fontSize: '0.8rem',
        fontWeight: '700',
        color: 'var(--text-primary)',
        letterSpacing: '0.05em',
        transition: 'all 0.2s ease',
        whiteSpace: 'nowrap',
        flexShrink: 0,
        ...(mobile ? { width: 'fit-content', fontSize: '1rem', padding: '0.55rem 1rem' } : {}),
      }}
      onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--primary-color)'}
      onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border-color)'}
    >
      <FlagIcon code={lang} mobile={mobile} />
      <span>{lang === 'tr' ? 'TR' : 'EN'}</span>
    </button>
  );

  return (
    <>
      <nav className={`navbar ${isScrolled ? 'scrolled' : ''}`} style={{ zIndex: 50 }}>
        <div className="container nav-container">

          {/* Logo */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <a
              href="#about"
              className="nav-logo"
              onClick={(e) => {
                closeMobile();
                if (window.location.hash === '#about' || !window.location.hash) {
                  e.preventDefault();
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }
              }}
              style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}
            >
              <img
                src="/tufan.jpg"
                alt="TUFAN"
                style={{ height: '50px', width: '50px', objectFit: 'contain', borderRadius: '50%', filter: isDark ? 'invert(1)' : 'none', transition: 'filter 0.3s ease' }}
              />
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <div style={{ display: 'flex', alignItems: 'baseline' }}>
                  <span style={{ fontWeight: '800', lineHeight: '1' }}>TUFAN</span>
                  {isAdmin && <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginLeft: '0.2rem' }}>ADMIN</span>}
                </div>
                {!isAdmin ? (
                  <span style={{ fontSize: '0.65rem', fontWeight: '400', color: 'var(--text-secondary)', letterSpacing: '0.1em' }}>{t.teamSubtitle}</span>
                ) : adminUser?.role_label && (
                  <span style={{ fontSize: '0.65rem', fontWeight: '600', color: 'var(--tfn-orange)', letterSpacing: '0.04em' }}>
                    {adminUser.display_name} · {adminUser.role_label}
                  </span>
                )}
              </div>
            </a>
          </div>

          {/* Desktop nav links */}
          <div className="nav-links">
            {!isAdmin ? (
              <>
                <a href="#about" className="nav-link">{t.about}</a>
                <a href="#projects" className="nav-link">{t.projects}</a>
                <a href="#media" className="nav-link">{t.media}</a>
                <a href="#sponsors" className="nav-link">{t.sponsors}</a>
                <a href="#faq" className="nav-link">{t.faq}</a>
                <a href="#contact" className="nav-link">{t.contact}</a>
                {appsOpen ? (
                  <button onClick={onOpenApplicationModal} className="btn btn-primary" style={{ whiteSpace: 'nowrap', flexShrink: 0 }}>{t.joinTeam}</button>
                ) : (
                  <button onClick={onOpenInfoModal} className="btn btn-primary" style={{ whiteSpace: 'nowrap', flexShrink: 0 }}>{t.learnMore}</button>
                )}
              </>
            ) : (
              <button onClick={onLogout} className="btn btn-outline" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <LogOut size={16} /> {t.logout}
              </button>
            )}

            <button onClick={toggleTheme} className="btn-icon" title={t.toggleTheme} style={{ marginLeft: '1rem' }}>
              {isDark ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            {!isAdmin && (
              <div style={{ marginLeft: '0.5rem' }}>
                <LangToggle />
              </div>
            )}

          </div>

          {/* Mobile: hamburger */}
          <div className="mobile-actions">
            <button
              onClick={toggleTheme}
              className="btn-icon"
              title={t.toggleTheme}
              style={{ marginRight: '0.5rem', padding: '0.5rem', color: 'var(--text-primary)' }}
            >
              {isDark ? <Sun size={20} /> : <Moon size={20} />}
            </button>
            <button
              className={`nav-hamburger ${mobileOpen ? 'open' : ''}`}
              onClick={() => setMobileOpen(v => !v)}
              aria-label={t.toggleMenu}
            >
              <span />
              <span />
              <span />
            </button>
          </div>

        </div>
      </nav>

      {/* Mobile full-screen menu */}
      <div className={`nav-mobile-menu ${mobileOpen ? 'open' : ''}`} style={{ backgroundColor: 'var(--bg-color)' }}>
        {/* Close button */}
        <button
          onClick={closeMobile}
          style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-primary)' }}
        >
          <X size={28} />
        </button>

        {!isAdmin ? (
          <>
            <a href="#about" className="nav-mobile-link" onClick={closeMobile}>{t.about}</a>
            <a href="#projects" className="nav-mobile-link" onClick={closeMobile}>{t.projects}</a>
            <a href="#media" className="nav-mobile-link" onClick={closeMobile}>{t.media}</a>
            <a href="#sponsors" className="nav-mobile-link" onClick={closeMobile}>{t.sponsors}</a>
            <a href="#faq" className="nav-mobile-link" onClick={closeMobile}>{t.faq}</a>
            <a href="#contact" className="nav-mobile-link" onClick={closeMobile}>{t.contact}</a>
            {appsOpen ? (
              <button
                onClick={() => { onOpenApplicationModal(); closeMobile(); }}
                className="btn btn-primary"
                style={{ fontSize: '1rem', padding: '0.85rem 2rem' }}
              >
                {t.joinTeam}
              </button>
            ) : (
              <button
                onClick={() => { onOpenInfoModal(); closeMobile(); }}
                className="btn btn-primary"
                style={{ fontSize: '1rem', padding: '0.85rem 2rem' }}
              >
                {t.learnMore}
              </button>
            )}

            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginTop: '1rem' }}>
              <LangToggle mobile />
              <button
                onClick={toggleTheme}
                title={t.toggleTheme}
                style={{
                  background: 'none',
                  border: '1px solid var(--border-color)',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  padding: '0.55rem 1rem',
                  fontSize: '1.05rem',
                  fontWeight: '700',
                  color: 'var(--text-primary)',
                  letterSpacing: '0.05em',
                  transition: 'all 0.2s ease',
                  width: 'fit-content',
                }}
              >
                {isDark ? <Sun size={20} /> : <Moon size={20} />}
                {isDark ? t.light : t.dark}
              </button>
            </div>
          </>
        ) : (
          <>
            <span style={{ fontSize: '1.1rem', color: 'var(--text-secondary)' }}>{t.adminPanel}</span>
            <button
              onClick={() => { onLogout(); closeMobile(); }}
              className="btn btn-outline"
              style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '1rem', padding: '0.85rem 2rem' }}
            >
              <LogOut size={16} /> {t.logout}
            </button>

            <button
              onClick={toggleTheme}
              title={t.toggleTheme}
              style={{
                background: 'none',
                border: '1px solid var(--border-color)',
                borderRadius: '6px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.55rem 1rem',
                fontSize: '1.05rem',
                fontWeight: '700',
                color: 'var(--text-primary)',
                letterSpacing: '0.05em',
                transition: 'all 0.2s ease',
                width: 'fit-content',
                marginTop: '1rem'
              }}
            >
              {isDark ? <Sun size={20} /> : <Moon size={20} />}
              {isDark ? t.light : t.dark}
            </button>
          </>
        )}
      </div>
    </>
  );
}
