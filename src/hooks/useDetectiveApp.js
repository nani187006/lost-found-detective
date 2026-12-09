import { useCallback, useEffect, useMemo, useState } from 'react';
import { runDetectiveMatchingAgent } from '../agents/detectiveMatchingAgent';
import { runOwnershipVerifierAgent } from '../agents/ownershipVerifierAgent';
import {
  completeDeskPickup,
  getPickupDesk,
  markItemReceivedAtDesk,
  revokeDeskClaim,
  runRecoveryCoordinatorAgent,
} from '../agents/recoveryCoordinatorAgent';
import { runVisionIntakeAgent } from '../agents/visionIntakeAgent';
import { getActiveGeminiApiKey, saveUserApiKey } from '../utils/apiKey';
import { clearDeskSession, loadDeskSession } from '../utils/deskAuth';
import {
  getCurrentFirebaseIdToken,
  getFunctionsBaseUrl,
  isFirebaseConfigured,
  saveAgentLogToFirestore,
  saveClaimToFirestore,
  saveItemToFirestore,
  signOutDeskFirebase,
  subscribeCampusCollections,
  uploadItemPhotoToFirebaseStorage,
} from '../utils/firebaseClient';
import {
  loadAgentLogs,
  loadClaims,
  loadDismissedMatches,
  loadItems,
  resetDemoWorkspace,
  saveAgentLogs,
  saveClaims,
  saveDismissedMatches,
  saveItems,
} from '../utils/storage';

function createLogEntry({ agent, step, status = 'info', detail = '', latencyMs }) {
  const now = new Date();
  const computedLatency =
    typeof latencyMs === 'number'
      ? Math.max(1, Math.round(latencyMs))
      : agent.includes('Detective')
        ? 13
        : agent.includes('Vision')
          ? 31
          : agent.includes('Verifier')
            ? 24
            : 11;
  return {
    id: `log-${now.getTime()}-${Math.random().toString(36).slice(2, 7)}`,
    agent,
    step,
    status,
    detail,
    latencyMs: computedLatency,
    displayTime: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
  };
}

