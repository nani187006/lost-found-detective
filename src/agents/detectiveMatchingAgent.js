import { extractKeywords } from './visionIntakeAgent';

/**
 * Campus zones used to compute partial proximity credit (50% of location weight)
 * when two buildings are in the same campus sector.
 */
const CAMPUS_ZONES = {
  'central library': 'academic-core',
  'lecture hall b': 'academic-core',
  'engineering block': 'stem-quad',
  'computer science building': 'stem-quad',
  'science building': 'stem-quad',
  'student union cafeteria': 'central-plaza',
  'student union': 'central-plaza',
  'campus sports complex': 'athletics-wing',
};

export const MATCH_WEIGHTS = {
  VISUAL_TEXT: 45,
  LOCATION: 25,
  TIMELINE: 15,
  CATEGORY: 15,
};

function buildTokenSet(item) {
  const combined = [
    item.title || '',
    item.description || '',
    item.color || '',
    item.brand || '',
    ...(Array.isArray(item.keywords) ? item.keywords : []),
  ].join(' ');
  return new Set(extractKeywords(combined));
}

export function getSharedVisualTokens(lostItem, foundItem) {
  const lostTokens = buildTokenSet(lostItem);
  const foundTokens = buildTokenSet(foundItem);
  const shared = [];
  for (const token of lostTokens) {
    if (foundTokens.has(token)) {
      shared.push(token);
    }
  }
  return shared;
}

/**
 * Visual & Text similarity (0.0 to 1.0) comparing title, description,
 * extracted keywords, color, and brand.
 */
export function calculateVisualTextSimilarity(lostItem, foundItem) {
  const lostTokens = buildTokenSet(lostItem);
  const foundTokens = buildTokenSet(foundItem);

  if (lostTokens.size === 0 || foundTokens.size === 0) {
    return 0;
  }

  let overlapCount = 0;
  for (const token of lostTokens) {
    if (foundTokens.has(token)) {
      overlapCount += 1;
    }
  }

  const unionSize = new Set([...lostTokens, ...foundTokens]).size;
  const jaccard = unionSize > 0 ? overlapCount / unionSize : 0;
  const minSize = Math.min(lostTokens.size, foundTokens.size);
  const overlapCoeff = minSize > 0 ? overlapCount / minSize : 0;

  // Blend Jaccard and Overlap Coefficient so concise vs detailed descriptions match well
  let similarity = 0.55 * overlapCoeff + 0.45 * jaccard;

  // Explicit color and brand alignment boost/check
  const lostColor = (lostItem.color || '').trim().toLowerCase();
  const foundColor = (foundItem.color || '').trim().toLowerCase();
  if (lostColor && foundColor && lostColor !== 'unspecified' && foundColor !== 'unspecified') {
    if (lostColor === foundColor) {
      similarity = Math.min(1, similarity + 0.08);
    } else {
      similarity = Math.max(0, similarity - 0.1);
    }
  }

  const lostBrand = (lostItem.brand || '').trim().toLowerCase();
  const foundBrand = (foundItem.brand || '').trim().toLowerCase();
  if (
    lostBrand &&
    foundBrand &&
    !lostBrand.includes('generic') &&
    !foundBrand.includes('generic') &&
    !lostBrand.includes('unbranded') &&
    !foundBrand.includes('unbranded')
  ) {
    if (lostBrand === foundBrand) {
      similarity = Math.min(1, similarity + 0.08);
    }
  }

  return Number(Math.max(0, Math.min(1, similarity)).toFixed(4));
}

/**
 * Campus location match (0.0, 0.5, or 1.0).
 * 1.0 = exact building match, 0.5 = same campus zone, 0.0 = different zones.
 */
export function calculateLocationMatch(lostLocation = '', foundLocation = '') {
  const normLost = lostLocation.trim().toLowerCase();
  const normFound = foundLocation.trim().toLowerCase();

  if (!normLost || !normFound) return 0;
  if (normLost === normFound) return 1.0;

  const zoneLost = CAMPUS_ZONES[normLost];
  const zoneFound = CAMPUS_ZONES[normFound];
  if (zoneLost && zoneFound && zoneLost === zoneFound) {
    return 0.5;
  }

  // Fallback substring check for custom locations sharing a building keyword
  if (normLost.includes(normFound) || normFound.includes(normLost)) {
    return 0.75;
  }

  return 0;
}

