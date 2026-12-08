const STORAGE_KEY = 'matadi-cookie-preferences';

export const defaultCookiePreferences = {
  necessary: true,
  analytics: false,
  marketing: false
};

export function readCookiePreferences() {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (!stored) return null;
    const parsed = JSON.parse(stored);
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      necessary: true,
      analytics: Boolean(parsed.analytics),
      marketing: Boolean(parsed.marketing),
      updatedAt: parsed.updatedAt || null
    };
  } catch (error) {
    console.warn('Impossible de lire les préférences cookies:', error);
    return null;
  }
}

export function saveCookiePreferences({ analytics = false, marketing = false }) {
  const preferences = {
    necessary: true,
    analytics: Boolean(analytics),
    marketing: Boolean(marketing),
    updatedAt: new Date().toISOString()
  };
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
  window.dispatchEvent(new Event('matadi-cookie-preferences-updated'));
  return preferences;
}
