import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import Sections from './components/Sections';
import Modals from './components/Modals';
import AdminDashboard from './components/AdminDashboard';
import NewYearOverlay from './components/NewYearOverlay';
import NewYearPopup from './components/NewYearPopup';
import API_BASE from './config';
import { getAdminToken, getStoredAdminUser, setStoredAdminSession, clearAdminSession } from './utils/adminAuth';
import { readInitialSeasonalTheme, isSeasonalThemeActive, normalizeSeasonalTheme } from './utils/seasonalTheme';

export default function App() {
  const [activeModal, setActiveModal] = useState(null);
  const [adminUser, setAdminUser] = useState(() => (getAdminToken() ? getStoredAdminUser() : null));
  const [isAdmin, setIsAdmin] = useState(() => Boolean(getAdminToken() && getStoredAdminUser()));
  const [lang, setLang] = useState('tr');
  const [mediaRefreshKey, setMediaRefreshKey] = useState(0);
  const [appsOpen, setAppsOpen] = useState(() => {
    if (typeof window !== 'undefined' && window.__INITIAL_DATA__?.settings?.site_apps_open !== undefined) {
      return window.__INITIAL_DATA__.settings.site_apps_open === 'true';
    }
    return localStorage.getItem('site_apps_open') === 'true';
  });
  const [seasonalTheme, setSeasonalTheme] = useState(() => readInitialSeasonalTheme());
  const isNewYearActive = !isAdmin && isSeasonalThemeActive(seasonalTheme);

  const openAdminModal = () => {
    if (window.location.hash !== '#admin-login') {
      window.history.pushState({ modal: 'admin' }, '', '#admin-login');
    }
    setActiveModal('admin');
  };

  const openApplicationModal = () => {
    if (window.location.hash !== '#apply') {
      window.history.pushState({ modal: 'application' }, '', '#apply');
    }
    setActiveModal('application');
  };

  const openInfoModal = () => {
    if (window.location.hash !== '#info') {
      window.history.pushState({ modal: 'info' }, '', '#info');
    }
    setActiveModal('info');
  };

  const closeModal = () => {
    const hash = window.location.hash;
    if (hash === '#apply' || hash === '#admin-login' || hash === '#info') {
      window.history.back();
    } else {
      setActiveModal(null);
    }
  };

  // Sync activeModal with browser history stack (popstate / hashchange)
  useEffect(() => {
    const syncModalWithHash = () => {
      const hash = window.location.hash;
      if (hash === '#apply') {
        setActiveModal('application');
      } else if (hash === '#admin-login') {
        setActiveModal('admin');
      } else if (hash === '#info') {
        setActiveModal('info');
      } else {
        setActiveModal(null);
      }
    };

    // Initial check on page load
    syncModalWithHash();

    window.addEventListener('popstate', syncModalWithHash);
    window.addEventListener('hashchange', syncModalWithHash);
    return () => {
      window.removeEventListener('popstate', syncModalWithHash);
      window.removeEventListener('hashchange', syncModalWithHash);
    };
  }, []);

  // Close active modal on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && activeModal) {
        closeModal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeModal]);

  const handleLoginSuccess = (userObj = null) => {
    const resolvedUser = userObj || getStoredAdminUser();
    setAdminUser(resolvedUser);
    setIsAdmin(true);
    closeModal();
  };

  const handleLogout = () => {
    clearAdminSession();
    setAdminUser(null);
    setIsAdmin(false);
    setAppsOpen(localStorage.getItem('site_apps_open') === 'true');
    setSeasonalTheme(readInitialSeasonalTheme());
    // Admin panelinden çıkışta verileri yeniden yükle
    setMediaRefreshKey(prev => prev + 1);
  };

  // Mevcut token varsa sunucudan güncel rol ve yetkileri doğrula
  useEffect(() => {
    const token = getAdminToken();
    if (!token) return;
    fetch(`${API_BASE}/verify-token/`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        if (!data) return;
        if (data.valid) {
          const user = data.user || getStoredAdminUser();
          setStoredAdminSession(token, user);
          setAdminUser(user);
          setIsAdmin(true);
        } else {
          clearAdminSession();
          setAdminUser(null);
          setIsAdmin(false);
        }
      })
      .catch(() => {
        // Ağ geçici kesintisinde mevcut oturumu bozma
      });
  }, []);

  // Render.com'daki backend uyku modundaysa uyandır (SSR verisi zaten geldiyse ekstra istek atma)
  useEffect(() => {
    if (typeof window !== 'undefined' && window.__INITIAL_DATA__) return;
    const wakeUpBackend = async () => {
      try {
        await fetch(`${API_BASE}/health/`, { signal: AbortSignal.timeout(30000) });
      } catch (e) {
        // Sessizce devam et - sadece uyandırmak için
      }
    };
    wakeUpBackend();
  }, []);

  React.useEffect(() => {
    const handleScroll = () => {
      const winScroll = document.body.scrollTop || document.documentElement.scrollTop;
      const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
      const scrolled = (winScroll / height) * 100;
      const progress = document.getElementById('scroll-progress');
      if (progress) progress.style.width = scrolled + '%';
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Reveal animations on scroll
  React.useEffect(() => {
    const observerOptions = {
      threshold: 0.1
    };

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('active');
        }
      });
    }, observerOptions);

    const revealElements = document.querySelectorAll('.reveal');
    revealElements.forEach(el => observer.observe(el));

    return () => revealElements.forEach(el => observer.unobserve(el));
  }, [isAdmin]);

  return (
    <>
      <div id="scroll-progress"></div>
      <NewYearOverlay
        active={isNewYearActive}
        intensity={seasonalTheme.snowIntensity}
        showSnow={seasonalTheme.showSnow}
        showSanta={seasonalTheme.showSanta}
        showTree={seasonalTheme.showTree}
        lang={lang}
      />
      <NewYearPopup disabled={isAdmin || Boolean(activeModal)} lang={lang} />
      <Navbar
        onOpenAdminModal={openAdminModal}
        onOpenApplicationModal={openApplicationModal}
        onOpenInfoModal={openInfoModal}
        appsOpen={appsOpen}
        isAdmin={isAdmin}
        adminUser={adminUser}
        onLogout={handleLogout}
        lang={lang}
        onLangChange={setLang}
      />

      <main>
        {isAdmin ? (
          <AdminDashboard adminUser={adminUser} onSessionExpired={handleLogout} />
        ) : (
          <Sections
            onOpenAdminModal={openAdminModal}
            onOpenApplicationModal={openApplicationModal}
            onOpenInfoModal={openInfoModal}
            appsOpen={appsOpen}
            onAppsOpenChange={setAppsOpen}
            seasonalTheme={seasonalTheme}
            isNewYearActive={isNewYearActive}
            onSeasonalThemeChange={(cfg) => setSeasonalTheme(normalizeSeasonalTheme(cfg))}
            lang={lang}
            mediaRefreshKey={mediaRefreshKey}
          />
        )}
      </main>

      <Modals
        activeModal={activeModal}
        onClose={closeModal}
        onLoginSuccess={handleLoginSuccess}
        appsOpen={appsOpen}
        lang={lang}
      />
    </>
  );
}
