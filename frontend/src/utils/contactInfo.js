export const DEFAULT_CONTACT_INFO = {
  email: 'akdenizefficiency@gmail.com',
  phone: '', // Telefon numarasını buraya veya Admin Paneli > İletişim sekmesinden girebilirsiniz (örn: '+90 5XX XXX XX XX')
  instagram: 'https://www.instagram.com/tufanelektromobil?igsh=bW0zemZ0YW9tNXM2',
  linkedin: 'https://www.linkedin.com/company/akdeniz-tufan-elektromobil/',
  labName: 'Tufan Electromobile',
  labSubtitle: 'Araştırma ve Ürün Geliştirme Laboratuvarı',
  address: 'Mühendislik Fakültesi Laboratuvarları, Akdeniz Ünv., 07070 Konyaaltı/Antalya',
  plusCode: 'VJWX+JM Konyaaltı, Antalya',
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Tufan+Electromobile,+VJWX%2BJM+Konyaalt%C4%B1,+Antalya',
};

export function buildTelHref(phone) {
  if (!phone || typeof phone !== 'string') return '';
  const trimmed = phone.trim();
  if (!trimmed) return '';
  const hasPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/\D/g, '');
  if (!digits) return '';
  return `tel:${hasPlus ? '+' : ''}${digits}`;
}

export function getSafeExternalUrl(url) {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  return /^https?:\/\//i.test(trimmed) ? trimmed : '';
}

export function buildInstagramDmUrl(instagramUrl) {
  const safeUrl = getSafeExternalUrl(instagramUrl) || DEFAULT_CONTACT_INFO.instagram;
  try {
    const parsed = new URL(safeUrl);
    const segments = parsed.pathname.split('/').filter(Boolean);
    const handle = segments[0];
    if (handle && /^[a-zA-Z0-9._]+$/.test(handle)) {
      return `https://ig.me/m/${handle}`;
    }
  } catch {
    // fallback to profile URL
  }
  return safeUrl;
}

export function buildInfoMailtoUrl(email, lang = 'tr') {
  const addr = (email && email.trim()) || DEFAULT_CONTACT_INFO.email;
  const subject = lang === 'en'
    ? 'Inquiry About TUFAN Electric Vehicle Team'
    : 'TUFAN Elektromobil Takımı Hakkında Bilgi Talebi';
  return `mailto:${addr}?subject=${encodeURIComponent(subject)}`;
}

export function buildMapsEmbedUrl(contact) {
  const c = contact || DEFAULT_CONTACT_INFO;
  const query = c.plusCode
    ? `${c.labName || 'Tufan Electromobile'}, ${c.plusCode}`
    : (c.address || DEFAULT_CONTACT_INFO.address);
  return `https://maps.google.com/maps?q=${encodeURIComponent(query)}&t=&z=16&ie=UTF8&iwloc=&output=embed`;
}

export function mergeContactInfo(contactData, legacySocialData) {
  const merged = { ...DEFAULT_CONTACT_INFO };

  if (legacySocialData && typeof legacySocialData === 'object') {
    if (legacySocialData.instagram && legacySocialData.instagram !== 'https://instagram.com/tufan') {
      merged.instagram = legacySocialData.instagram;
    }
    if (legacySocialData.linkedin && legacySocialData.linkedin !== 'https://linkedin.com/company/tufan') {
      merged.linkedin = legacySocialData.linkedin;
    }
  }

  if (contactData && typeof contactData === 'object') {
    for (const key of Object.keys(DEFAULT_CONTACT_INFO)) {
      if (typeof contactData[key] === 'string') {
        const trimmed = contactData[key].trim();
        if (key === 'phone') {
          merged.phone = trimmed;
        } else if (trimmed !== '') {
          merged[key] = trimmed;
        }
      }
    }
  }

  return merged;
}