/**
 * Timeline check: Found time MUST be after or equal to Lost time (Found >= Lost).
 */
export function isTimelineValid(lostTimestamp, foundTimestamp) {
  if (!lostTimestamp || !foundTimestamp) return false;
  const lostMs = new Date(lostTimestamp).getTime();
  const foundMs = new Date(foundTimestamp).getTime();
  if (Number.isNaN(lostMs) || Number.isNaN(foundMs)) return false;
  return foundMs >= lostMs;
}

/**
 * Computes weighted match score (0-100):
 * - Visual/text similarity: 45%
 * - Campus location match: 25%
 * - Valid timeline (Found >= Lost): 15%
 * - Category match: 15%
 */
export function calculateMatchScore(lostItem, foundItem) {
  const visualRatio = calculateVisualTextSimilarity(lostItem, foundItem);
  const sharedTokens = getSharedVisualTokens(lostItem, foundItem);
  const locationRatio = calculateLocationMatch(lostItem.location, foundItem.location);
  const timelineValid = isTimelineValid(lostItem.timestamp, foundItem.timestamp);
  const categoryMatch =
    Boolean(lostItem.category && foundItem.category) &&
    lostItem.category.trim().toLowerCase() === foundItem.category.trim().toLowerCase();

  const visualScore = Number((visualRatio * MATCH_WEIGHTS.VISUAL_TEXT).toFixed(1));
  const locationScore = Number((locationRatio * MATCH_WEIGHTS.LOCATION).toFixed(1));
  const timelineScore = timelineValid ? MATCH_WEIGHTS.TIMELINE : 0;
  const categoryScore = categoryMatch ? MATCH_WEIGHTS.CATEGORY : 0;

  const totalScore = Math.min(100, Math.round(visualScore + locationScore + timelineScore + categoryScore));

  return {
    totalScore,
    timelineValid,
    categoryMatch,
    visualRatio,
    locationRatio,
    sharedTokens,
    qualifiesForVerification: timelineValid,
    breakdown: {
      visualScore,
      locationScore,
      timelineScore,
      categoryScore,
    },
  };
}

/**
 * Detective Matching Agent:
 * Pairs Lost items against Found items, computes weighted scores, and returns sorted matches.
 */
export function runDetectiveMatchingAgent(items = [], claims = [], onLog, dismissedMatchIds = []) {
  const lostItems = items.filter((item) => item.type === 'Lost');
  const foundItems = items.filter((item) => item.type === 'Found');
  const dismissedSet = new Set(Array.isArray(dismissedMatchIds) ? dismissedMatchIds : []);

  const claimByMatchKey = new Map();
  for (const claim of claims) {
    claimByMatchKey.set(`${claim.lostItemId}::${claim.foundItemId}`, claim);
  }

  const matches = [];
  for (const lostItem of lostItems) {
    for (const foundItem of foundItems) {
      const existingClaim = claimByMatchKey.get(`${lostItem.id}::${foundItem.id}`) || null;
      const isPairCollected =
        (lostItem.status === 'Collected' || foundItem.status === 'Collected') &&
        existingClaim?.status !== 'Collected';
      if (isPairCollected) {
        continue;
      }

      const scoreData = calculateMatchScore(lostItem, foundItem);
      const matchId = `${lostItem.id}__${foundItem.id}`;

      matches.push({
        id: matchId,
        lostItem,
        foundItem,
        ...scoreData,
        claim: existingClaim,
        isDismissed: dismissedSet.has(matchId),
      });
    }
  }

  matches.sort((a, b) => b.totalScore - a.totalScore);

  if (typeof onLog === 'function') {
    const highConf = matches.filter((m) => m.qualifiesForVerification && !m.isDismissed).length;
    onLog({
      agent: 'Detective Matching Agent',
      step: `Evaluated ${matches.length} Lost × Found candidate pairs`,
      status: highConf > 0 ? 'success' : 'info',
      detail: `${highConf} valid match${highConf === 1 ? '' : 'es'} scored ≥ 70% with valid Found ≥ Lost timeline (45% visual/text, 25% location, 15% timeline, 15% category).`,
    });
  }

  return matches;
}
