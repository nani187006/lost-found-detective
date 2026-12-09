import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import {
  calculateLocationMatch,
  calculateMatchScore,
  isTimelineValid,
  runDetectiveMatchingAgent,
} from '../agents/detectiveMatchingAgent';
import {
  evaluateVerificationOffline,
  generateVerificationQuestions,
  runOwnershipVerifierAgent,
} from '../agents/ownershipVerifierAgent';
import {
  completeDeskPickup,
  generatePickupCode,
  markItemReceivedAtDesk,
  revokeDeskClaim,
  runRecoveryCoordinatorAgent,
} from '../agents/recoveryCoordinatorAgent';
import { analyzeItemOffline } from '../agents/visionIntakeAgent';
import { DEMO_ITEMS } from '../data/demoItems';
import { authenticateDeskStaff, clearDeskSession } from '../utils/deskAuth';
import { buildAuditCsv, buildAuditJson } from '../utils/exportAudit';
import { isFirebaseConfigured } from '../utils/firebaseClient';
import {
  callGeminiGenerateContent,
  FALLBACK_GEMINI_MODEL,
  parseGeminiJson,
  PRIMARY_GEMINI_MODEL,
  sanitizePromptField,
} from '../utils/geminiClient';
import App from '../App';

describe('Detective Matching Agent — Weighted Scoring & Timeline', () => {
  const baseLost = {
    id: 'lost-1',
    type: 'Lost',
    title: 'Apple AirPods Pro Wireless Earbuds',
    description: 'White Apple AirPods Pro wireless earbuds in charging case left in Engineering Block',
    category: 'Electronics',
    color: 'White',
    brand: 'Apple',
    location: 'Engineering Block',
    timestamp: '2026-12-08T10:00',
    keywords: ['apple', 'airpods', 'pro', 'wireless', 'earbuds', 'white', 'charging', 'case'],
  };

  const exactFound = {
    id: 'found-1',
    type: 'Found',
    title: 'Apple AirPods Pro Wireless Earbuds',
    description: 'White Apple AirPods Pro wireless earbuds in charging case found in Engineering Block',
    category: 'Electronics',
    color: 'White',
    brand: 'Apple',
    location: 'Engineering Block',
    timestamp: '2026-12-08T11:30',
    hiddenDetail: 'Blue rocket sticker on back',
    keywords: ['apple', 'airpods', 'pro', 'wireless', 'earbuds', 'white', 'charging', 'case'],
  };

  it('computes 100% match score when visual/text (45%), location (25%), timeline (15%), and category (15%) all align', () => {
    const result = calculateMatchScore(baseLost, exactFound);
    expect(result.timelineValid).toBe(true);
    expect(result.categoryMatch).toBe(true);
    expect(result.breakdown.locationScore).toBe(25);
    expect(result.breakdown.timelineScore).toBe(15);
    expect(result.breakdown.categoryScore).toBe(15);
    expect(result.breakdown.visualScore).toBe(45);
    expect(result.totalScore).toBe(100);
    expect(result.qualifiesForVerification).toBe(true);
  });

  it('enforces timeline check: Found time must be >= Lost time (awards 15 pts when valid, 0 pts when Found < Lost)', () => {
    expect(isTimelineValid('2026-12-08T10:00', '2026-12-08T12:00')).toBe(true);
    expect(isTimelineValid('2026-12-08T10:00', '2026-12-08T10:00')).toBe(true);
    expect(isTimelineValid('2026-12-08T10:00', '2026-12-08T08:00')).toBe(false);
    expect(isTimelineValid('', '2026-12-08T10:00')).toBe(false);

    const invalidTimeFound = { ...exactFound, timestamp: '2026-12-08T08:15' };
    const score = calculateMatchScore(baseLost, invalidTimeFound);
    expect(score.timelineValid).toBe(false);
    expect(score.breakdown.timelineScore).toBe(0);
    expect(score.totalScore).toBe(85);
    expect(score.qualifiesForVerification).toBe(false);
  });

  it('applies exact (25 pts), same-zone (12.5 pts), and different-zone (0 pts) location weights', () => {
    expect(calculateLocationMatch('Central Library', 'Central Library')).toBe(1.0);
    expect(calculateLocationMatch('Engineering Block', 'Computer Science Building')).toBe(0.5);
    expect(calculateLocationMatch('Central Library', 'Campus Sports Complex')).toBe(0);

    const diffZoneFound = { ...exactFound, location: 'Campus Sports Complex' };
    const score = calculateMatchScore(baseLost, diffZoneFound);
    expect(score.breakdown.locationScore).toBe(0);
  });

  it('awards 0 category points when categories do not match', () => {
    const wrongCategoryFound = { ...exactFound, category: 'Wallets & Bags' };
    const score = calculateMatchScore(baseLost, wrongCategoryFound);
    expect(score.categoryMatch).toBe(false);
    expect(score.breakdown.categoryScore).toBe(0);
  });

  it('allows ownership verification regardless of match confidence percentage when timeline is valid', () => {
    const lowSimFound = {
      id: 'found-low',
      type: 'Found',
      title: 'Red Umbrella',
      description: 'Red umbrella found at campus sports complex',
      category: 'Drinkware & Gear',
      color: 'Red',
      brand: 'Generic',
      location: 'Campus Sports Complex',
      timestamp: '2026-12-08T12:00',
    };
    const score = calculateMatchScore(baseLost, lowSimFound);
    expect(score.totalScore).toBeLessThan(70);
    expect(score.timelineValid).toBe(true);
    expect(score.qualifiesForVerification).toBe(true);
  });

  it('produces immediate >= 70% matches from pre-loaded DEMO_ITEMS with sharedTokens and dismissal support', () => {
    const matches = runDetectiveMatchingAgent(DEMO_ITEMS, []);
    const eligible = matches.filter((m) => m.totalScore >= 70);
    expect(eligible.length).toBeGreaterThanOrEqual(2);
    expect(eligible[0].totalScore).toBeGreaterThanOrEqual(80);
    expect(eligible[0].sharedTokens.length).toBeGreaterThan(0);

    const dismissedList = runDetectiveMatchingAgent(DEMO_ITEMS, [], undefined, [eligible[0].id]);
    expect(dismissedList.find((m) => m.id === eligible[0].id)?.isDismissed).toBe(true);
  });
});

