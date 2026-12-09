function readFirebaseConfig() {
  const env = import.meta.env || {};
  return {
    apiKey: (env.VITE_FIREBASE_API_KEY || '').trim(),
    authDomain: (env.VITE_FIREBASE_AUTH_DOMAIN || '').trim(),
    projectId: (env.VITE_FIREBASE_PROJECT_ID || '').trim(),
    storageBucket: (env.VITE_FIREBASE_STORAGE_BUCKET || '').trim(),
    messagingSenderId: (env.VITE_FIREBASE_MESSAGING_SENDER_ID || '').trim(),
    appId: (env.VITE_FIREBASE_APP_ID || '').trim(),
  };
}

export function isFirebaseConfigured() {
  const cfg = readFirebaseConfig();
  return Boolean(cfg.apiKey && cfg.projectId);
}

export function getFunctionsBaseUrl() {
  const url = import.meta.env?.VITE_FIREBASE_FUNCTIONS_URL;
  return typeof url === 'string' ? url.trim().replace(/\/$/, '') : '';
}

let cachedServicesPromise = null;

/**
 * Lazily imports and initializes Firebase modules ONLY when Firebase env vars
 * are configured, keeping the initial static bundle fast and lightweight.
 */
export async function getFirebaseServices() {
  if (!isFirebaseConfigured()) return null;
  if (cachedServicesPromise) return cachedServicesPromise;

  cachedServicesPromise = (async () => {
    const cfg = readFirebaseConfig();
    const [{ initializeApp, getApps }, { getAuth }, { getFirestore }, { getStorage }] = await Promise.all([
      import('firebase/app'),
      import('firebase/auth'),
      import('firebase/firestore'),
      import('firebase/storage'),
    ]);

    const app = getApps().length > 0 ? getApps()[0] : initializeApp(cfg);
    return {
      app,
      auth: getAuth(app),
      db: getFirestore(app),
      storage: cfg.storageBucket ? getStorage(app) : null,
    };
  })();

  return cachedServicesPromise;
}

export async function signInDeskWithFirebase({ email, password, assignedDesk = 'All Campus Desks' }) {
  const services = await getFirebaseServices();
  if (!services) {
    return { ok: false, error: 'Firebase is not configured in environment variables.' };
  }
  try {
    const { signInWithEmailAndPassword } = await import('firebase/auth');
    const cred = await signInWithEmailAndPassword(services.auth, email.trim(), password);
    const tokenResult = await cred.user.getIdTokenResult();
    const tokenDesk = tokenResult?.claims?.assignedDesk;
    return {
      ok: true,
      session: {
        uid: cred.user.uid,
        username: cred.user.email || email.trim(),
        assignedDesk: tokenDesk || assignedDesk,
        authMode: 'firebase',
        loggedInAt: new Date().toISOString(),
      },
    };
  } catch (err) {
    return {
      ok: false,
      error: err?.message || 'Firebase Desk Staff authentication failed.',
    };
  }
}

export async function signOutDeskFirebase() {
  const services = await getFirebaseServices();
  if (!services) return;
  try {
    const { signOut } = await import('firebase/auth');
    await signOut(services.auth);
  } catch {
    // Ignore sign-out errors
  }
}

export async function getCurrentFirebaseIdToken() {
  const services = await getFirebaseServices();
  if (!services?.auth?.currentUser) return '';
  try {
    return await services.auth.currentUser.getIdToken();
  } catch {
    return '';
  }
}

export function subscribeCampusCollections({ onItems, onClaims, onLogs }) {
  let cancelled = false;
  let unsubAll = () => {};

  (async () => {
    const services = await getFirebaseServices();
    if (!services || cancelled) return;

    const { collection, limit, onSnapshot, orderBy, query } = await import('firebase/firestore');

    const unsubItems = onSnapshot(
      query(collection(services.db, 'items'), orderBy('timestamp', 'desc')),
      (snap) => onItems(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
    );

    const unsubClaims = onSnapshot(
      query(collection(services.db, 'claims'), orderBy('approvedAt', 'desc')),
      (snap) => onClaims(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
    );

    const unsubLogs = onSnapshot(
      query(collection(services.db, 'agentLogs'), orderBy('createdAt', 'desc'), limit(60)),
      (snap) => onLogs(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
    );

    unsubAll = () => {
      unsubItems();
      unsubClaims();
      unsubLogs();
    };
  })();

  return () => {
    cancelled = true;
    unsubAll();
  };
}

export async function uploadItemPhotoToFirebaseStorage(dataUrl, itemId) {
  const services = await getFirebaseServices();
  if (!services?.storage || !dataUrl || !dataUrl.startsWith('data:image/')) {
    return dataUrl;
  }
  if (dataUrl.startsWith('data:image/svg+xml')) {
    return dataUrl;
  }
  try {
    const { getDownloadURL, ref, uploadString } = await import('firebase/storage');
    const photoRef = ref(services.storage, `items/${itemId}.jpg`);
    await uploadString(photoRef, dataUrl, 'data_url');
    return await getDownloadURL(photoRef);
  } catch {
    return dataUrl;
  }
}

export async function saveItemToFirestore(item) {
  const services = await getFirebaseServices();
  if (!services) return;
  const { doc, setDoc } = await import('firebase/firestore');
  const { hiddenDetail, ...publicFields } = item;
  await setDoc(doc(services.db, 'items', item.id), publicFields, { merge: true });
  if (hiddenDetail) {
    await setDoc(
      doc(services.db, 'itemSecrets', item.id),
      { hiddenDetail, updatedAt: new Date().toISOString() },
      { merge: true }
    );
  }
}

export async function saveClaimToFirestore(claim) {
  const services = await getFirebaseServices();
  if (!services) return;
  const { doc, setDoc } = await import('firebase/firestore');
  await setDoc(doc(services.db, 'claims', claim.id), claim, { merge: true });
}

export async function saveAgentLogToFirestore(entry) {
  const services = await getFirebaseServices();
  if (!services) return;
  const { doc, setDoc } = await import('firebase/firestore');
  await setDoc(doc(services.db, 'agentLogs', entry.id), {
    ...entry,
    createdAt: new Date().toISOString(),
  });
}
