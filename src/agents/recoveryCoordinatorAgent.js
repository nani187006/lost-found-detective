const PICKUP_CODE_TTL_MS = 48 * 60 * 60 * 1000; // 48 hours

const PICKUP_DESKS = {
  'Central Library': 'Central Library — Main Lobby Lost & Found Desk',
  'Engineering Block': 'Engineering Block — Room 102 Security Counter',
  'Computer Science Building': 'Computer Science Building — Dept. Front Office',
  'Student Union Cafeteria': 'Student Union — Information & Safety Helpdesk',
  'Campus Sports Complex': 'Sports Complex — Athletics Reception Desk',
  'Lecture Hall B': 'Academic Core — Hall B Attendant Booth',
  'Science Building': 'Science Building — Ground Floor Security Desk',
};

/**
 * Generates a 6-digit numeric pickup code (100000 - 999999).
 */
export function generatePickupCode() {
  const num = Math.floor(100000 + Math.random() * 900000);
  return String(num);
}

export function getPickupDesk(location = '') {
  return PICKUP_DESKS[location] || 'Campus Central Safety & Lost Property Office';
}

/**
 * Recovery Coordinator Agent:
 * Approves verified claims, generates a 6-digit Pickup Code, assigns the campus
 * pickup desk, and emits an alert notification payload.
 */
export function runRecoveryCoordinatorAgent({ match, verificationResult }, onLog) {
  if (!verificationResult?.passed) {
    if (typeof onLog === 'function') {
      onLog({
        agent: 'Recovery Coordinator Agent',
        step: `Claim held for "${match.foundItem.title}"`,
        status: 'warning',
        detail: 'Cannot issue Pickup Code until ownership verification passes.',
      });
    }
    return null;
  }

  const pickupCode = generatePickupCode();
  const pickupDesk = getPickupDesk(match.foundItem.location);
  const nowMs = Date.now();
  const approvedAt = new Date(nowMs).toISOString();
  const expiresAt = new Date(nowMs + PICKUP_CODE_TTL_MS).toISOString();

  const claim = {
    id: `claim-${nowMs}`,
    matchId: match.id,
    lostItemId: match.lostItem?.id || null,
    foundItemId: match.foundItem.id,
    itemTitle: match.foundItem.title,
    pickupCode,
    pickupDesk,
    location: match.foundItem.location,
    approvedAt,
    expiresAt,
    status: 'Approved',
  };

  if (typeof onLog === 'function') {
    onLog({
      agent: 'Recovery Coordinator Agent',
      step: `Approved claim & issued Pickup Code #${pickupCode}`,
      status: 'success',
      detail: `Valid for 48h. Ready for collection at ${pickupDesk}.`,
    });
  }

  return {
    claim,
    alert: {
      id: `alert-${nowMs}`,
      title: 'Claim Approved — Pickup Code Ready!',
      message: `Your claim for "${match.foundItem.title}" is approved. Go to ${pickupDesk} and tell the staff Pickup Code ${pickupCode} (valid 48h).`,
      pickupCode,
      pickupDesk,
    },
  };
}

/**
 * Verifies an owner's 6-digit Pickup Code at the Campus Desk and marks
 * the claim and matched items as Collected by Owner.
 * Enforces: valid 6-digit code, not collected/revoked, not expired,
 * assigned desk authorization, and physical "At Desk" custody check-in.
 */
