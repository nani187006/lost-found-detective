const STORAGE_KEY = 'lfd_gemini_api_key';

/**
 * Reads an optional user-supplied Gemini API key from localStorage,
 * falling back to VITE_GEMINI_API_KEY from import.meta.env.
 * Never hardcodes any API key.
 */
export function getActiveGeminiApiKey() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved && saved.trim()) {
        return saved.trim();
      }
    }
  } catch {
    // Ignore storage access errors in restricted environments
  }

  const envKey = import.meta.env?.VITE_GEMINI_API_KEY;
  return typeof envKey === 'string' ? envKey.trim() : '';
}

export function getStoredUserApiKey() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return (window.localStorage.getItem(STORAGE_KEY) || '').trim();
    }
  } catch {
    // Ignore
  }
  return '';
}

export function saveUserApiKey(key) {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const trimmed = (key || '').trim();
      if (trimmed) {
        window.localStorage.setItem(STORAGE_KEY, trimmed);
      } else {
        window.localStorage.removeItem(STORAGE_KEY);
      }
    }
  } catch {
    // Ignore
  }
}

export function isUsingEnvKey() {
  const userKey = getStoredUserApiKey();
  const envKey = typeof import.meta.env?.VITE_GEMINI_API_KEY === 'string' ? import.meta.env.VITE_GEMINI_API_KEY.trim() : '';
  return !userKey && Boolean(envKey);
}