export function useDetectiveApp() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [items, setItems] = useState(() => loadItems());
  const [claims, setClaims] = useState(() => loadClaims());
  const [logs, setLogs] = useState(() => loadAgentLogs());
  const [dismissedMatchIds, setDismissedMatchIds] = useState(() => loadDismissedMatches());
  const [apiKey, setApiKey] = useState(() => getActiveGeminiApiKey());
  const [deskSession, setDeskSession] = useState(() => loadDeskSession());
  const [isAnalyzingReport, setIsAnalyzingReport] = useState(false);
  const [isVerifyingClaim, setIsVerifyingClaim] = useState(false);
  const [notificationAlert, setNotificationAlert] = useState(null);

  const firebaseEnabled = isFirebaseConfigured();

  const appendLog = useCallback(
    (entryData) => {
      const entry = createLogEntry(entryData);
      setLogs((prev) => {
        const next = [entry, ...prev].slice(0, 60);
        saveAgentLogs(next);
        return next;
      });
      if (firebaseEnabled) {
        saveAgentLogToFirestore(entry).catch(() => {});
      }
    },
    [firebaseEnabled]
  );

  const matches = useMemo(
    () => runDetectiveMatchingAgent(items, claims, undefined, dismissedMatchIds),
    [items, claims, dismissedMatchIds]
  );

  const highMatchCount = useMemo(
    () => matches.filter((m) => m.totalScore >= 70 && m.timelineValid && !m.claim && !m.isDismissed).length,
    [matches]
  );

  const deskPendingCount = useMemo(() => {
    const pendingPickups = claims.filter((c) => c.status === 'Approved').length;
    const pendingDropOffs = items.filter(
      (i) => i.type === 'Found' && i.status !== 'Collected' && i.custodyStatus !== 'At Desk'
    ).length;
    return pendingPickups + pendingDropOffs;
  }, [claims, items]);

  useEffect(() => {
    if (!firebaseEnabled) return undefined;
    return subscribeCampusCollections({
      onItems: (remoteItems) => {
        if (remoteItems.length > 0) setItems(remoteItems);
      },
      onClaims: (remoteClaims) => setClaims(remoteClaims),
      onLogs: (remoteLogs) => {
        if (remoteLogs.length > 0) setLogs(remoteLogs);
      },
    });
  }, [firebaseEnabled]);

  useEffect(() => {
    if (logs.length === 0) {
      const seededLogs = [];
      const collect = (entryData) => seededLogs.unshift(createLogEntry(entryData));

      collect({
        agent: 'Vision Intake Agent',
        step: `Indexed ${items.length} pre-loaded campus Lost & Found items`,
        status: 'success',
        detail:
          'Ready for multimodal gemini-2.5-flash-lite (with gemini-3-flash-preview fallback) or Smart Offline AI intake.',
      });
      runDetectiveMatchingAgent(items, claims, collect);

      setLogs(seededLogs);
      saveAgentLogs(seededLogs);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleSaveApiKey(newKey) {
    saveUserApiKey(newKey);
    const active = getActiveGeminiApiKey();
    setApiKey(active);
    appendLog({
      agent: 'Vision Intake Agent',
      step: active
        ? 'Switched to Gemini Live Mode (gemini-2.5-flash-lite)'
        : 'Switched to Smart Offline AI Fallback Mode',
      status: 'info',
      detail: active
        ? 'API key configured in browser localStorage.'
        : 'Using built-in deterministic NLP and semantic verification.',
    });
  }

  async function handleReportSubmit(formData) {
    setIsAnalyzingReport(true);
    try {
      const itemId = `item-${Date.now()}`;
      const extracted = await runVisionIntakeAgent(formData, apiKey, appendLog);
      const imageUrl = firebaseEnabled
        ? await uploadItemPhotoToFirebaseStorage(formData.imageDataUrl, itemId)
        : formData.imageDataUrl;

      const newItem = {
        id: itemId,
        type: formData.type,
        title: formData.title,
        description: formData.description,
        category: extracted.category,
        color: extracted.color,
        brand: extracted.brand,
        location: formData.location,
        timestamp: formData.timestamp,
        hiddenDetail: extracted.hiddenDetail,
        keywords: extracted.keywords,
        imageUrl,
        reporterName: formData.reporterName,
        status: 'Open',
        custodyStatus: formData.type === 'Found' ? 'Pending Drop-Off' : undefined,
        isDemo: false,
      };

      const nextItems = [newItem, ...items];
      setItems(nextItems);
      saveItems(nextItems);
      if (firebaseEnabled) {
        saveItemToFirestore(newItem).catch(() => {});
      }

      const updatedMatches = runDetectiveMatchingAgent(nextItems, claims, appendLog, dismissedMatchIds);
      const topMatch = updatedMatches.find(
        (m) => (m.lostItem.id === newItem.id || m.foundItem.id === newItem.id) && m.qualifiesForVerification
      );

      if (formData.type === 'Found') {
        const dropOffDesk = getPickupDesk(formData.location);
        appendLog({
          agent: 'Recovery Coordinator Agent',
          step: `Issued finder drop-off instruction for "${newItem.title}"`,
          status: 'info',
          detail: `Please submit the item at ${dropOffDesk}.`,
        });

        setNotificationAlert({
          id: `alert-dropoff-${Date.now()}`,
          tone: 'emerald',
          title: 'Found Report Logged — Submit Item to Representative Desk',
          message: topMatch
            ? `Thank you! Please hand "${newItem.title}" in at ${dropOffDesk}. A ${topMatch.totalScore}% Lost match was also detected!`
            : `Thank you! Please hand "${newItem.title}" in at ${dropOffDesk}. Desk staff will check it in for the verified owner.`,
        });
      } else if (topMatch) {
        setNotificationAlert({
          id: `alert-match-${Date.now()}`,
          tone: 'amber',
          title: `High-Confidence Match Found (${topMatch.totalScore}%)!`,
          message: `Detective Matching Agent paired "${newItem.title}" with "${
            topMatch.lostItem.id === newItem.id ? topMatch.foundItem.title : topMatch.lostItem.title
          }". Open AI Matches to verify ownership.`,
        });
      }

      setActiveTab('matches');
    } finally {
      setIsAnalyzingReport(false);
    }
  }

  async function handleVerifyOwnership({ match, questions, answers }) {
    setIsVerifyingClaim(true);
    try {
      const verification = await runOwnershipVerifierAgent(
        { foundItem: match.foundItem, lostItem: match.lostItem, questions, answers },
        apiKey,
        appendLog
      );

      if (!verification.passed) {
        return { verification, recovery: null };
      }

      const recovery = runRecoveryCoordinatorAgent({ match, verificationResult: verification }, appendLog);
      if (recovery) {
        const nextClaims = [recovery.claim, ...claims];
        setClaims(nextClaims);
        saveClaims(nextClaims);
        if (firebaseEnabled) {
          saveClaimToFirestore(recovery.claim).catch(() => {});
        }
        setNotificationAlert({ ...recovery.alert, tone: 'emerald' });
      }

      return { verification, recovery };
    } finally {
      setIsVerifyingClaim(false);
    }
  }

  function handleDismissMatch(matchId) {
    setDismissedMatchIds((prev) => {
      const next = Array.from(new Set([...prev, matchId]));
      saveDismissedMatches(next);
      return next;
    });
    appendLog({
      agent: 'Detective Matching Agent',
      step: 'Match pair dismissed as false positive',
      status: 'info',
      detail: `Dismissed candidate ${matchId}. You can restore dismissed matches anytime from AI Matches.`,
    });
  }

  function handleRestoreDismissed(matchId) {
    setDismissedMatchIds((prev) => {
      const next = prev.filter((id) => id !== matchId);
      saveDismissedMatches(next);
      return next;
    });
    appendLog({
      agent: 'Detective Matching Agent',
      step: 'Restored dismissed candidate match',
      status: 'info',
      detail: `Match ${matchId} moved back to active review.`,
    });
  }

  function handleDeskLoginSuccess(session) {
    setDeskSession(session);
    setActiveTab('desk');
    appendLog({
      agent: 'Recovery Coordinator Agent',
      step: `Campus Desk staff signed in (${session.username})`,
      status: 'info',
      detail: `Active counter: ${session.assignedDesk}.`,
    });
  }

  async function handleDeskLogout() {
    if (firebaseEnabled) await signOutDeskFirebase();
    clearDeskSession();
    setDeskSession(null);
    if (activeTab === 'desk') setActiveTab('dashboard');
    appendLog({
      agent: 'Recovery Coordinator Agent',
      step: 'Campus Desk staff signed out',
      status: 'info',
    });
  }

  async function handleVerifyPickupCode(pickupCode) {
    const functionsUrl = getFunctionsBaseUrl();
    if (firebaseEnabled && functionsUrl) {
      const idToken = await getCurrentFirebaseIdToken();
      if (idToken) {
        try {
          const resp = await fetch(`${functionsUrl}/deskHandover`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${idToken}`,
            },
            body: JSON.stringify({
              pickupCode: String(pickupCode || '').trim(),
              assignedDesk: deskSession?.assignedDesk || 'All Campus Desks',
            }),
          });
          const data = await resp.json();
          if (!resp.ok) {
            return { ok: false, error: data?.error || `Server rejected code (${resp.status})` };
          }
        } catch (err) {
          return { ok: false, error: err?.message || 'Cloud Function handover failed.' };
        }
      }
    }

    const result = completeDeskPickup(
      { pickupCode, claims, items, staffSession: deskSession },
      appendLog
    );
    if (!result.ok) return result;

    setClaims(result.claims);
    setItems(result.items);
    saveClaims(result.claims);
    saveItems(result.items);
    if (firebaseEnabled) {
      saveClaimToFirestore(result.claim).catch(() => {});
      result.items
        .filter((i) => i.id === result.claim.lostItemId || i.id === result.claim.foundItemId)
        .forEach((i) => saveItemToFirestore(i).catch(() => {}));
    }
    setNotificationAlert({
      id: `alert-collected-${Date.now()}`,
      tone: 'emerald',
      title: `Pickup Code #${result.claim.pickupCode} Verified — Claimed by Owner`,
      message: `"${result.claim.itemTitle}" was handed over at ${result.claim.verifiedAtDesk} and marked Collected.`,
    });
    return result;
  }

  function handleMarkReceivedAtDesk(itemId) {
    const res = markItemReceivedAtDesk({ itemId, items, staffSession: deskSession }, appendLog);
    if (res.ok) {
      setItems(res.items);
      saveItems(res.items);
      if (firebaseEnabled) {
        const updated = res.items.find((i) => i.id === itemId);
        if (updated) saveItemToFirestore(updated).catch(() => {});
      }
    }
  }

  function handleRevokeClaim(claimId) {
    const res = revokeDeskClaim({ claimId, claims, staffSession: deskSession }, appendLog);
    if (res.ok) {
      setClaims(res.claims);
      saveClaims(res.claims);
      if (firebaseEnabled && res.claim) {
        saveClaimToFirestore(res.claim).catch(() => {});
      }
    }
  }

  function handleResetDemo() {
    const reset = resetDemoWorkspace();
    setItems(reset.items);
    setClaims(reset.claims);
    setDismissedMatchIds(reset.dismissedMatchIds);
    setNotificationAlert(null);

    const freshLogs = [];
    const collect = (entryData) => freshLogs.unshift(createLogEntry(entryData));
    collect({
      agent: 'Vision Intake Agent',
      step: 'Demo workspace reset to 8 pre-loaded campus reports',
      status: 'info',
      detail: 'Covers student ID card, wireless earbuds, black wallet, DBMS textbook, water bottle, and laptop charger.',
    });
    runDetectiveMatchingAgent(reset.items, [], collect);
    setLogs(freshLogs);
    saveAgentLogs(freshLogs);
  }

  return {
    activeTab,
    setActiveTab,
    items,
    claims,
    logs,
    matches,
    highMatchCount,
    deskPendingCount,
    apiKey,
    deskSession,
    firebaseEnabled,
    isAnalyzingReport,
    isVerifyingClaim,
    notificationAlert,
    setNotificationAlert,
    handleSaveApiKey,
    handleReportSubmit,
    handleVerifyOwnership,
    handleDismissMatch,
    handleRestoreDismissed,
    handleDeskLoginSuccess,
    handleDeskLogout,
    handleVerifyPickupCode,
    handleMarkReceivedAtDesk,
    handleRevokeClaim,
    handleResetDemo,
  };
}