export function completeDeskPickup({ pickupCode, claims = [], items = [], staffSession, nowMs = Date.now() }, onLog) {
  const normalizedCode = String(pickupCode || '').trim();
  if (!/^\d{6}$/.test(normalizedCode)) {
    return { ok: false, error: 'Enter a valid 6-digit numeric Pickup Code.' };
  }

  const targetClaim = claims.find((c) => c.pickupCode === normalizedCode);
  if (!targetClaim) {
    return {
      ok: false,
      error: `No claim found matching Pickup Code #${normalizedCode}.`,
    };
  }

  if (targetClaim.status === 'Collected') {
    return {
      ok: false,
      error: `Pickup Code #${normalizedCode} was already verified and collected on ${new Date(
        targetClaim.collectedAt
      ).toLocaleString()}.`,
    };
  }

  if (targetClaim.status === 'Revoked') {
    return {
      ok: false,
      error: `Pickup Code #${normalizedCode} was revoked/cancelled and can no longer be redeemed.`,
    };
  }

  if (targetClaim.expiresAt && nowMs > new Date(targetClaim.expiresAt).getTime()) {
    return {
      ok: false,
      error: `Pickup Code #${normalizedCode} expired on ${new Date(
        targetClaim.expiresAt
      ).toLocaleString()}. Please ask the owner to re-verify ownership.`,
    };
  }

  const foundItem = items.find((i) => i.id === targetClaim.foundItemId);
  const itemLocation = foundItem?.location || targetClaim.location || '';
  const staffDesk = staffSession?.assignedDesk || 'All Campus Desks';

  if (staffDesk !== 'All Campus Desks' && itemLocation && itemLocation !== staffDesk) {
    return {
      ok: false,
      error: `Desk mismatch: this item is held at ${targetClaim.pickupDesk} (you are signed in for ${staffDesk}).`,
    };
  }

  if (foundItem && foundItem.custodyStatus === 'Pending Drop-Off') {
    return {
      ok: false,
      error: `Item "${foundItem.title}" is still marked Pending Drop-Off. Please check it in ("Mark Received at Desk") before confirming pickup.`,
    };
  }

  const collectedAt = new Date(nowMs).toISOString();
  const verifiedDesk = staffDesk !== 'All Campus Desks' ? getPickupDesk(staffDesk) : targetClaim.pickupDesk;

  const updatedClaims = claims.map((c) =>
    c.id === targetClaim.id
      ? {
          ...c,
          status: 'Collected',
          collectedAt,
          verifiedBy: staffSession?.username || 'Campus Desk Staff',
          verifiedAtDesk: verifiedDesk,
        }
      : c
  );

  const updatedItems = items.map((item) => {
    if (
      (targetClaim.lostItemId && item.id === targetClaim.lostItemId) ||
      item.id === targetClaim.foundItemId
    ) {
      return {
        ...item,
        status: 'Collected',
        custodyStatus: item.type === 'Found' ? 'Collected by Owner' : item.custodyStatus,
        collectedAt,
      };
    }
    return item;
  });

  if (typeof onLog === 'function') {
    onLog({
      agent: 'Recovery Coordinator Agent',
      step: `Desk verified Pickup Code #${normalizedCode} — Claimed by Owner`,
      status: 'success',
      detail: `"${targetClaim.itemTitle}" handed over at ${verifiedDesk} (${staffSession?.username || 'Desk Staff'}).`,
    });
  }

  return {
    ok: true,
    claim: updatedClaims.find((c) => c.id === targetClaim.id),
    claims: updatedClaims,
    items: updatedItems,
  };
}

/**
 * Allows Campus Desk Staff to revoke an uncollected/expired claim
 * so the item becomes available for re-matching.
 */
export function revokeDeskClaim({ claimId, claims = [], staffSession }, onLog) {
  const target = claims.find((c) => c.id === claimId);
  if (!target || target.status === 'Collected' || target.status === 'Revoked') {
    return { ok: false, claims };
  }

  const updatedClaims = claims.map((c) =>
    c.id === claimId
      ? {
          ...c,
          status: 'Revoked',
          revokedAt: new Date().toISOString(),
          revokedBy: staffSession?.username || 'Campus Desk Staff',
        }
      : c
  );

  if (typeof onLog === 'function') {
    onLog({
      agent: 'Recovery Coordinator Agent',
      step: `Revoked uncollected Pickup Code #${target.pickupCode}`,
      status: 'warning',
      detail: `"${target.itemTitle}" released back to active matching.`,
    });
  }

  return { ok: true, claims: updatedClaims, claim: updatedClaims.find((c) => c.id === claimId) };
}

/**
 * Marks a Found item as physically received at the assigned Campus Desk.
 */
export function markItemReceivedAtDesk({ itemId, items = [], staffSession }, onLog) {
  const target = items.find((i) => i.id === itemId && i.type === 'Found');
  if (!target) {
    return { ok: false, items };
  }

  const desk = getPickupDesk(target.location);
  const updatedItems = items.map((item) =>
    item.id === itemId
      ? {
          ...item,
          custodyStatus: 'At Desk',
          receivedAtDeskAt: new Date().toISOString(),
          receivedBy: staffSession?.username || 'Campus Desk Staff',
        }
      : item
  );

  if (typeof onLog === 'function') {
    onLog({
      agent: 'Recovery Coordinator Agent',
      step: `Found item received at Campus Desk: "${target.title}"`,
      status: 'success',
      detail: `Checked in at ${desk}. Ready for owner verification & pickup.`,
    });
  }

  return { ok: true, items: updatedItems, desk };
}
