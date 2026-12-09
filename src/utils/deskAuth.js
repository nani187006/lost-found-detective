const DESK_SESSION_KEY = 'lfd_desk_session_v1';

export function getConfiguredDeskCredentials() {
  const envUser =
    typeof import.meta.env?.VITE_DESK_USERNAME === 'string' && import.meta.env.VITE_DESK_USERNAME.trim()
      ? import.meta.env.VITE_DESK_USERNAME.trim()
      : 'desk@campus.edu';

  const envPass =
    typeof import.meta.env?.VITE_DESK_PASSWORD === 'string' && import.meta.env.VITE_DESK_PASSWORD.trim()
      ? import.meta.env.VITE_DESK_PASSWORD.trim()
      : 'Desk@2026';

  return {
    username: envUser,
    password: envPass,
    isDefaultDemo: !(import.meta.env?.VITE_DESK_USERNAME && import.meta.env?.VITE_DESK_PASSWORD),
  };
}

export function authenticateDeskStaff({ username, password, assignedDesk = 'All Campus Desks' }) {
  const creds = getConfiguredDeskCredentials();
  const normInputUser = String(username || '').trim().toLowerCase();
  const normExpectedUser = creds.username.toLowerCase();

  if (normInputUser === normExpectedUser && String(password || '') === creds.password) {
    const session = {
      username: creds.username,
      assignedDesk,
      loggedInAt: new Date().toISOString(),
    };
    saveDeskSession(session);
    return { ok: true, session };
  }

  return {
    ok: false,
    error: 'Invalid Campus Desk username or password.',
  };
}

export function loadDeskSession() {
  try {
    const raw = window.localStorage.getItem(DESK_SESSION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.username) return parsed;
    }
  } catch {
    // Ignore storage errors
  }
  return null;
}

export function saveDeskSession(session) {
  try {
    if (session) {
      window.localStorage.setItem(DESK_SESSION_KEY, JSON.stringify(session));
    } else {
      window.localStorage.removeItem(DESK_SESSION_KEY);
    }
  } catch {
    // Ignore
  }
}

export function clearDeskSession() {
  saveDeskSession(null);
}
