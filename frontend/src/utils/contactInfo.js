export const DEFAULT_CONTACT_INFO = {
  email: 'akdenizefficiency@gmail.com',
  instagram: 'https://www.instagram.com/tufanelektromobil?igsh=bW0zemZ0YW9tNXM2',
  linkedin: 'https://www.linkedin.com/company/akdeniz-tufan-elektromobil/',
  labName: 'Tufan Electromobile',
  labSubtitle: 'Araştırma ve Ürün Geliştirme Laboratuvarı',
  address: 'Mühendislik Fakültesi Laboratuvarları, Akdeniz Ünv., 07070 Konyaaltı/Antalya',
  plusCode: 'VJWX+JM Konyaaltı, Antalya',
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Tufan+Electromobile,+VJWX%2BJM+Konyaalt%C4%B1,+Antalya',
};

export function getSafeExternalUrl(url) {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  return /^https?:\/\//i.test(trimmed) ? trimmed : '';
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
      if (typeof contactData[key] === 'string' && contactData[key].trim() !== '') {
        merged[key] = contactData[key].trim();
      }
    }
  }

  return merged;
}

