// Timed New Year / Seasonal Theme utilities using location-agnostic calendar dates.
// Never uses `new Date("YYYY-MM-DD")` (avoids UTC off-by-one timezone drift).

import { getTodayPlainDateString, isSponsorExpired, getSponsorRemainingDays, formatSponsorDate } from './sponsorDate.js';

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

function getDefaultWindow() {
  const today = getTodayPlainDateString();
  const year = Number(today.slice(0, 4)) || 2026;
  const month = Number(today.slice(5, 7)) || 12;
  // Aralık ayındaysak bu Aralık -> gelecek Ocak; Ocak ayındaysak geçen Aralık -> bu Ocak
  if (month === 1) {
    return {
      startDate: `${year - 1}-12-01`,
      endDate: `${year}-01-05`,
      targetYear: year,
    };
  }
  return {
    startDate: `${year}-12-01`,
    endDate: `${year + 1}-01-05`,
    targetYear: year + 1,
  };
}

const DEFAULT_WINDOW = getDefaultWindow();

export const DEFAULT_SEASONAL_THEME = {
  enabled: true,
  theme: 'newyear',
  startDate: DEFAULT_WINDOW.startDate,
  endDate: DEFAULT_WINDOW.endDate,
  snowIntensity: 'medium', // 'light' | 'medium' | 'heavy'
  showSnow: true,
  showSanta: true,
  showTree: true,
  showBanner: true,
  bannerTextTr: `Mutlu Yıllar ${DEFAULT_WINDOW.targetYear}`,
  bannerTextEn: `Happy New Year ${DEFAULT_WINDOW.targetYear}`,
};

function compareIsoDates(a, b) {
  if (!a || !b) return 0;
  const normA = String(a).trim().slice(0, 10);
  const normB = String(b).trim().slice(0, 10);
  if (typeof globalThis.Temporal !== 'undefined') {
    try {
      return globalThis.Temporal.PlainDate.compare(
        globalThis.Temporal.PlainDate.from(normA),
        globalThis.Temporal.PlainDate.from(normB)
      );
    } catch {
      return 0;
    }
  }
  const mA = ISO_DATE_RE.exec(normA);
  const mB = ISO_DATE_RE.exec(normB);
  if (!mA || !mB) return 0;
  for (let i = 1; i <= 3; i++) {
    const diff = Number(mA[i]) - Number(mB[i]);
    if (diff !== 0) return diff < 0 ? -1 : 1;
  }
  return 0;
}

export function normalizeSeasonalTheme(raw) {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_SEASONAL_THEME };
  }
  const intensity = ['light', 'medium', 'heavy'].includes(raw.snowIntensity)
    ? raw.snowIntensity
    : DEFAULT_SEASONAL_THEME.snowIntensity;

  return {
    enabled: typeof raw.enabled === 'boolean' ? raw.enabled : DEFAULT_SEASONAL_THEME.enabled,
    theme: raw.theme || 'newyear',
    startDate: typeof raw.startDate === 'string' && ISO_DATE_RE.test(raw.startDate.trim().slice(0, 10))
      ? raw.startDate.trim().slice(0, 10)
      : DEFAULT_SEASONAL_THEME.startDate,
    endDate: typeof raw.endDate === 'string' && ISO_DATE_RE.test(raw.endDate.trim().slice(0, 10))
      ? raw.endDate.trim().slice(0, 10)
      : DEFAULT_SEASONAL_THEME.endDate,
    snowIntensity: intensity,
    showSnow: typeof raw.showSnow === 'boolean' ? raw.showSnow : DEFAULT_SEASONAL_THEME.showSnow,
    showSanta: typeof raw.showSanta === 'boolean' ? raw.showSanta : DEFAULT_SEASONAL_THEME.showSanta,
    showTree: typeof raw.showTree === 'boolean' ? raw.showTree : DEFAULT_SEASONAL_THEME.showTree,
    showBanner: typeof raw.showBanner === 'boolean' ? raw.showBanner : DEFAULT_SEASONAL_THEME.showBanner,
    bannerTextTr: typeof raw.bannerTextTr === 'string' && raw.bannerTextTr.trim()
      ? raw.bannerTextTr.trim()
      : DEFAULT_SEASONAL_THEME.bannerTextTr,
    bannerTextEn: typeof raw.bannerTextEn === 'string' && raw.bannerTextEn.trim()
      ? raw.bannerTextEn.trim()
      : DEFAULT_SEASONAL_THEME.bannerTextEn,
  };
}

/**
 * Returns status: 'active' | 'scheduled' | 'expired' | 'disabled'
 */
export function getSeasonalThemeStatus(config) {
  const cfg = normalizeSeasonalTheme(config);
  if (!cfg.enabled) return 'disabled';
  const today = getTodayPlainDateString();
  if (cfg.startDate && compareIsoDates(today, cfg.startDate) < 0) {
    return 'scheduled';
  }
  if (cfg.endDate && isSponsorExpired(cfg.endDate)) {
    return 'expired';
  }
  return 'active';
}

export function isSeasonalThemeActive(config) {
  return getSeasonalThemeStatus(config) === 'active';
}

export function getSeasonalRemainingDays(config) {
  const cfg = normalizeSeasonalTheme(config);
  return getSponsorRemainingDays(cfg.endDate);
}

export function formatSeasonalDate(dateStr, lang = 'tr') {
  return formatSponsorDate(dateStr, lang);
}

export const NEW_YEAR_POPUP_END_DATE = '2027-01-02';

/**
 * Returns true while the New Year 2027 greeting popup should still be shown
 * (inclusive through 2027-01-02; stops automatically starting 2027-01-03).
 */
export function isNewYearPopupActive(endDate = NEW_YEAR_POPUP_END_DATE) {
  return !isSponsorExpired(endDate);
}

export function readInitialSeasonalTheme() {
  try {
    const ssrRaw = typeof window !== 'undefined' ? window.__INITIAL_DATA__?.settings?.site_seasonal_theme : null;
    if (ssrRaw) {
      return normalizeSeasonalTheme(JSON.parse(ssrRaw));
    }
    const localRaw = localStorage.getItem('site_seasonal_theme');
    if (localRaw) {
      return normalizeSeasonalTheme(JSON.parse(localRaw));
    }
  } catch {
    // ignore parse errors
  }
  return { ...DEFAULT_SEASONAL_THEME };
}