describe('Ownership Verifier Agent — Questions & Answer Evaluation', () => {
  const foundItem = {
    id: 'found-id',
    type: 'Found',
    title: 'Student ID Card (Blue Campus Badge)',
    category: 'ID & Cards',
    color: 'Blue',
    brand: 'Campus University',
    location: 'Central Library',
    hiddenDetail: 'Gold star sticker on back, student ID ending in 4829',
  };

  const lostItem = {
    id: 'lost-id',
    type: 'Lost',
    title: 'University Student ID Card',
    category: 'ID & Cards',
    color: 'Blue',
    brand: 'Campus University',
    location: 'Central Library',
  };

  it('generates exactly 2 ownership verification questions without leaking the hidden detail', () => {
    const questions = generateVerificationQuestions(foundItem);
    expect(questions).toHaveLength(2);
    expect(questions[0].prompt.toLowerCase()).toContain('sticker');
    expect(questions[0].prompt).not.toContain('4829');
    expect(questions[0].prompt.toLowerCase()).not.toContain('gold star');
    expect(questions[1].prompt.toLowerCase()).toContain('brand/model');
  });

  it('approves accurate claimant answers and rejects inaccurate answers', async () => {
    const questions = generateVerificationQuestions(foundItem);

    const passing = evaluateVerificationOffline({
      foundItem,
      lostItem,
      questions,
      answers: [
        'It has a gold star sticker on the back and ends in 4829',
        'Campus University blue ID at Central Library',
      ],
    });
    expect(passing.passed).toBe(true);
    expect(passing.questionResults[0].matched).toBe(true);
    expect(passing.questionResults[1].matched).toBe(true);

    const failing = await runOwnershipVerifierAgent(
      {
        foundItem,
        lostItem,
        questions,
        answers: ['No stickers at all, ending in 9999', 'Red Honda key'],
      },
      ''
    );
    expect(failing.passed).toBe(false);
  });
});

describe('Vision Intake & Recovery Coordinator Agents', () => {
  it('extracts category, color, brand, and hiddenDetail in Smart Offline AI Fallback mode', () => {
    const parsed = analyzeItemOffline({
      title: 'Teal Hydro Flask Water Bottle',
      description: 'Found a teal Hydro Flask insulated bottle with a yellow mountain sticker near the base.',
    });
    expect(parsed.category).toBe('Drinkware & Gear');
    expect(parsed.color).toBe('Teal');
    expect(parsed.brand).toBe('Hydro Flask');
    expect(parsed.hiddenDetail.toLowerCase()).toContain('sticker');
  });

  it('generates a 6-digit pickup code and alert upon approved verification', () => {
    const code = generatePickupCode();
    expect(code).toMatch(/^\d{6}$/);

    const recovery = runRecoveryCoordinatorAgent({
      match: {
        id: 'm1',
        lostItem: { id: 'l1', title: 'Student ID Card' },
        foundItem: { id: 'f1', title: 'Student ID Card', location: 'Central Library' },
      },
      verificationResult: { passed: true },
    });

    expect(recovery).not.toBeNull();
    expect(recovery.claim.pickupCode).toMatch(/^\d{6}$/);
    expect(recovery.claim.status).toBe('Approved');
    expect(recovery.alert.title).toContain('Claim Approved');
  });
});

