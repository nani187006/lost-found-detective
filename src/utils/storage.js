import { DEMO_ITEMS } from '../data/demoItems';

const ITEMS_KEY = 'lfd_items_v1';
const CLAIMS_KEY = 'lfd_claims_v1';
const LOGS_KEY = 'lfd_agent_logs_v1';
const DISMISSED_KEY = 'lfd_dismissed_matches_v1';

export function loadItems() {
  try {
    const raw = window.localStorage.getItem(ITEMS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Fallback to demo items
  }
  saveItems(DEMO_ITEMS);
  return DEMO_ITEMS;
}

export function saveItems(items) {
  try {
    window.localStorage.setItem(ITEMS_KEY, JSON.stringify(items));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function loadClaims() {
  try {
    const raw = window.localStorage.getItem(CLAIMS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Ignore
  }
  return [];
}

export function saveClaims(claims) {
  try {
    window.localStorage.setItem(CLAIMS_KEY, JSON.stringify(claims));
  } catch {
    // Ignore
  }
}

export function loadAgentLogs() {
  try {
    const raw = window.localStorage.getItem(LOGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Ignore
  }
  return [];
}

export function saveAgentLogs(logs) {
  try {
    window.localStorage.setItem(LOGS_KEY, JSON.stringify(logs.slice(0, 60)));
  } catch {
    // Ignore
  }
}

export function loadDismissedMatches() {
  try {
    const raw = window.localStorage.getItem(DISMISSED_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Ignore
  }
  return [];
}

export function saveDismissedMatches(ids) {
  try {
    window.localStorage.setItem(DISMISSED_KEY, JSON.stringify(ids));
  } catch {
    // Ignore
  }
}

export function resetDemoWorkspace() {
  saveItems(DEMO_ITEMS);
  saveClaims([]);
  saveAgentLogs([]);
  saveDismissedMatches([]);
  return {
    items: DEMO_ITEMS,
    claims: [],
    dismissedMatchIds: [],
  };
}
