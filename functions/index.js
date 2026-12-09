const crypto = require('node:crypto');
const admin = require('firebase-admin');
const { onRequest } = require('firebase-functions/v2/https');
const { defineSecret } = require('firebase-functions/params');

admin.initializeApp();
const db = admin.firestore();
const GEMINI_API_KEY = defineSecret('GEMINI_API_KEY');

const PRIMARY_MODEL = 'gemini-2.5-flash-lite';
const FALLBACK_MODEL = 'gemini-3-flash-preview';
const PICKUP_TTL_MS = 48 * 60 * 60 * 1000;

async function callGeminiServer({ apiKey, body }) {
  const models = [PRIMARY_MODEL, FALLBACK_MODEL];
  for (let i = 0; i < models.length; i += 1) {
    const model = models[i];
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }
    );
    if (response.status === 404 && i === 0) continue;
    if (!response.ok) {
      throw new Error(`Gemini HTTP ${response.status} (${model})`);
    }
    const data = await response.json();
    return { data, modelUsed: model };
  }
  throw new Error('All configured Gemini models returned HTTP 404.');
}

function generateSecurePickupCode() {
  return String(crypto.randomInt(100000, 1000000));
}

/**
 * Server-side Vision Intake proxy so GEMINI_API_KEY stays secret
 * and hiddenDetail is saved privately in itemSecrets/{itemId}.
 */
exports.visionIntake = onRequest({ cors: true, secrets: [GEMINI_API_KEY] }, async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  try {
    const { itemId, type, title, description, userHiddenDetail, inlineImage } = req.body || {};
    const apiKey = GEMINI_API_KEY.value();
    const parts = [
      {
        text: `Extract JSON {category, color, brand, hiddenDetail, keywords} for this ${type} campus item.\nTitle: ${title}\nDescription: ${description}\nUser Hidden Detail: ${userHiddenDetail || ''}`,
      },
    ];
    if (inlineImage?.mimeType && inlineImage?.data) {
      parts.push({ inlineData: inlineImage });
    }

    const { data, modelUsed } = await callGeminiServer({
      apiKey,
      body: {
        contents: [{ parts }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.2 },
      },
    });

    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const parsed = JSON.parse(rawText.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim());

    if (itemId && parsed.hiddenDetail) {
      await db.collection('itemSecrets').doc(itemId).set(
        {
          hiddenDetail: userHiddenDetail || parsed.hiddenDetail,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
    }

    res.json({ ...parsed, mode: modelUsed });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Vision intake failed' });
  }
});

/**
 * Server-side Ownership Verification & cryptographic 6-digit Pickup Code issuance.
 */
exports.verifyOwnership = onRequest({ cors: true, secrets: [GEMINI_API_KEY] }, async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  try {
    const { foundItem, lostItem, questions, answers } = req.body || {};
    const secretSnap = await db.collection('itemSecrets').doc(foundItem.id).get();
    const hiddenDetail = secretSnap.exists ? secretSnap.data().hiddenDetail : foundItem.hiddenDetail || '';

    const apiKey = GEMINI_API_KEY.value();
    const { data, modelUsed } = await callGeminiServer({
      apiKey,
      body: {
        contents: [
          {
            parts: [
              {
                text: `Verify campus item ownership. Return strict JSON {passed, confidence, feedback, q1Matched, q2Matched}.\nTruth: ${foundItem.title}, ${foundItem.brand}, ${foundItem.color}, ${foundItem.location}, Hidden: ${hiddenDetail}\nQ1: ${questions?.[0]?.prompt} -> "${answers?.[0] || ''}"\nQ2: ${questions?.[1]?.prompt} -> "${answers?.[1] || ''}"`,
              },
            ],
          },
        ],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.1 },
      },
    });

    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const parsed = JSON.parse(rawText.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim());

    if (!parsed.passed) {
      res.json({ verification: { ...parsed, mode: modelUsed }, recovery: null });
      return;
    }

    const pickupCode = generateSecurePickupCode();
    const nowMs = Date.now();
    const claim = {
      id: `claim-${nowMs}`,
      matchId: `${lostItem.id}__${foundItem.id}`,
      lostItemId: lostItem.id,
      foundItemId: foundItem.id,
      itemTitle: foundItem.title,
      pickupCode,
      location: foundItem.location,
      approvedAt: new Date(nowMs).toISOString(),
      expiresAt: new Date(nowMs + PICKUP_TTL_MS).toISOString(),
      status: 'Approved',
    };

    await db.collection('claims').doc(claim.id).set(claim);
    res.json({ verification: { ...parsed, mode: modelUsed }, recovery: { claim } });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Ownership verification failed' });
  }
});

/**
 * Authenticated Desk Staff handover verification endpoint.
 */
exports.deskHandover = onRequest({ cors: true }, async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
    if (!token) {
      res.status(401).json({ error: 'Missing Firebase Desk Staff ID token.' });
      return;
    }

    const decoded = await admin.auth().verifyIdToken(token);
    const staffDesk = decoded.assignedDesk || req.body?.assignedDesk || 'All Campus Desks';
    const pickupCode = String(req.body?.pickupCode || '').trim();

    const snap = await db.collection('claims').where('pickupCode', '==', pickupCode).limit(1).get();
    if (snap.empty) {
      res.status(404).json({ error: `No claim found for Pickup Code #${pickupCode}.` });
      return;
    }

    const claimDoc = snap.docs[0];
    const claim = claimDoc.data();
    if (claim.status !== 'Approved') {
      res.status(400).json({ error: `Claim status is already ${claim.status}.` });
      return;
    }
    if (claim.expiresAt && Date.now() > new Date(claim.expiresAt).getTime()) {
      res.status(400).json({ error: `Pickup Code #${pickupCode} has expired.` });
      return;
    }

    const foundDoc = await db.collection('items').doc(claim.foundItemId).get();
    const foundItem = foundDoc.data();
    if (staffDesk !== 'All Campus Desks' && foundItem?.location !== staffDesk) {
      res.status(403).json({ error: `Desk mismatch: item belongs to ${foundItem?.location}.` });
      return;
    }
    if (foundItem?.custodyStatus === 'Pending Drop-Off') {
      res.status(400).json({ error: 'Item must be marked Received at Desk before handover.' });
      return;
    }

    const collectedAt = new Date().toISOString();
    await claimDoc.ref.update({
      status: 'Collected',
      collectedAt,
      verifiedBy: decoded.email || decoded.uid,
    });
    await db.collection('items').doc(claim.foundItemId).update({
      status: 'Collected',
      custodyStatus: 'Collected by Owner',
      collectedAt,
    });
    await db.collection('items').doc(claim.lostItemId).update({
      status: 'Collected',
      collectedAt,
    });

    res.json({ ok: true, pickupCode, collectedAt });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Desk handover failed' });
  }
});