describe('Audit Export & Accessible Semantic UI Smoke Test', () => {
  it('formats CSV and JSON audit exports cleanly and neutralizes formula injection', () => {
    const csv = buildAuditCsv({
      logs: [
        { displayTime: '12:00:00', agent: 'Vision Intake Agent', step: 'Indexed', detail: 'OK, ready' },
        { displayTime: '12:01:00', agent: 'Vision Intake Agent', step: 'FormulaCheck', detail: '=CMD("calc")' },
      ],
      claims: [{ approvedAt: '2026-12-09T12:00:00Z', status: 'Approved', itemTitle: 'ID Card', pickupCode: '123456', pickupDesk: 'Central Library' }],
    });
    expect(csv).toContain('RecordType,Timestamp,AgentOrStatus,Summary,Details');
    expect(csv).toContain('"OK, ready"');
    expect(csv).toContain('"\'=CMD(""calc"")"');
    expect(csv).toContain('Code #123456');

    const json = JSON.parse(buildAuditJson({ logs: [], claims: [], items: DEMO_ITEMS }));
    expect(json.summary.totalItems).toBe(DEMO_ITEMS.length);
  });

  it('renders public Match Board without exposing staff-only Live Agent Activity Log', () => {
    render(<App />);
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: /main navigation/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /set gemini api key/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /campus desk login/i })).toBeInTheDocument();
    expect(screen.queryByText(/Live Agent Activity Log/i)).not.toBeInTheDocument();
    expect(screen.getByText(/Campus Hotspot Map/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/search campus items/i)).toBeInTheDocument();
  });
});

