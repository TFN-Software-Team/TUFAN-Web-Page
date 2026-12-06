import React, { useState, useEffect } from 'react';
import {
  Users, ShieldCheck, Cpu, X, Calendar, Camera, Settings,
  Monitor, Megaphone, Wrench, Zap, BatteryCharging,
  Trophy, CheckCircle2, Gauge, Layers, Sparkles, ChevronRight, ArrowLeft,
  Award, Building2, ExternalLink, Mail, Phone, MapPin, Navigation, Copy, Check, Snowflake
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import API_BASE from '../config';
import MediaMarquee from './MediaMarquee';
import { translateToEn, getCachedTranslation, translateDate } from '../utils/translator';
import { isSponsorExpired, normalizeSponsor } from '../utils/sponsorDate';
import { DEFAULT_CONTACT_INFO, mergeContactInfo, buildMapsEmbedUrl, getSafeExternalUrl, buildTelHref } from '../utils/contactInfo';
import { DEFAULT_FAQS_TR, DEFAULT_FAQS_EN, normalizeFaqList } from '../utils/faqData';

const DEFAULT_FEATURE_CARDS_TR = [
  { id: 1, title: 'Disiplinler Arası Ekip Çalışması', description: 'Mühendislik, yazılım ve tasarım alanlarında yetkin öğrencilerle geleceğin araçlarını tasarlıyoruz.' },
  { id: 2, title: 'Yerli ve Milli Üretim', description: 'Batarya yönetim sisteminden motor sürücüsüne kadar kritik bileşenleri yerli imkanlarla geliştiriyoruz.' },
  { id: 3, title: 'Yarışma ve Performans', description: 'Teknofest ve Uluslararası Efficiency Challenge Elektrikli Araç Yarışlarında derece hedefiyle çalışıyoruz.' }
];

const DEFAULT_FEATURE_CARDS_EN = [
  { id: 1, title: 'Cross-Disciplinary Teamwork', description: 'We design the vehicles of the future alongside talented students in engineering, software, and design.' },
  { id: 2, title: 'Domestic & National Production', description: 'From battery management systems to motor drivers, we develop critical components with local capabilities.' },
  { id: 3, title: 'Competition & Performance', description: 'We compete with a podium goal at TEKNOFEST and the International Efficiency Challenge Electric Vehicle Races.' }
];

const DEFAULT_PROJECTS_TR = [
  {
    id: 1,
    title: 'TUFAN Elektromobil v1',
    description: 'TEKNOFEST Efficiency Challenge için geliştirilen yüksek verimli, özel tasarım motor sürücüsü ve hafif karbon-fiber kompozit şasiye sahip elektrikli yarış aracı.',
    category: 'Elektromobil & Efficiency Challenge',
    status: 'Yarış Aracı',
    badge: 'TEKNOFEST EC',
    subsystems: ['Yerli Motor Sürücü', 'Özel BMS (Batarya Yönetim Sistemi)', 'Karbon Fiber Şasi', 'Telemetri & CAN-Bus'],
    specs: [
      { label: 'Azami Hız', value: '110 km/s' },
      { label: 'Batarya Kapasitesi', value: '4.2 kWh Li-Ion' },
      { label: 'Şasi Malzemesi', value: 'Karbon Fiber Kompozit' },
      { label: 'Sürücü Verimi', value: '%94 Peak Verim' },
      { label: 'Araç Ağırlığı', value: '170 kg' },
      { label: 'Menzil', value: '80+ km' }
    ],
    highlights: [
      'Tamamen takım bünyesinde tasarlanıp üretilen yerli FOC motor sürücü mimarisi.',
      'Hücre bazında sıcaklık, gerilim ve akım denetimi sağlayan güvenli Batarya Yönetim Sistemi (BMS).',
      'Havacılık standartlarında vakum infüzyon yöntemiyle üretilen hafif karbon fiber kompozit monokok şasi.',
      'Yarış esnasında tüm kritik araç verilerini canlı olarak pit istasyonuna aktaran telemetri yazılımı.'
    ]
  },
  {
    id: 2,
    title: 'TUFAN Otonom',
    description: 'LiDAR, stereo kamera ve yapay zeka algoritmalarıyla donatılmış, sürücüsüz seyrüsefer kabiliyetine sahip yeni nesil elektrikli araç platformu.',
    category: 'Otonom Araç & Robotaksi',
    status: 'Geliştirme Aşamasında',
    badge: 'Robotaksi Otonom',
    subsystems: ['Sensör Füzyonu (LiDAR & Kamera)', 'Derin Öğrenme Şerit/Engel Tespiti', 'ROS 2 Haberleşme', 'Drive-by-Wire Elektronik Kontrol'],
    specs: [
      { label: 'İşlem Birimi', value: 'NVIDIA Jetson / Endüstriyel PC' },
      { label: 'Algılama Menzili', value: '360° LiDAR + Stereo RGB' },
      { label: 'Yazılım Mimarisi', value: 'ROS 2 Humble / C++ & Python' },
      { label: 'Navigasyon', value: 'SLAM & Dinamik Engel Sakınma' },
      { label: 'Aktüasyon', value: 'Drive-by-Wire Direksiyon & Fren' },
      { label: 'Tepki Süresi', value: '< 40 ms' }
    ],
    highlights: [
      'Gerçek zamanlı derin öğrenme tabanlı nesne tespiti, yaya algılama ve trafik işaretleri tanıma.',
      'LiDAR nokta bulutu ile 3 boyutlu çevre haritalama ve anlık konumlandırma (SLAM).',
      'Araç fren ve direksiyon mekanizmalarını bilgisayar kontrollü çalıştıran elektronik donanım arabirimi.',
      'Donanımsal ve yazılımsal yedekli acil durum durdurma (E-Stop) güvenlik protokolü.'
    ]
  }
];

const DEFAULT_PROJECTS_EN = [
  {
    id: 1,
    title: 'TUFAN Electric Vehicle v1',
    description: 'High efficiency, custom-designed motor driver and lightweight carbon-fiber composite chassis electric race vehicle developed for TEKNOFEST Efficiency Challenge.',
    category: 'Electric Vehicle & Efficiency Challenge',
    status: 'Racing Vehicle',
    badge: 'TEKNOFEST EC',
    subsystems: ['In-house Motor Driver', 'Custom BMS (Battery Management System)', 'Carbon Fiber Chassis', 'Telemetry & CAN-Bus'],
    specs: [
      { label: 'Top Speed', value: '110 km/h' },
      { label: 'Battery Capacity', value: '4.2 kWh Li-Ion' },
      { label: 'Chassis Material', value: 'Carbon Fiber Composite' },
      { label: 'Driver Efficiency', value: '94% Peak Efficiency' },
      { label: 'Vehicle Weight', value: '170 kg' },
      { label: 'Range', value: '80+ km' }
    ],
    highlights: [
      'In-house designed and fabricated field-oriented control (FOC) motor driver architecture.',
      'Cell-level thermal, voltage, and current monitoring battery management system (BMS).',
      'Ultra-lightweight vacuum infusion carbon fiber composite monocoque chassis.',
      'Wireless telemetry system streaming live diagnostics directly to the pit station.'
    ]
  },
  {
    id: 2,
    title: 'TUFAN Autonomous',
    description: 'Next-generation electric vehicle platform equipped with LiDAR, stereo camera, and deep learning algorithms capable of autonomous navigation.',
    category: 'Autonomous Vehicle & Robotaxi',
    status: 'In Active Development',
    badge: 'Robotaksi Autonomous',
    subsystems: ['Sensor Fusion (LiDAR & Camera)', 'Deep Learning Lane/Obstacle Detection', 'ROS 2 Framework', 'Drive-by-Wire Electronic Control'],
    specs: [
      { label: 'Compute Unit', value: 'NVIDIA Jetson / Industrial PC' },
      { label: 'Detection Range', value: '360° LiDAR + Stereo RGB' },
      { label: 'Software Stack', value: 'ROS 2 Humble / C++ & Python' },
      { label: 'Navigation', value: 'SLAM & Dynamic Obstacle Avoidance' },
      { label: 'Actuation', value: 'Drive-by-Wire Steering & Braking' },
      { label: 'Response Time', value: '< 40 ms' }
    ],
    highlights: [
      'Real-time deep learning computer vision for object detection, pedestrians, and road signs.',
      '3D LiDAR point cloud processing for SLAM (Simultaneous Localization and Mapping).',
      'Custom drive-by-wire electronic interface for steering and brake actuation.',
      'Hardware and software fail-safe emergency stop (E-Stop) protocol.'
    ]
  }
];

const DEFAULT_SOCIAL_LINKS = {
  instagram: 'https://www.instagram.com/tufanelektromobil?igsh=bW0zemZ0YW9tNXM2',
  linkedin: 'https://www.linkedin.com/company/akdeniz-tufan-elektromobil/'
};

function safeParseJson(raw, fallback) {
  if (!raw || typeof raw !== 'string') return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function getServerInitialData() {
  if (typeof window === 'undefined') return null;
  const data = window.__INITIAL_DATA__;
  return data && typeof data === 'object' ? data : null;
}

export default function Sections({ onOpenAdminModal, onOpenApplicationModal, onOpenInfoModal, appsOpen = false, onAppsOpenChange, seasonalTheme = null, isNewYearActive = false, onSeasonalThemeChange, lang, mediaRefreshKey = 0 }) {
  const ssrData = getServerInitialData();
  const ssrSettings = ssrData?.settings || {};

  const [siteText, setSiteText] = useState(() =>
    ssrSettings.site_about_text || localStorage.getItem('site_about_text') || ''
  );
  const [heroTitle1, setHeroTitle1] = useState(() =>
    ssrSettings.site_hero_title1 || localStorage.getItem('site_hero_title1') || ''
  );
  const [heroTitle2, setHeroTitle2] = useState(() =>
    ssrSettings.site_hero_title2 || localStorage.getItem('site_hero_title2') || ''
  );
  const [projects, setProjects] = useState(() =>
    Array.isArray(ssrData?.projects) ? ssrData.projects : []
  );
  const [mediaItems, setMediaItems] = useState(() =>
    Array.isArray(ssrData?.media) ? ssrData.media : []
  );
  const [mediaLocations, setMediaLocations] = useState(() => {
    const fromSsr = safeParseJson(ssrSettings.site_media_locations, null);
    if (fromSsr && typeof fromSsr === 'object') return fromSsr;
    const fromLocal = safeParseJson(localStorage.getItem('site_media_locations'), null);
    return fromLocal && typeof fromLocal === 'object' ? fromLocal : {};
  });
  const [sponsors, setSponsors] = useState(() => {
    if (Array.isArray(ssrData?.sponsors) && ssrData.sponsors.length > 0) {
      return ssrData.sponsors.map(normalizeSponsor).filter(Boolean);
    }
    const ssrSponsorsFromSettings = safeParseJson(ssrSettings.site_sponsors, null);
    if (Array.isArray(ssrSponsorsFromSettings)) {
      return ssrSponsorsFromSettings.map(normalizeSponsor).filter(Boolean);
    }
    if (ssrData) return [];
    const localSponsors = safeParseJson(localStorage.getItem('site_sponsors'), []);
    return Array.isArray(localSponsors) ? localSponsors.map(normalizeSponsor).filter(Boolean) : [];
  });
  const [socialLinks, setSocialLinks] = useState(() => {
    const fromSsr = safeParseJson(ssrSettings.site_social_links, null);
    if (fromSsr && typeof fromSsr === 'object') return fromSsr;
    const fromLocal = safeParseJson(localStorage.getItem('site_social_links'), null);
    return fromLocal && typeof fromLocal === 'object' ? fromLocal : DEFAULT_SOCIAL_LINKS;
  });
  const [contactInfo, setContactInfo] = useState(() => {
    const ssrContact = safeParseJson(ssrSettings.site_contact_info, null);
    const ssrSocial = safeParseJson(ssrSettings.site_social_links, null);
    if (ssrContact || ssrSocial) return mergeContactInfo(ssrContact, ssrSocial);
    const localContact = safeParseJson(localStorage.getItem('site_contact_info'), null);
    const localSocial = safeParseJson(localStorage.getItem('site_social_links'), null);
    return mergeContactInfo(localContact, localSocial);
  });
  const [emailCopied, setEmailCopied] = useState(false);
  const [phoneCopied, setPhoneCopied] = useState(false);
  const [featureCards, setFeatureCards] = useState(() => {
    const fromSsr = safeParseJson(ssrSettings.site_feature_cards, null);
    if (Array.isArray(fromSsr)) return fromSsr;
    const fromLocal = safeParseJson(localStorage.getItem('site_feature_cards'), null);
    return Array.isArray(fromLocal) ? fromLocal : null;
  });
  const [faqs, setFaqs] = useState(() => {
    if (ssrSettings.site_faqs !== undefined) {
      const fromSsr = safeParseJson(ssrSettings.site_faqs, null);
      if (Array.isArray(fromSsr)) return normalizeFaqList(fromSsr);
    }
    const localRaw = localStorage.getItem('site_faqs');
    if (localRaw !== null) {
      const fromLocal = safeParseJson(localRaw, null);
      if (Array.isArray(fromLocal)) return normalizeFaqList(fromLocal);
    }
    return null;
  });
  const [selectedMedia, setSelectedMedia] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);

  const t = {
    teamLabel: lang === 'tr' ? 'TUFAN ELEKTROMOBİL TAKIMI' : 'TUFAN ELECTRIC VEHICLE TEAM',
    hero1Default: lang === 'tr' ? 'Geleceğin Elektrikli Araç Teknolojileri' : 'Electric Vehicle Technologies of the Future',
    hero2Default: lang === 'tr' ? 'TUFAN Elektromobil ile Yollarda.' : 'On the Road with TUFAN Electric.',
    aboutDefault: lang === 'tr'
      ? 'TUFAN Elektromobil Takımı, Akdeniz Üniversitesi bünyesinde yerli ve milli elektrikli araç teknolojileri geliştirmek amacıyla kurulmuş disiplinler arası bir mühendislik takımıdır.'
      : 'TUFAN Electric Vehicle Team is an interdisciplinary engineering team founded at Akdeniz University with the aim of developing domestic and national electric vehicle technologies.',
    projectsTitle: lang === 'tr' ? 'Projelerimiz' : 'Our Projects',
    noProjects: lang === 'tr' ? 'Henüz eklenmiş bir proje bulunmamaktadır.' : 'No projects have been added yet.',
    viewDetails: lang === 'tr' ? 'Detayları İncele' : 'View Details',
    projectDetailsTitle: lang === 'tr' ? 'Proje Detayları' : 'Project Details',
    techSpecs: lang === 'tr' ? 'Teknik Özellikler' : 'Technical Specifications',
    subsystems: lang === 'tr' ? 'Geliştirilen Alt Sistemler' : 'Developed Subsystems',
    highlights: lang === 'tr' ? 'Öne Çıkan Mühendislik Başarıları' : 'Key Engineering Highlights',
    applyForProject: lang === 'tr' ? 'Takıma Katıl / Başvuru Yap' : 'Join the Team / Apply',
    learnMoreTeam: lang === 'tr' ? 'Takım Hakkında Daha Fazla Bilgi Al' : 'Learn More About the Team',
    mediaTitle: lang === 'tr' ? 'Medya & Etkinlikler' : 'Media & Events',
    noMedia: lang === 'tr' ? 'Henüz medya öğesi bulunmamaktadır.' : 'No media items available yet.',
    sponsorsTitle: lang === 'tr' ? 'Sponsorlarımız & Destekçilerimiz' : 'Sponsors & Supporters',
    sponsorsSubtitle: lang === 'tr'
      ? 'Yerli ve milli elektrikli araç vizyonumuza güç katan değerli destekçilerimiz.'
      : 'Our valued partners empowering our vision for domestic electric vehicle technologies.',
    noSponsorsTitle: lang === 'tr' ? 'Geleceğin Teknolojisine Destek Olun' : 'Support the Technology of the Future',
    noSponsorsDesc: lang === 'tr'
      ? 'TUFAN Elektromobil Takımı olarak yerli ve milli elektrikli araç projelerimizde yanımızda olacak değerli sponsorlarımızı ve destekçilerimizi bekliyoruz.'
      : 'As the TUFAN Electric Vehicle Team, we welcome valued sponsors and supporters to join us on our electric vehicle journey.',
    contactLinkedin: lang === 'tr' ? 'LinkedIn üzerinden İletişime Geçin' : 'Contact via LinkedIn',
    contactInstagram: lang === 'tr' ? 'Instagram üzerinden Ulaşın' : 'Reach Us on Instagram',
    contactTitle: lang === 'tr' ? 'İletişim' : 'Contact Us',
    contactSubtitle: lang === 'tr'
      ? 'Sponsorluk, teknik iş birlikleri veya takımımız hakkında her türlü soru için bize doğrudan ulaşabilirsiniz.'
      : 'Reach out to us directly for sponsorships, technical collaborations, or any questions about our team.',
    emailLabel: lang === 'tr' ? 'E-posta' : 'Email',
    phoneLabel: lang === 'tr' ? 'Telefon' : 'Phone',
    emailAction: lang === 'tr' ? 'E-posta Gönder' : 'Send Email',
    copyEmail: lang === 'tr' ? 'Kopyala' : 'Copy',
    copiedEmail: lang === 'tr' ? 'Kopyalandı' : 'Copied',
    instagramDesc: lang === 'tr' ? 'Güncel paylaşımlar ve etkinlikler' : 'Latest updates and events',
    linkedinDesc: lang === 'tr' ? 'Kurumsal iletişim ve sponsorluk' : 'Corporate inquiries & sponsorships',
    labLocationTitle: lang === 'tr' ? 'Laboratuvar Konumumuz' : 'Our Laboratory Location',
    openInMaps: lang === 'tr' ? "Google Haritalar'da Aç / Yol Tarifi" : 'Open in Google Maps / Directions',
    footerQuickLinks: lang === 'tr' ? 'Hızlı Bağlantılar' : 'Quick Links',
    footerContactTitle: lang === 'tr' ? 'İletişim Kanallarımız' : 'Contact Channels',
    footerTeamDesc: lang === 'tr'
      ? 'Akdeniz Üniversitesi bünyesinde yerli ve milli elektrikli araç teknolojileri geliştiren mühendislik takımı.'
      : 'Interdisciplinary engineering team developing domestic electric vehicle technologies at Akdeniz University.',
    aboutNav: lang === 'tr' ? 'Hakkımızda' : 'About Us',
    sponsorsNav: lang === 'tr' ? 'Sponsorlarımız' : 'Sponsors',
    faqTitle: lang === 'tr' ? 'Sıkça Sorulan Sorular' : 'Frequently Asked Questions',
    faqSubtitle: lang === 'tr'
      ? 'Takımımız, başvurular, projelerimiz ve sponsorluk süreçleri hakkında en çok merak edilenler.'
      : 'Common questions about our team, applications, projects, and sponsorship opportunities.',
    faqNav: lang === 'tr' ? 'S.S.S.' : 'FAQ',
    dragHint: lang === 'tr' ? 'Sürükleyerek inceleyin' : 'Drag to explore',
    noDescription: lang === 'tr' ? 'Bu etkinlik hakkında henüz ayrıntılı bir açıklama eklenmemiş.' : 'No detailed description has been added for this event yet.',
    close: lang === 'tr' ? 'Kapat' : 'Close',
    back: lang === 'tr' ? 'Geri Dön' : 'Back',
    rights: lang === 'tr' ? '© TUFAN Elektromobil Takımı. Tüm hakları saklıdır.' : '© TUFAN Electric Vehicle Team. All rights reserved.',
    adminLogin: lang === 'tr' ? 'Yönetici Girişi' : 'Admin Login',
    explore: lang === 'tr' ? 'İncele' : 'Explore',
  };

  useEffect(() => {
    const applySettingsMap = (settingsMap, { allowSponsorsFallback = true } = {}) => {
      if (!settingsMap || typeof settingsMap !== 'object') return;
      if (settingsMap.site_about_text) {
        setSiteText(settingsMap.site_about_text);
        localStorage.setItem('site_about_text', settingsMap.site_about_text);
      }
      if (settingsMap.site_hero_title1) {
        setHeroTitle1(settingsMap.site_hero_title1);
        localStorage.setItem('site_hero_title1', settingsMap.site_hero_title1);
      }
      if (settingsMap.site_hero_title2) {
        setHeroTitle2(settingsMap.site_hero_title2);
        localStorage.setItem('site_hero_title2', settingsMap.site_hero_title2);
      }
      if (settingsMap.site_feature_cards) {
        const parsed = safeParseJson(settingsMap.site_feature_cards, null);
        if (Array.isArray(parsed)) {
          setFeatureCards(parsed);
          localStorage.setItem('site_feature_cards', settingsMap.site_feature_cards);
        }
      }
      if (settingsMap.site_social_links) {
        const parsed = safeParseJson(settingsMap.site_social_links, null);
        if (parsed && typeof parsed === 'object') {
          setSocialLinks(parsed);
          localStorage.setItem('site_social_links', settingsMap.site_social_links);
        }
      }
      if (settingsMap.site_contact_info || settingsMap.site_social_links) {
        const parsedContact = safeParseJson(settingsMap.site_contact_info, null);
        const parsedSocial = safeParseJson(settingsMap.site_social_links, null);
        const merged = mergeContactInfo(parsedContact, parsedSocial);
        setContactInfo(merged);
        if (settingsMap.site_contact_info) {
          localStorage.setItem('site_contact_info', settingsMap.site_contact_info);
        }
      }
      if (settingsMap.site_media_locations) {
        const parsedLocs = safeParseJson(settingsMap.site_media_locations, null);
        if (parsedLocs && typeof parsedLocs === 'object') {
          setMediaLocations(parsedLocs);
          localStorage.setItem('site_media_locations', settingsMap.site_media_locations);
        }
      }
      if (settingsMap.site_faqs !== undefined) {
        const parsedFaqs = safeParseJson(settingsMap.site_faqs, null);
        if (Array.isArray(parsedFaqs)) {
          const cleaned = normalizeFaqList(parsedFaqs);
          setFaqs(cleaned);
          localStorage.setItem('site_faqs', JSON.stringify(cleaned));
        }
      }
      if (settingsMap.site_apps_open !== undefined) {
        localStorage.setItem('site_apps_open', settingsMap.site_apps_open);
        if (onAppsOpenChange) onAppsOpenChange(settingsMap.site_apps_open === 'true');
      }
      if (settingsMap.site_seasonal_theme) {
        const parsedTheme = safeParseJson(settingsMap.site_seasonal_theme, null);
        if (parsedTheme && typeof parsedTheme === 'object') {
          localStorage.setItem('site_seasonal_theme', settingsMap.site_seasonal_theme);
          if (onSeasonalThemeChange) onSeasonalThemeChange(parsedTheme);
        }
      }
      if (settingsMap.site_teams) {
        localStorage.setItem('site_teams', settingsMap.site_teams);
      }
      if (allowSponsorsFallback && settingsMap.site_sponsors) {
        const parsed = safeParseJson(settingsMap.site_sponsors, null);
        if (Array.isArray(parsed)) {
          const normalized = parsed.map(normalizeSponsor).filter(Boolean);
          setSponsors(normalized);
          localStorage.setItem('site_sponsors', JSON.stringify(normalized));
        }
      }
    };

    const applyBootstrapPayload = (payload) => {
      if (!payload || typeof payload !== 'object') return;
      const hasSponsorsArray = Array.isArray(payload.sponsors) && payload.sponsors.length > 0;
      applySettingsMap(payload.settings, { allowSponsorsFallback: !hasSponsorsArray });
      if (Array.isArray(payload.projects)) setProjects(payload.projects);
      if (Array.isArray(payload.media)) setMediaItems(payload.media);
      if (hasSponsorsArray) {
        const normalized = payload.sponsors.map(normalizeSponsor).filter(Boolean);
        setSponsors(normalized);
        localStorage.setItem('site_sponsors', JSON.stringify(normalized));
      } else if (Array.isArray(payload.sponsors) && !payload.settings?.site_sponsors) {
        setSponsors([]);
        localStorage.setItem('site_sponsors', JSON.stringify([]));
      }
    };

    // İlk açılışta Vercel SSR verisi (window.__INITIAL_DATA__) zaten hazırsa ekstra ağ isteği atma;
    // sadece localStorage'ı güncel tut (Modals.jsx vb. için). Admin çıkışında (mediaRefreshKey > 0) canlı yenile.
    const initial = getServerInitialData();
    if (initial && mediaRefreshKey === 0) {
      applyBootstrapPayload(initial);
      return;
    }

    let cancelled = false;

    const loadLiveSiteData = async () => {
      // 1. Önce tek istekte tüm veriyi çek (/bootstrap/)
      try {
        const res = await fetch(`${API_BASE}/bootstrap/`);
        if (res.ok) {
          const data = await res.json();
          if (!cancelled) applyBootstrapPayload(data);
          return;
        }
      } catch {
        // Fallback olarak tekil endpoint'leri dene
      }

      // 2. Fallback (backend henüz /bootstrap/ desteklemiyorsa)
      let sponsorsLoadedFromEndpoint = false;
      try {
        const res = await fetch(`${API_BASE}/sponsors/`);
        if (res.ok) {
          const data = await res.json();
          if (!cancelled && Array.isArray(data)) {
            sponsorsLoadedFromEndpoint = true;
            const normalized = data.map(normalizeSponsor).filter(Boolean);
            setSponsors(normalized);
            localStorage.setItem('site_sponsors', JSON.stringify(normalized));
          }
        }
      } catch {
        // /settings/ fallback kullanılacak
      }

      await Promise.all([
        fetch(`${API_BASE}/settings/`)
          .then(res => (res.ok ? res.json() : null))
          .then(data => {
            if (!cancelled && Array.isArray(data)) {
              const settingsMap = {};
              data.forEach(s => { settingsMap[s.key] = s.value; });
              applySettingsMap(settingsMap, { allowSponsorsFallback: !sponsorsLoadedFromEndpoint });
            }
          })
          .catch(err => console.error('Error fetching settings from API:', err)),

        fetch(`${API_BASE}/media/`)
          .then(res => (res.ok ? res.json() : null))
          .then(data => {
            if (!cancelled && Array.isArray(data)) setMediaItems(data);
          })
          .catch(err => console.error('Error fetching media from API:', err)),

        fetch(`${API_BASE}/projeler/`)
          .then(res => (res.ok ? res.json() : null))
          .then(data => {
            if (!cancelled && Array.isArray(data)) setProjects(data);
          })
          .catch(err => console.error('Error fetching projects from API:', err)),
      ]);
    };

    loadLiveSiteData();
    return () => { cancelled = true; };
  }, [mediaRefreshKey]);

  const MEDIA_TRANSLATIONS_EN = {
    'TEKNOFEST Hackathon 2025': {
      title: 'TEKNOFEST Hackathon 2025',
      date: 'May 2025',
      description: 'As the TUFAN Electric Vehicle team, we were awarded first place at the TEKNOFEST 2025 Hackathon event for our local battery management software and telemetry infrastructure.'
    },
    'Elektromobil Şasi Test Etkinliği': {
      title: 'Electric Vehicle Chassis Testing',
      date: 'April 2025',
      description: 'We successfully completed tests on our next-generation carbon fiber chassis. Aerodynamic drag coefficient and structural strength tests exceeded targeted standards.'
    },
    'Kurumsal Sponsorluk Zirvesi': {
      title: 'Corporate Sponsorship Summit',
      date: 'March 2025',
      description: 'Our gala organization bringing together our industry partners and main sponsors to introduce the TUFAN Electric vision and our new vehicle concept.'
    },
    'Otonom Sürüş Çalıştayı': {
      title: 'Autonomous Driving Workshop',
      date: 'February 2025',
      description: 'In-vehicle image processing and lane tracking systems were tested live during a 3-day campus workshop organized by our AI and computer vision team.'
    },
    'Yerli İnovasyon Sergisi': {
      title: 'Local Innovation Exhibition',
      date: 'January 2025',
      description: 'We presented our self-developed high-efficiency motor driver boards and on-board charger units to students and academics at our university innovation exhibition.'
    }
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setSelectedMedia(null);
        setSelectedProject(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const [liveTranslations, setLiveTranslations] = useState({
    hero1: '',
    hero2: '',
    about: '',
    featureCards: {},
    projects: {},
    media: {},
    faqs: {}
  });

  // Admin metinleri değiştirdiğinde İngilizce çevirisini canlı ve otomatik güncelle
  useEffect(() => {
    if (lang !== 'en') return;

    let isMounted = true;

    async function runAutoTranslations() {
      const rawHero1 = heroTitle1 || t.hero1Default;
      const rawHero2 = heroTitle2 || t.hero2Default;
      const rawAbout = siteText || t.aboutDefault;

      const p1 = translateToEn(rawHero1);
      const p2 = translateToEn(rawHero2);
      const pAbout = translateToEn(rawAbout);

      const rawCards = featureCards && featureCards.length > 0 ? featureCards : DEFAULT_FEATURE_CARDS_TR;
      const cardPromises = rawCards.map(async (card) => {
        const titleEn = await translateToEn(card.title);
        const descEn = await translateToEn(card.description);
        return { id: card.id, titleEn, descEn };
      });

      const rawProj = projects && projects.length > 0 ? projects : DEFAULT_PROJECTS_TR;
      const projPromises = rawProj.map(async (proj) => {
        const titleEn = await translateToEn(proj.title);
        const descEn = await translateToEn(proj.description);
        return { id: proj.id, titleEn, descEn };
      });

      const mediaPromises = mediaItems.map(async (item) => {
        const rawLocation = item.location || mediaLocations[String(item.id)] || '';
        const titleEn = await translateToEn(item.title);
        const descEn = await translateToEn(item.description);
        const locationEn = rawLocation ? await translateToEn(rawLocation) : '';
        return { id: item.id, titleEn, descEn, locationEn };
      });

      const faqPromises = Array.isArray(faqs)
        ? faqs.map(async (item) => {
            const qEn = await translateToEn(item.question);
            const aEn = await translateToEn(item.answer);
            return { id: item.id, qEn, aEn };
          })
        : [];

      try {
        const [h1, h2, ab, cards, projs, meds, trFaqs] = await Promise.all([
          p1, p2, pAbout,
          Promise.all(cardPromises),
          Promise.all(projPromises),
          Promise.all(mediaPromises),
          Promise.all(faqPromises)
        ]);

        if (!isMounted) return;

        const fcMap = {};
        cards.forEach(c => { fcMap[c.id] = c; });

        const prMap = {};
        projs.forEach(p => { prMap[p.id] = p; });

        const mdMap = {};
        meds.forEach(m => { mdMap[m.id] = m; });

        const faqMap = {};
        trFaqs.forEach(f => { faqMap[f.id] = f; });

        setLiveTranslations({
          hero1: h1,
          hero2: h2,
          about: ab,
          featureCards: fcMap,
          projects: prMap,
          media: mdMap,
          faqs: faqMap
        });
      } catch (err) {
        console.warn('Live translation error:', err);
      }
    }

    runAutoTranslations();

    return () => { isMounted = false; };
  }, [lang, heroTitle1, heroTitle2, siteText, featureCards, projects, mediaItems, mediaLocations, faqs]);

  const PROJECT_TRANSLATIONS_EN = {
    'TUFAN Elektromobil v1': DEFAULT_PROJECTS_EN[0],
    'TUFAN Otonom': DEFAULT_PROJECTS_EN[1]
  };

  // Varsayılan ve dile göre belirlenen değerler (Canlı Çeviri Destekli)
  const displayHero1 = lang === 'en'
    ? (liveTranslations.hero1 || getCachedTranslation(heroTitle1, t.hero1Default))
    : (heroTitle1 || t.hero1Default);

  const displayHero2 = lang === 'en'
    ? (liveTranslations.hero2 || getCachedTranslation(heroTitle2, t.hero2Default))
    : (heroTitle2 || t.hero2Default);

  const displayAbout = lang === 'en'
    ? (liveTranslations.about || getCachedTranslation(siteText, t.aboutDefault))
    : (siteText || t.aboutDefault);

  const displayFeatureCards = (featureCards && featureCards.length > 0 ? featureCards : DEFAULT_FEATURE_CARDS_TR).map(card => {
    if (lang === 'en') {
      const live = liveTranslations.featureCards[card.id];
      return {
        ...card,
        title: live?.titleEn || getCachedTranslation(card.title, card.title),
        description: live?.descEn || getCachedTranslation(card.description, card.description)
      };
    }
    return card;
  });

  const displayMediaItems = mediaItems.map(item => {
    const resolvedLocation = item.location || mediaLocations[String(item.id)] || '';
    if (lang === 'en') {
      const live = liveTranslations.media[item.id];
      const trans = MEDIA_TRANSLATIONS_EN[item.title];
      return {
        ...item,
        title: live?.titleEn || trans?.title || getCachedTranslation(item.title, item.title),
        date: translateDate(trans?.date || item.date),
        location: resolvedLocation ? (live?.locationEn || getCachedTranslation(resolvedLocation, resolvedLocation)) : '',
        description: live?.descEn || trans?.description || getCachedTranslation(item.description, item.description)
      };
    }
    return {
      ...item,
      location: resolvedLocation
    };
  });

  const displayFaqs = (Array.isArray(faqs) ? faqs : (lang === 'en' ? DEFAULT_FAQS_EN : DEFAULT_FAQS_TR)).map(item => {
    if (lang === 'en' && Array.isArray(faqs)) {
      const live = liveTranslations.faqs?.[item.id];
      const defaultMatch = DEFAULT_FAQS_EN.find(d => d.id === item.id);
      const trMatch = DEFAULT_FAQS_TR.find(d => d.id === item.id);
      const isDefaultUnchanged = trMatch && trMatch.question === item.question && trMatch.answer === item.answer;
      return {
        ...item,
        question: isDefaultUnchanged && defaultMatch
          ? defaultMatch.question
          : (live?.qEn || getCachedTranslation(item.question, item.question)),
        answer: isDefaultUnchanged && defaultMatch
          ? defaultMatch.answer
          : (live?.aEn || getCachedTranslation(item.answer, item.answer)),
      };
    }
    return item;
  });

  const rawProjects = (projects && projects.length > 0)
    ? projects
    : (lang === 'en' ? DEFAULT_PROJECTS_EN : DEFAULT_PROJECTS_TR);

  const displayProjects = rawProjects.map(proj => {
    const defaultList = lang === 'en' ? DEFAULT_PROJECTS_EN : DEFAULT_PROJECTS_TR;
    let enriched = { ...proj };

    if (lang === 'en') {
      const live = liveTranslations.projects[proj.id];
      const hardcodedTrans = PROJECT_TRANSLATIONS_EN[proj.title];
      if (hardcodedTrans) {
        enriched = { ...enriched, ...hardcodedTrans };
      }
      enriched.title = live?.titleEn || hardcodedTrans?.title || getCachedTranslation(proj.title, proj.title);
      enriched.description = live?.descEn || hardcodedTrans?.description || getCachedTranslation(proj.description, proj.description);
    }

    const match = defaultList.find(d =>
      (d.title && proj.title && d.title.toLowerCase() === proj.title.toLowerCase()) ||
      d.id === proj.id
    );

    if (match) {
      enriched = {
        ...match,
        ...enriched,
        specs: match.specs,
        subsystems: match.subsystems,
        highlights: match.highlights,
        badge: enriched.badge || match.badge,
        category: enriched.category || match.category,
        status: enriched.status || match.status
      };
    }
    return enriched;
  });

  const activeSelectedMedia = selectedMedia
    ? (displayMediaItems.find(m => m.id === selectedMedia.id) || selectedMedia)
    : null;

  const activeSelectedProject = selectedProject
    ? (displayProjects.find(p => p.id === selectedProject.id) || selectedProject)
    : null;

  // Stack-based History Navigation Handlers
  const openProject = (project) => {
    sessionStorage.setItem('scroll_before_modal', window.scrollY.toString());
    if (!window.location.hash || window.location.hash === '#' || window.location.hash === '#about') {
      window.history.replaceState({ section: 'projects' }, '', '#projects');
    }
    window.history.pushState({ modal: 'project', id: project.id }, '', `#project-${project.id}`);
    setSelectedProject(project);
  };

  const closeProject = () => {
    if (window.location.hash.startsWith('#project-')) {
      window.history.back();
    } else {
      setSelectedProject(null);
    }
  };

  const openMedia = (item) => {
    sessionStorage.setItem('scroll_before_modal', window.scrollY.toString());
    if (!window.location.hash || window.location.hash === '#' || window.location.hash === '#about') {
      window.history.replaceState({ section: 'media' }, '', '#media');
    }
    window.history.pushState({ modal: 'media', id: item.id }, '', `#media-${item.id}`);
    setSelectedMedia(item);
  };

  const closeMedia = () => {
    if (window.location.hash.startsWith('#media-')) {
      window.history.back();
    } else {
      setSelectedMedia(null);
    }
  };

  // Synchronize Project and Media modals with browser history stack
  useEffect(() => {
    const handlePopState = () => {
      const hash = window.location.hash;

      // Handle Project modal from hash
      if (hash.startsWith('#project-')) {
        const projId = hash.replace('#project-', '');
        const found = displayProjects.find(p => String(p.id) === projId || (p.title && p.title.toLowerCase().replace(/\\s+/g, '-') === projId));
        if (found) {
          setSelectedProject(found);
        }
      } else {
        setSelectedProject(null);
      }

      // Handle Media modal from hash
      if (hash.startsWith('#media-')) {
        const mediaId = hash.replace('#media-', '');
        const found = displayMediaItems.find(m => String(m.id) === mediaId);
        if (found) {
          setSelectedMedia(found);
        }
      } else {
        setSelectedMedia(null);
      }

      // Scroll position restoration when returning to sections
      if (hash === '#projects' || hash === '#media' || hash === '#sponsors' || hash === '#faq' || hash === '#contact') {
        const savedScroll = sessionStorage.getItem('scroll_before_modal');
        if (savedScroll) {
          window.scrollTo({ top: parseInt(savedScroll, 10), behavior: 'smooth' });
          sessionStorage.removeItem('scroll_before_modal');
        } else {
          const el = document.getElementById(hash.substring(1));
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        }
      } else if (hash === '#about' || hash === '' || hash === '#') {
        sessionStorage.removeItem('scroll_before_modal');
        const el = document.getElementById('about');
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }
    };

    // Check initial hash on load
    if (window.location.hash.startsWith('#project-') || window.location.hash.startsWith('#media-')) {
      handlePopState();
    }

    window.addEventListener('popstate', handlePopState);
    window.addEventListener('hashchange', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('hashchange', handlePopState);
    };
  }, [displayProjects, displayMediaItems]);

  // Close modals on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (selectedProject) closeProject();
        if (selectedMedia) closeMedia();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedProject, selectedMedia]);

  const getIconForFeature = (title, index) => {
    const fallbackIcons = [Users, Cpu, ShieldCheck];
    if (!title) {
      return fallbackIcons[index % fallbackIcons.length];
    }
    const upperTitle = title.toUpperCase();
    if (upperTitle.includes('MEKANİK') || upperTitle.includes('MEKANIK') || upperTitle.includes('MECHANICAL')) return Settings;
    if (upperTitle.includes('MOTOR SÜRÜCÜ') || upperTitle.includes('MOTOR SURUCU') || upperTitle.includes('DRIVER')) return Cpu;
    if (upperTitle.includes('YAZILIM') || upperTitle.includes('SOFTWARE')) return Monitor;
    if (upperTitle.includes('İLETİŞİM') || upperTitle.includes('ILETISIM') || upperTitle.includes('DISCIPLINARY') || upperTitle.includes('TEAMWORK')) return Users;
    if (upperTitle.includes('MOTOR')) return Wrench;
    if (upperTitle.includes('ŞARJ') || upperTitle.includes('SARJ')) return Zap;
    if (upperTitle.includes('BATARYA') || upperTitle.includes('BATTERY')) return BatteryCharging;
    if (upperTitle.includes('DOMESTIC') || upperTitle.includes('YERLİ') || upperTitle.includes('PRODUCTION')) return ShieldCheck;
    if (upperTitle.includes('COMPETITION') || upperTitle.includes('PERFORMANCE') || upperTitle.includes('YARIŞMA')) return Zap;
    return fallbackIcons[index % fallbackIcons.length];
  };

  return (
    <div className="container" style={{ paddingTop: '2.5rem' }}>

      {/* Page Header Indicator */}
      <div style={{ textAlign: 'center', marginBottom: '2.5rem', opacity: 0.9, display: 'flex', flexDirection: 'column', alignItems: 'center' }} className="animate-fade-in">
        {isNewYearActive && seasonalTheme?.showBanner !== false && (
          <div className="newyear-greeting-pill">
            <Snowflake size={14} />
            <span>
              {lang === 'en'
                ? (seasonalTheme?.bannerTextEn || 'Happy New Year 2027')
                : (seasonalTheme?.bannerTextTr || 'Mutlu Yıllar 2027')}
            </span>
          </div>
        )}
        <span className="gradient-text" style={{
          fontSize: '0.85rem',
          fontWeight: '800',
          letterSpacing: '0.4em',
          textTransform: 'uppercase',
          borderBottom: '1px solid var(--border-color)',
          paddingBottom: '0.5rem',
          display: 'inline-block'
        }}>
          {t.teamLabel}
        </span>
      </div>

      {/* Corporate Hero / About Section */}
      <section id="about" className="section animate-fade-in">
        <h1 style={{ fontSize: 'clamp(2.5rem, 7vw, 4.5rem)', marginBottom: '1.5rem', maxWidth: '800px', fontWeight: '800', lineHeight: '1.1' }}>
          <span className="gradient-text">{displayHero1}</span><br />
          <span className="gradient-text-reverse">{displayHero2}</span>
        </h1>
        <div style={{ fontSize: 'clamp(1rem, 2.5vw, 1.25rem)', color: 'var(--text-secondary)', maxWidth: '700px', margin: '0 0 2rem 0', fontWeight: '400', lineHeight: '1.8' }} className="markdown-content">
          <ReactMarkdown>{displayAbout}</ReactMarkdown>
        </div>

        <div className="premium-grid">
          {displayFeatureCards.map((card, index) => {
            const Icon = getIconForFeature(card.title, index);
            return (
              <div className="premium-card" key={card.id}>
                <div className="animate-float" style={{
                  width: '56px',
                  height: '56px',
                  backgroundColor: 'var(--tfn-blue)',
                  borderRadius: '16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '1.5rem',
                  color: '#ffffff',
                  boxShadow: '0 10px 25px -5px rgba(17, 57, 150, 0.4)'
                }}>
                  <Icon size={26} strokeWidth={2} />
                </div>
                <h3 style={{ fontSize: '1.25rem', marginBottom: '0.75rem' }}>{card.title}</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', margin: 0 }}>
                  {card.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      <section id="projects" className="section reveal" style={{ borderTop: '1px solid var(--border-color)', paddingTop: '6rem' }}>
        <h2 style={{ fontSize: 'clamp(1.6rem, 4vw, 2.5rem)', marginBottom: '3rem', color: 'var(--text-primary)' }}>{t.projectsTitle}</h2>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          {displayProjects.length === 0 ? (
            <p style={{ color: 'var(--text-secondary)' }}>{t.noProjects}</p>
          ) : (
            displayProjects.map((project, index) => (
              <div
                key={project.id || index}
                className="premium-card project-card-interactive"
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '1.5rem',
                  alignItems: 'center',
                  padding: 'clamp(1.25rem, 3vw, 3rem)'
                }}
              >
                <div style={{ flex: '0 0 auto', padding: '1.25rem', backgroundColor: 'var(--bg-color)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <img src="/teknofest.webp" alt="Teknofest Logo" style={{ width: '32px', height: '32px', objectFit: 'contain', filter: 'grayscale(100%) contrast(1.2) opacity(0.85)' }} />
                </div>
                <div style={{ flex: '1 1 200px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap', marginBottom: '0.4rem' }}>
                    <h3
                      className="project-title-interactive"
                      onClick={() => openProject(project)}
                      style={{
                        fontSize: 'clamp(1.1rem, 3vw, 1.5rem)',
                        margin: 0,
                        cursor: 'pointer'
                      }}
                      title={t.viewDetails}
                    >
                      {project.title}
                    </h3>
                    {project.badge && (
                      <span style={{
                        fontSize: '0.75rem',
                        fontWeight: '700',
                        color: 'var(--tfn-blue)',
                        backgroundColor: 'rgba(17, 57, 150, 0.08)',
                        padding: '0.2rem 0.65rem',
                        borderRadius: '999px',
                        border: '1px solid rgba(17, 57, 150, 0.15)'
                      }}>
                        {project.badge}
                      </span>
                    )}
                  </div>
                  <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', fontSize: '1rem', maxWidth: '650px', lineHeight: '1.6' }}>
                    {project.description}
                  </p>
                  <button
                    className="btn btn-outline"
                    onClick={() => openProject(project)}
                    style={{
                      fontSize: '0.85rem',
                      padding: '0.55rem 1.25rem',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.45rem',
                      cursor: 'pointer'
                    }}
                  >
                    <span>{t.viewDetails}</span>
                    <ChevronRight size={15} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Media & Archive Section */}
      <section id="media" className="section reveal" style={{ borderTop: '1px solid var(--border-color)', paddingTop: '6rem', overflow: 'hidden' }}>
        <h2 style={{ fontSize: '2.5rem', marginBottom: '2rem', color: 'var(--text-primary)' }}>{t.mediaTitle}</h2>

        {displayMediaItems.length === 0 ? (
          <p style={{ color: 'var(--text-secondary)' }}>{t.noMedia}</p>
        ) : (
          <MediaMarquee
            items={displayMediaItems}
            onSelectMedia={(item) => openMedia(item)}
            dragHint={t.dragHint}
            lang={lang}
          />
        )}
      </section>

      {/* Sponsors & Supporters Section */}
      {(() => {
        const activeSponsors = sponsors.filter(s => !isSponsorExpired(s.endDate));
        const getSafeWebsiteUrl = (url) => {
          if (!url || typeof url !== 'string') return '';
          const trimmed = url.trim();
          if (/^https?:\/\//i.test(trimmed)) return trimmed;
          return '';
        };

        return (
          <section id="sponsors" className="section reveal" style={{ borderTop: '1px solid var(--border-color)', paddingTop: '6rem', minHeight: 'auto' }}>
            <div style={{ marginBottom: '2.5rem' }}>
              <h2 style={{ fontSize: 'clamp(1.6rem, 4vw, 2.5rem)', marginBottom: '1.25rem', color: 'var(--text-primary)' }}>
                {t.sponsorsTitle}
              </h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '1.05rem', maxWidth: '640px', margin: 0 }}>
                {t.sponsorsSubtitle}
              </p>
            </div>

            {activeSponsors.length === 0 ? (
              <div
                className="premium-card"
                style={{
                  textAlign: 'center',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '1rem',
                  padding: 'clamp(2rem, 5vw, 3.5rem)'
                }}
              >
                <div style={{
                  width: '60px',
                  height: '60px',
                  borderRadius: '16px',
                  backgroundColor: 'rgba(17, 57, 150, 0.1)',
                  color: 'var(--tfn-blue)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  border: '1px solid rgba(17, 57, 150, 0.18)'
                }}>
                  <Award size={28} />
                </div>
                <h3 style={{ fontSize: '1.35rem', margin: 0, color: 'var(--text-primary)' }}>
                  {t.noSponsorsTitle}
                </h3>
                <p style={{ color: 'var(--text-secondary)', maxWidth: '560px', margin: 0, lineHeight: '1.7' }}>
                  {t.noSponsorsDesc}
                </p>
                <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', justifyContent: 'center', marginTop: '0.75rem' }}>
                  {socialLinks.linkedin && (
                    <a
                      href={socialLinks.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-primary"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
                    >
                      <span>{t.contactLinkedin}</span>
                      <ExternalLink size={15} />
                    </a>
                  )}
                  {socialLinks.instagram && (
                    <a
                      href={socialLinks.instagram}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-outline"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
                    >
                      <span>{t.contactInstagram}</span>
                      <ExternalLink size={15} />
                    </a>
                  )}
                </div>
              </div>
            ) : (
              <div className="sponsors-grid">
                {activeSponsors.map((sponsor) => {
                  const safeUrl = getSafeWebsiteUrl(sponsor.websiteUrl);
                  const cardContent = (
                    <>
                      <div className="sponsor-logo-box">
                        {sponsor.logoUrl ? (
                          <img
                            src={sponsor.logoUrl}
                            alt={sponsor.name}
                            className="sponsor-logo-img"
                            loading="lazy"
                          />
                        ) : (
                          <Building2 size={40} style={{ color: '#94a3b8' }} />
                        )}
                      </div>
                      <h3 className="sponsor-name">
                        <span>{sponsor.name}</span>
                        {safeUrl && <ExternalLink size={14} style={{ opacity: 0.65, flexShrink: 0 }} />}
                      </h3>
                    </>
                  );

                  return safeUrl ? (
                    <a
                      key={sponsor.id}
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="sponsor-card"
                      title={sponsor.name}
                    >
                      {cardContent}
                    </a>
                  ) : (
                    <div key={sponsor.id} className="sponsor-card">
                      {cardContent}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        );
      })()}

      {/* Frequently Asked Questions (FAQ) Section */}
      {displayFaqs.length > 0 && (
        <section
          id="faq"
          className="section reveal"
          aria-labelledby="faq-heading"
          style={{ borderTop: '1px solid var(--border-color)', paddingTop: '6rem', minHeight: 'auto' }}
        >
          <div style={{ marginBottom: '2.5rem' }}>
            <h2 id="faq-heading" style={{ fontSize: 'clamp(1.6rem, 4vw, 2.5rem)', marginBottom: '1.25rem', color: 'var(--text-primary)' }}>
              {t.faqTitle}
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '1.05rem', maxWidth: '640px', margin: 0 }}>
              {t.faqSubtitle}
            </p>
          </div>

          <div className="faq-accordion">
            {displayFaqs.map((item) => (
              <details key={item.id} className="faq-item">
                <summary className="faq-summary">{item.question}</summary>
                <div className="faq-answer">{item.answer}</div>
              </details>
            ))}
          </div>
        </section>
      )}

      {/* Contact & Lab Location Section */}
      {(() => {
        const safeInstagram = getSafeExternalUrl(contactInfo.instagram || socialLinks.instagram);
        const safeLinkedin = getSafeExternalUrl(contactInfo.linkedin || socialLinks.linkedin);
        const safeMapsUrl = getSafeExternalUrl(contactInfo.mapsUrl) || DEFAULT_CONTACT_INFO.mapsUrl;
        const embedUrl = buildMapsEmbedUrl(contactInfo);
        const emailAddr = contactInfo.email || DEFAULT_CONTACT_INFO.email;
        const phoneNum = (contactInfo.phone || '').trim();
        const telHref = buildTelHref(phoneNum);

        const handleCopyEmail = async (e) => {
          e.preventDefault();
          e.stopPropagation();
          try {
            await navigator.clipboard.writeText(emailAddr);
            setEmailCopied(true);
            setTimeout(() => setEmailCopied(false), 2000);
          } catch {
            window.location.href = `mailto:${emailAddr}`;
          }
        };

        const handleCopyPhone = async (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (!phoneNum) return;
          try {
            await navigator.clipboard.writeText(phoneNum);
            setPhoneCopied(true);
            setTimeout(() => setPhoneCopied(false), 2000);
          } catch {
            if (telHref) window.location.href = telHref;
          }
        };

        return (
          <section id="contact" className="section reveal" style={{ borderTop: '1px solid var(--border-color)', paddingTop: '6rem', minHeight: 'auto' }}>
            <div style={{ marginBottom: '2.5rem' }}>
              <h2 style={{ fontSize: 'clamp(1.6rem, 4vw, 2.5rem)', marginBottom: '1.25rem', color: 'var(--text-primary)' }}>
                {t.contactTitle}
              </h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '1.05rem', maxWidth: '640px', margin: 0 }}>
                {t.contactSubtitle}
              </p>
            </div>

            <div className="contact-layout">
              {/* Left Column: Direct Communication Channels (Mail -> Telefon -> Instagram -> LinkedIn) */}
              <div className="contact-channels-stack">
                {/* 1. Email Card */}
                <a href={`mailto:${emailAddr}`} className="contact-channel-card">
                  <div
                    className="contact-icon-badge"
                    style={{ backgroundColor: 'rgba(255, 100, 10, 0.12)', color: 'var(--tfn-orange)' }}
                  >
                    <Mail size={22} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '0.8rem', fontWeight: '600', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                      {t.emailLabel}
                    </div>
                    <div style={{ fontSize: '1.02rem', fontWeight: '700', color: 'var(--text-primary)', wordBreak: 'break-all' }}>
                      {emailAddr}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    className="btn btn-outline"
                    title={emailCopied ? t.copiedEmail : t.copyEmail}
                    style={{ padding: '0.4rem 0.7rem', fontSize: '0.78rem', gap: '0.35rem', flexShrink: 0 }}
                  >
                    {emailCopied ? <Check size={14} style={{ color: '#10b981' }} /> : <Copy size={14} />}
                    <span>{emailCopied ? t.copiedEmail : t.copyEmail}</span>
                  </button>
                </a>

                {/* 2. Phone Card */}
                {phoneNum && (
                  <a href={telHref || undefined} className="contact-channel-card">
                    <div
                      className="contact-icon-badge"
                      style={{ backgroundColor: 'rgba(16, 185, 129, 0.12)', color: '#10b981' }}
                    >
                      <Phone size={22} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: '0.8rem', fontWeight: '600', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                        {t.phoneLabel}
                      </div>
                      <div style={{ fontSize: '1.02rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                        {phoneNum}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyPhone}
                      className="btn btn-outline"
                      title={phoneCopied ? t.copiedEmail : t.copyEmail}
                      style={{ padding: '0.4rem 0.7rem', fontSize: '0.78rem', gap: '0.35rem', flexShrink: 0 }}
                    >
                      {phoneCopied ? <Check size={14} style={{ color: '#10b981' }} /> : <Copy size={14} />}
                      <span>{phoneCopied ? t.copiedEmail : t.copyEmail}</span>
                    </button>
                  </a>
                )}

                {/* 3. Instagram Card */}
                {safeInstagram && (
                  <a
                    href={safeInstagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="contact-channel-card"
                  >
                    <div
                      className="contact-icon-badge"
                      style={{ backgroundColor: 'rgba(225, 48, 108, 0.12)', color: '#e1306c' }}
                    >
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                        <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                      </svg>
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: '0.8rem', fontWeight: '600', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                        Instagram
                      </div>
                      <div style={{ fontSize: '1.02rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                        @tufanelektromobil
                      </div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                        {t.instagramDesc}
                      </div>
                    </div>
                    <ExternalLink size={16} style={{ color: 'var(--text-secondary)', flexShrink: 0 }} />
                  </a>
                )}

                {/* 4. LinkedIn Card */}
                {safeLinkedin && (
                  <a
                    href={safeLinkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="contact-channel-card"
                  >
                    <div
                      className="contact-icon-badge"
                      style={{ backgroundColor: 'rgba(10, 102, 194, 0.12)', color: '#0a66c2' }}
                    >
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
                      </svg>
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: '0.8rem', fontWeight: '600', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                        LinkedIn
                      </div>
                      <div style={{ fontSize: '1.02rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                        Akdeniz TUFAN Elektromobil
                      </div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                        {t.linkedinDesc}
                      </div>
                    </div>
                    <ExternalLink size={16} style={{ color: 'var(--text-secondary)', flexShrink: 0 }} />
                  </a>
                )}
              </div>

              {/* Right Column: Lab Location & Clickable Google Maps Redirect */}
              <div className="contact-location-card">
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.85rem' }}>
                    <div
                      className="contact-icon-badge"
                      style={{ backgroundColor: 'rgba(17, 57, 150, 0.12)', color: 'var(--tfn-blue)' }}
                    >
                      <MapPin size={22} />
                    </div>
                    <div>
                      <div style={{ fontSize: '0.78rem', fontWeight: '700', color: 'var(--tfn-orange)', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
                        {t.labLocationTitle}
                      </div>
                      <h3 style={{ fontSize: '1.2rem', margin: 0, color: 'var(--text-primary)' }}>
                        {contactInfo.labName || DEFAULT_CONTACT_INFO.labName}
                      </h3>
                    </div>
                  </div>

                  <address style={{ fontStyle: 'normal', marginBottom: '0.85rem' }}>
                    <a
                      href={safeMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: '1.6', display: 'inline-block' }}
                      className="site-footer-link"
                    >
                      <span>{contactInfo.address || DEFAULT_CONTACT_INFO.address}</span>
                    </a>
                    {contactInfo.plusCode && (
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', opacity: 0.8, marginTop: '0.35rem' }}>
                        Plus Code: {contactInfo.plusCode}
                      </div>
                    )}
                  </address>
                </div>

                {/* Embedded Interactive Map Preview */}
                <div className="contact-map-frame">
                  <iframe
                    title={`${contactInfo.labName || 'Tufan Electromobile'} Google Maps`}
                    src={embedUrl}
                    width="100%"
                    height="100%"
                    style={{ border: 0, display: 'block' }}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    allowFullScreen
                  />
                </div>

                <a
                  href={safeMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary"
                  style={{ width: '100%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
                >
                  <Navigation size={16} />
                  <span>{t.openInMaps}</span>
                  <ExternalLink size={15} />
                </a>
              </div>
            </div>
          </section>
        );
      })()}

      {/* Media Item Detail Modal */}
      {activeSelectedMedia && (
        <div className="modal-overlay active" onClick={closeMedia}>
          <div
            className="modal-content"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: '650px', padding: '2rem' }}
          >
            {/* Top Navigation Bar with Back Button */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <button
                type="button"
                className="btn btn-outline"
                onClick={closeMedia}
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
                onClick={closeMedia}
                aria-label={t.close}
              >
                <X size={22} />
              </button>
            </div>

            {/* Image display */}
            <div style={{
              width: '100%',
              maxHeight: '380px',
              backgroundColor: 'var(--bg-secondary)',
              borderRadius: '16px',
              overflow: 'hidden',
              marginBottom: '1.5rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '1px solid var(--border-color)'
            }}>
              {activeSelectedMedia.imageUrl ? (
                <img
                  src={activeSelectedMedia.imageUrl}
                  alt={activeSelectedMedia.title}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', maxHeight: '380px', display: 'block' }}
                />
              ) : (
                <div style={{ padding: '3rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
                  <Camera size={48} />
                  <span>TUFAN {lang === 'tr' ? 'Elektromobil' : 'Electric'}</span>
                </div>
              )}
            </div>

            {/* Date & Location Tags */}
            {(activeSelectedMedia.date || activeSelectedMedia.location) && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap', marginBottom: '0.85rem' }}>
                {activeSelectedMedia.date && (
                  <span style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    fontSize: '0.8rem',
                    color: 'var(--tfn-orange)',
                    fontWeight: '600',
                    backgroundColor: 'rgba(255, 100, 10, 0.1)',
                    padding: '0.3rem 0.8rem',
                    borderRadius: '999px'
                  }}>
                    <Calendar size={13} /> {activeSelectedMedia.date}
                  </span>
                )}
                {activeSelectedMedia.location && (
                  <span style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    fontSize: '0.8rem',
                    color: 'var(--tfn-blue)',
                    fontWeight: '600',
                    backgroundColor: 'rgba(17, 57, 150, 0.1)',
                    padding: '0.3rem 0.8rem',
                    borderRadius: '999px',
                    border: '1px solid rgba(17, 57, 150, 0.18)'
                  }}>
                    <MapPin size={13} /> {activeSelectedMedia.location}
                  </span>
                )}
              </div>
            )}

            {/* Event Title */}
            <h3 style={{ fontSize: '1.6rem', marginBottom: '1rem', color: 'var(--text-primary)' }}>
              {activeSelectedMedia.title}
            </h3>

            {/* Event Description */}
            <div style={{ color: 'var(--text-secondary)', fontSize: '1rem', lineHeight: '1.7', whiteSpace: 'pre-wrap', marginBottom: '2rem' }}>
              {activeSelectedMedia.description || t.noDescription}
            </div>

            <button
              className="btn btn-outline"
              onClick={closeMedia}
              style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
            >
              <ArrowLeft size={16} />
              <span>{t.back}</span>
            </button>
          </div>
        </div>
      )}

      {/* Project Detail Modal */}
      {activeSelectedProject && (
        <div className="modal-overlay active" onClick={closeProject}>
          <div
            className="modal-content"
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: '740px',
              padding: 'clamp(1.5rem, 4vw, 2.5rem)',
              maxHeight: '90vh',
              overflowY: 'auto'
            }}
          >
            {/* Top Navigation Bar with Back Button */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <button
                type="button"
                className="btn btn-outline"
                onClick={closeProject}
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
                onClick={closeProject}
                aria-label={t.close}
              >
                <X size={22} />
              </button>
            </div>

            {/* Top Badges */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                fontSize: '0.8rem',
                color: 'var(--tfn-blue)',
                fontWeight: '700',
                backgroundColor: 'rgba(17, 57, 150, 0.1)',
                padding: '0.35rem 0.85rem',
                borderRadius: '999px',
                border: '1px solid rgba(17, 57, 150, 0.2)'
              }}>
                <Trophy size={14} />
                {activeSelectedProject.badge || (lang === 'tr' ? 'TEKNOFEST Projesi' : 'TEKNOFEST Project')}
              </span>

              {activeSelectedProject.category && (
                <span style={{
                  fontSize: '0.8rem',
                  color: 'var(--text-secondary)',
                  backgroundColor: 'var(--bg-secondary)',
                  padding: '0.35rem 0.85rem',
                  borderRadius: '999px',
                  border: '1px solid var(--border-color)'
                }}>
                  {activeSelectedProject.category}
                </span>
              )}

              {activeSelectedProject.status && (
                <span style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  fontSize: '0.8rem',
                  color: 'var(--tfn-orange)',
                  fontWeight: '600',
                  backgroundColor: 'rgba(255, 100, 10, 0.1)',
                  padding: '0.35rem 0.85rem',
                  borderRadius: '999px'
                }}>
                  <Sparkles size={13} />
                  {activeSelectedProject.status}
                </span>
              )}
            </div>

            {/* Project Title */}
            <h2 style={{
              fontSize: 'clamp(1.5rem, 3.5vw, 2.2rem)',
              fontWeight: '800',
              lineHeight: '1.2',
              marginBottom: '1.25rem',
              color: 'var(--text-primary)'
            }}>
              {activeSelectedProject.title}
            </h2>

            {/* Banner card */}
            <div style={{
              background: 'linear-gradient(135deg, rgba(17, 57, 150, 0.08) 0%, rgba(255, 100, 10, 0.06) 100%)',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-md)',
              padding: '1.25rem 1.5rem',
              marginBottom: '1.75rem',
              display: 'flex',
              alignItems: 'center',
              gap: '1.25rem',
              flexWrap: 'wrap'
            }}>
              <div style={{
                width: '56px',
                height: '56px',
                borderRadius: '14px',
                backgroundColor: 'var(--bg-color)',
                border: '1px solid var(--border-color)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                boxShadow: 'var(--shadow-sm)'
              }}>
                <img
                  src="/teknofest.webp"
                  alt="Teknofest"
                  style={{ width: '36px', height: '36px', objectFit: 'contain' }}
                />
              </div>
              <div style={{ flex: '1 1 220px' }}>
                <div style={{ fontSize: '0.85rem', fontWeight: '700', letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--tfn-blue)', marginBottom: '0.2rem' }}>
                  Akdeniz Üniversitesi TUFAN Takımı
                </div>
                <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                  {lang === 'tr'
                    ? 'Yerli ve milli imkanlarla geliştirilen yüksek teknolojili mühendislik aracı.'
                    : 'High-tech engineering vehicle developed with domestic and national capabilities.'}
                </div>
              </div>
            </div>

            {/* Description */}
            <div style={{ marginBottom: '2rem' }}>
              <div style={{
                color: 'var(--text-primary)',
                fontSize: '1rem',
                lineHeight: '1.8'
              }} className="markdown-content">
                <ReactMarkdown>{activeSelectedProject.description}</ReactMarkdown>
              </div>
            </div>

            {/* Technical Specifications */}
            {activeSelectedProject.specs && activeSelectedProject.specs.length > 0 && (
              <div style={{ marginBottom: '2rem' }}>
                <h4 style={{
                  fontSize: '0.95rem',
                  fontWeight: '700',
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  color: 'var(--text-primary)',
                  marginBottom: '1rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}>
                  <Gauge size={17} color="var(--tfn-blue)" />
                  {t.techSpecs}
                </h4>
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                  gap: '0.75rem'
                }}>
                  {activeSelectedProject.specs.map((spec, sIdx) => (
                    <div
                      key={sIdx}
                      style={{
                        padding: '0.85rem 1rem',
                        backgroundColor: 'var(--bg-secondary)',
                        border: '1px solid var(--border-color)',
                        borderRadius: 'var(--radius-sm)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.2rem'
                      }}
                    >
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        {spec.label}
                      </span>
                      <span style={{ fontSize: '0.95rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                        {spec.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Subsystems */}
            {activeSelectedProject.subsystems && activeSelectedProject.subsystems.length > 0 && (
              <div style={{ marginBottom: '2rem' }}>
                <h4 style={{
                  fontSize: '0.95rem',
                  fontWeight: '700',
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  color: 'var(--text-primary)',
                  marginBottom: '0.75rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}>
                  <Layers size={17} color="var(--tfn-blue)" />
                  {t.subsystems}
                </h4>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                  {activeSelectedProject.subsystems.map((sub, subIdx) => (
                    <span
                      key={subIdx}
                      style={{
                        fontSize: '0.85rem',
                        fontWeight: '500',
                        color: 'var(--text-primary)',
                        backgroundColor: 'var(--bg-secondary)',
                        padding: '0.4rem 0.85rem',
                        borderRadius: 'var(--radius-sm)',
                        border: '1px solid var(--border-color)'
                      }}
                    >
                      {sub}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Highlights */}
            {activeSelectedProject.highlights && activeSelectedProject.highlights.length > 0 && (
              <div style={{ marginBottom: '2rem' }}>
                <h4 style={{
                  fontSize: '0.95rem',
                  fontWeight: '700',
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  color: 'var(--text-primary)',
                  marginBottom: '1rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}>
                  <CheckCircle2 size={17} color="var(--tfn-blue)" />
                  {t.highlights}
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                  {activeSelectedProject.highlights.map((hl, hlIdx) => (
                    <div
                      key={hlIdx}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '0.65rem',
                        fontSize: '0.95rem',
                        color: 'var(--text-secondary)',
                        lineHeight: '1.6'
                      }}
                    >
                      <CheckCircle2 size={16} color="var(--tfn-orange)" style={{ flexShrink: 0, marginTop: '0.25rem' }} />
                      <span>{hl}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Actions */}
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginTop: '1.5rem', paddingTop: '1.5rem', borderTop: '1px solid var(--border-color)' }}>
              {appsOpen && onOpenApplicationModal ? (
                <button
                  className="btn btn-primary"
                  onClick={() => {
                    onOpenApplicationModal();
                  }}
                  style={{
                    flex: '1 1 220px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem'
                  }}
                >
                  <Users size={16} />
                  <span>{t.applyForProject}</span>
                </button>
              ) : onOpenInfoModal && (
                <button
                  className="btn btn-primary"
                  onClick={() => {
                    onOpenInfoModal();
                  }}
                  style={{
                    flex: '1 1 220px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem'
                  }}
                >
                  <Mail size={16} />
                  <span>{t.learnMoreTeam}</span>
                </button>
              )}
              <button
                className="btn btn-outline"
                onClick={closeProject}
                style={{
                  flex: onOpenApplicationModal ? '0 1 140px' : '1 1 100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.45rem'
                }}
              >
                <ArrowLeft size={16} />
                <span>{t.back}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Footer with Contact Channels */}
      {(() => {
        const footerInstagram = getSafeExternalUrl(contactInfo.instagram || socialLinks.instagram);
        const footerLinkedin = getSafeExternalUrl(contactInfo.linkedin || socialLinks.linkedin);
        const footerMapsUrl = getSafeExternalUrl(contactInfo.mapsUrl) || DEFAULT_CONTACT_INFO.mapsUrl;
        const footerEmail = contactInfo.email || DEFAULT_CONTACT_INFO.email;
        const footerPhone = (contactInfo.phone || '').trim();
        const footerTelHref = buildTelHref(footerPhone);

        return (
          <footer className="site-footer">
            <div className="site-footer-grid">
              {/* Brand & Summary */}
              <div>
                <div style={{ fontWeight: '800', fontSize: '1.25rem', letterSpacing: '-0.05em', display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.85rem' }}>
                  <img src="/tufan.jpg" alt="TUFAN" className="logo-themed" style={{ height: '32px', width: '32px', objectFit: 'contain', borderRadius: '50%' }} />
                  <span>TUFAN</span>
                </div>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', lineHeight: '1.65', margin: 0, maxWidth: '340px' }}>
                  {t.footerTeamDesc}
                </p>
              </div>

              {/* Quick Section Links */}
              <div>
                <h4 style={{ fontSize: '0.82rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-primary)', marginBottom: '1rem' }}>
                  {t.footerQuickLinks}
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                  <a href="#about" className="site-footer-link">{t.aboutNav}</a>
                  <a href="#projects" className="site-footer-link">{t.projectsTitle}</a>
                  <a href="#media" className="site-footer-link">{t.mediaTitle}</a>
                  <a href="#sponsors" className="site-footer-link">{t.sponsorsNav}</a>
                  <a href="#faq" className="site-footer-link">{t.faqNav}</a>
                  <a href="#contact" className="site-footer-link">{t.contactTitle}</a>
                </div>
              </div>

              {/* Contact Channels */}
              <div>
                <h4 style={{ fontSize: '0.82rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-primary)', marginBottom: '1rem' }}>
                  {t.footerContactTitle}
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
                  <a href={`mailto:${footerEmail}`} className="site-footer-link">
                    <Mail size={15} style={{ color: 'var(--tfn-orange)', flexShrink: 0 }} />
                    <span style={{ wordBreak: 'break-all' }}>{footerEmail}</span>
                  </a>
                  {footerPhone && (
                    <a href={footerTelHref || undefined} className="site-footer-link">
                      <Phone size={15} style={{ color: '#10b981', flexShrink: 0 }} />
                      <span>{footerPhone}</span>
                    </a>
                  )}
                  <div style={{ display: 'flex', gap: '1.15rem', marginTop: '0.1rem', flexWrap: 'wrap' }}>
                    {footerInstagram && (
                      <a href={footerInstagram} target="_blank" rel="noopener noreferrer" className="site-footer-link" style={{ fontWeight: '600' }}>
                        <span>Instagram</span>
                        <ExternalLink size={13} />
                      </a>
                    )}
                    {footerLinkedin && (
                      <a href={footerLinkedin} target="_blank" rel="noopener noreferrer" className="site-footer-link" style={{ fontWeight: '600' }}>
                        <span>LinkedIn</span>
                        <ExternalLink size={13} />
                      </a>
                    )}
                  </div>
                  <a href={footerMapsUrl} target="_blank" rel="noopener noreferrer" className="site-footer-link" style={{ alignItems: 'flex-start', marginTop: '0.15rem' }}>
                    <MapPin size={15} style={{ color: 'var(--tfn-blue)', flexShrink: 0, marginTop: '0.2rem' }} />
                    <span>{contactInfo.address || DEFAULT_CONTACT_INFO.address}</span>
                  </a>
                </div>
              </div>
            </div>

            <div className="site-footer-bottom">
              <span>{t.rights}</span>
              <button
                onClick={onOpenAdminModal}
                style={{ background: 'none', border: 'none', padding: 0, color: 'var(--text-secondary)', opacity: 0.2, cursor: 'pointer', fontSize: '0.8rem', transition: 'opacity 0.2s ease' }}
                onMouseEnter={(e) => e.target.style.opacity = 0.75}
                onMouseLeave={(e) => e.target.style.opacity = 0.2}
              >
                {t.adminLogin}
              </button>
            </div>
          </footer>
        );
      })()}
    </div>
  );
}