describe('Campus Desk Login, Drop-Off Check-In & Pickup Code Handover', () => {
  it('validates Campus Desk staff login credentials', () => {
    clearDeskSession();
    const bad = authenticateDeskStaff({ username: 'wrong', password: 'bad' });
    expect(bad.ok).toBe(false);

    const good = authenticateDeskStaff({
      username: 'desk@campus.edu',
      password: 'Desk@2026',
      assignedDesk: 'Central Library',
    });
    expect(good.ok).toBe(true);
    expect(good.session.assignedDesk).toBe('Central Library');
    clearDeskSession();
  });

  it('checks in Pending Drop-Off items and verifies 6-digit pickup code handover', () => {
    const sampleItems = [
      { id: 'lost-a', type: 'Lost', title: 'Student ID', status: 'Open' },
      {
        id: 'found-a',
        type: 'Found',
        title: 'Student ID',
        location: 'Central Library',
        status: 'Open',
        custodyStatus: 'Pending Drop-Off',
      },
      { id: 'found-b', type: 'Found', title: 'Other Item', location: 'Science Building', status: 'Open' },
    ];

    const checkIn = markItemReceivedAtDesk({
      itemId: 'found-a',
      items: sampleItems,
      staffSession: { username: 'desk@campus.edu', assignedDesk: 'Central Library' },
    });
    expect(checkIn.ok).toBe(true);
    expect(checkIn.items.find((i) => i.id === 'found-a')?.custodyStatus).toBe('At Desk');

    const claims = [
      {
        id: 'claim-1',
        lostItemId: 'lost-a',
        foundItemId: 'found-a',
        itemTitle: 'Student ID',
        pickupCode: '482915',
        pickupDesk: 'Central Library — Main Lobby Lost & Found Desk',
        location: 'Central Library',
        expiresAt: new Date(Date.now() + 60_000).toISOString(),
        status: 'Approved',
      },
    ];

    // Pending Drop-Off must be blocked until checked in At Desk
    const blockedBeforeCheckIn = completeDeskPickup({
      pickupCode: '482915',
      claims,
      items: sampleItems,
      staffSession: { username: 'desk@campus.edu', assignedDesk: 'Central Library' },
    });
    expect(blockedBeforeCheckIn.ok).toBe(false);
    expect(blockedBeforeCheckIn.error).toContain('Pending Drop-Off');

    // Wrong desk staff location must be rejected
    const wrongDesk = completeDeskPickup({
      pickupCode: '482915',
      claims,
      items: checkIn.items,
      staffSession: { username: 'desk@campus.edu', assignedDesk: 'Engineering Block' },
    });
    expect(wrongDesk.ok).toBe(false);
    expect(wrongDesk.error).toContain('Desk mismatch');

    // Expired code must be rejected
    const expiredCode = completeDeskPickup({
      pickupCode: '482915',
      claims,
      items: checkIn.items,
      staffSession: { username: 'desk@campus.edu', assignedDesk: 'Central Library' },
      nowMs: Date.now() + 120_000,
    });
    expect(expiredCode.ok).toBe(false);
    expect(expiredCode.error).toContain('expired');

    const wrongCode = completeDeskPickup({
      pickupCode: '999999',
      claims,
      items: checkIn.items,
      staffSession: { username: 'desk@campus.edu', assignedDesk: 'Central Library' },
    });
    expect(wrongCode.ok).toBe(false);

    const verified = completeDeskPickup({
      pickupCode: '482915',
      claims,
      items: checkIn.items,
      staffSession: { username: 'desk@campus.edu', assignedDesk: 'Central Library' },
    });
    expect(verified.ok).toBe(true);
    expect(verified.claim.status).toBe('Collected');
    expect(verified.items.find((i) => i.id === 'lost-a')?.status).toBe('Collected');
    expect(verified.items.find((i) => i.id === 'found-a')?.custodyStatus).toBe('Collected by Owner');

    // Re-using the same code must fail
    const reused = completeDeskPickup({
      pickupCode: '482915',
      claims: verified.claims,
      items: verified.items,
      staffSession: { username: 'desk@campus.edu', assignedDesk: 'Central Library' },
    });
    expect(reused.ok).toBe(false);

    // Collected lost-a must not pair with unrelated found-b anymore
    const nextMatches = runDetectiveMatchingAgent(verified.items, verified.claims);
    expect(nextMatches.some((m) => m.lostItem.id === 'lost-a' && m.foundItem.id === 'found-b')).toBe(false);
  });

  it('revokes uncollected claims and reports Firebase disabled cleanly when env vars are unset', () => {
    const claims = [{ id: 'c1', itemTitle: 'Wallet', pickupCode: '112233', status: 'Approved' }];
    const revoked = revokeDeskClaim({
      claimId: 'c1',
      claims,
      staffSession: { username: 'desk@campus.edu' },
    });
    expect(revoked.ok).toBe(true);
    expect(revoked.claim.status).toBe('Revoked');

    const redeemRevoked = completeDeskPickup({
      pickupCode: '112233',
      claims: revoked.claims,
      items: [],
      staffSession: { username: 'desk@campus.edu', assignedDesk: 'All Campus Desks' },
    });
    expect(redeemRevoked.ok).toBe(false);
    expect(isFirebaseConfigured()).toBe(false);
  });
});

describe('Gemini Client — Primary Model & HTTP 404 Fallback', () => {
  it('uses gemini-2.5-flash-lite by default and falls back to gemini-3-flash-preview on HTTP 404', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({ status: 404, ok: false, text: async () => 'Not Found' })
      .mockResolvedValueOnce({
        status: 200,
        ok: true,
        json: async () => ({ candidates: [{ content: { parts: [{ text: 'OK' }] } }] }),
      });

    const onFallback = vi.fn();
    const res = await callGeminiGenerateContent({
      apiKey: 'test-key',
      body: { contents: [{ parts: [{ text: 'Reply with OK' }] }] },
      onFallback,
    });

    expect(fetchSpy).toHaveBeenCalledTimes(2);
    expect(fetchSpy.mock.calls[0][0]).toContain(`models/${PRIMARY_GEMINI_MODEL}:generateContent`);
    expect(fetchSpy.mock.calls[1][0]).toContain(`models/${FALLBACK_GEMINI_MODEL}:generateContent`);
    expect(onFallback).toHaveBeenCalledWith('gemini-2.5-flash-lite', 'gemini-3-flash-preview');
    expect(res.modelUsed).toBe('gemini-3-flash-preview');

    fetchSpy.mockRestore();
  });

  it('strips markdown fences via parseGeminiJson and bounds text via sanitizePromptField', () => {
    const parsed = parseGeminiJson('```json\n{"category":"Electronics","color":"Black"}\n```');
    expect(parsed.category).toBe('Electronics');
    expect(parsed.color).toBe('Black');

    const sanitized = sanitizePromptField('Line 1\nLine 2\tTest', 10);
    expect(sanitized).toBe('Line 1 Lin');
  });
});
