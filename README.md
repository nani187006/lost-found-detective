# The Lost & Found Detective

An AI-powered multi-agent campus Lost & Found web application built with **React**, **Vite**, and **Tailwind CSS**, configured for static deployment on **Firebase Hosting** with optional full-stack Firebase live sync.

---

## Chosen Vertical

**Campus Life & Student Services — "The Lost & Found Detective"**

Students frequently lose essential items across large campuses (ID cards, electronics, keys, wallets, textbooks, water bottles). Traditional noticeboards and ad-hoc chat groups lack structured matching, expose sensitive item details to false claimants, and create friction for finders who just want to drop an item off safely. This vertical solves both sides of campus recovery with zero student-login friction and a dedicated Campus Desk handover workflow.

---

## Approach & Decision Logic

Instead of a passive listing board, the application orchestrates **4 specialized AI agents** with deterministic safeguards and a dual-mode AI engine (**Gemini `gemini-2.5-flash-lite`** with automatic HTTP 404 fallback to **`gemini-3-flash-preview`**, plus a built-in **Smart Offline AI Fallback**):

```mermaid
flowchart LR
  A["1. Vision Intake Agent\nExtracts category, color,\nbrand & hidden detail"] --> B["2. Detective Matching Agent\n45% Visual/Text + 25% Location\n+ 15% Timeline + 15% Category"]
  B --> C["3. Ownership Verifier Agent\n2 hidden-detail questions\non any valid Found item"]
  C --> D["4. Recovery Coordinator Agent\nIssues 6-digit Pickup Code\n& assigns Campus Desk"]
  D --> E["Campus Desk Staff Portal\nChecks in drop-off & verifies\ncode to mark Claimed"]
```

1. **Vision Intake Agent** (`src/agents/visionIntakeAgent.js`)
   - Compresses and analyzes uploaded item photos + descriptions to extract `category`, `color`, `brand`, `keywords`, and a `hiddenDetail` used later for ownership verification.
2. **Detective Matching Agent** (`src/agents/detectiveMatchingAgent.js`)
   - Scores Lost vs. Found pairs using weighted logic:
     - **45%** Visual & text similarity (shared keywords, title, description, color, brand)
     - **25%** Campus location match (exact building = `25` pts, same campus zone = `12.5` pts)
     - **15%** Valid timeline check (**Found time ≥ Lost time**)
     - **15%** Category match
   - Excludes already `Collected` items from generating stale candidate pairs.
3. **Ownership Verifier Agent** (`src/agents/ownershipVerifierAgent.js`)
   - Available on **every open Found item** (via the Match Board verification thread, Campus Item Registry, or AI Matches modal—no rigid confidence cutoff blocking legitimate owners).
   - Generates **2 targeted challenge questions** grounded in the Found item's hidden intake details and validates answers via Gemini or the Smart Offline Semantic Verifier.
4. **Recovery Coordinator Agent** (`src/agents/recoveryCoordinatorAgent.js`)
   - Issues a **6-digit Pickup Code** (with 48-hour expiry), assigns the campus pickup desk, updates claim status, and surfaces an accessible notification alert.

---

## How the Solution Works

- **No Login Required for Students:**
  - **Match Board** (`src/components/DashboardTab.jsx`): Displays campus KPIs, a 5-column recovery **Kanban Board** (`Reported`, `Matching`, `Verifying`, `Notified`, `Recovered`), an interactive **Verification Thread & Case Summary** split, a searchable **Campus Item Registry**, and a clickable **Campus Hotspot Map** across 7 campus buildings.
  - **Report Lost / Found** (`src/components/ReportTab.jsx`): Accessible form with photo upload preview and instant AI pipeline execution. Finders receive clear **Representative Desk drop-off instructions** immediately after reporting.
  - **AI Matches & Direct Claims** (`src/components/MatchesTab.jsx`): Displays side-by-side comparisons, weighted score breakdowns, clickable photo lightbox previews, false-positive dismissal/restore, and an **All Found Items** view for direct claims.
- **Staff-Only Campus Desk Portal** (`src/components/CampusDeskTab.jsx`):
  - Representative desk staff sign in via **Campus Desk Login** (`desk@campus.edu` / `Desk@2026` in demo mode, or custom `VITE_DESK_USERNAME` / `VITE_DESK_PASSWORD` env vars, or Firebase Auth).
  - Staff check in finder drop-offs (`Pending Drop-Off` → `At Desk`), verify a student's **6-digit Pickup Code** to mark the item **Claimed by Owner**, or revoke expired/invalid claims.
  - **Staff-Only Live Agent Activity Log** (`src/components/AgentActivityLog.jsx`): Restricted strictly to authenticated Campus Desk staff, with one-click **CSV** and **JSON** audit exports.
- **Light & Dark Editorial UI**: Clean warm Light Mode and sleek Dark Mode toggle in the top navigation bar, automatically responsive across mobile, tablet, and desktop viewports.

---

## Assumptions Made

- **Single-Campus Representative Desk Custody:** Found items are dropped off at the nearest campus building desk (`Central Library`, `Engineering Block`, `Student Union Cafeteria`, etc.), and physical handover only completes after staff verify both physical custody (`At Desk`) and the claimant's 6-digit Pickup Code.
- **Zero-Backend Demo Resilience:** When Firebase env vars or a Gemini API key are not supplied, the app persists state in `localStorage` with 6 realistic pre-loaded campus demo items and runs the deterministic Smart Offline AI Fallback so every workflow remains testable offline.
- **Demo Staff Credentials:** Default Campus Desk credentials (`desk@campus.edu` / `Desk@2026`) are provided solely for demo evaluation and can be overridden via `VITE_DESK_USERNAME` and `VITE_DESK_PASSWORD` or Firebase Authentication.

---

## Security, Efficiency & Accessibility

- **Security:**
  - **Zero hardcoded API keys:** Reads optional `VITE_GEMINI_API_KEY` from `import.meta.env` or user input in the navbar modal (`.env` is gitignored).
  - **Staff-only audit log gating:** Internal AI decision traces (`Live Agent Activity Log`) are hidden from public/student views and rendered only inside the authenticated Campus Desk Staff Portal.
  - **CSV formula-injection neutralization (`CWE-1236`):** `src/utils/exportAudit.js` neutralizes leading `=`, `+`, `-`, `@`, `\t`, `\r` characters before RFC 4180 quoting.
  - **Prompt sanitization:** `sanitizePromptField` in `src/utils/geminiClient.js` strips control characters and normalizes length before constructing Gemini prompts.
- **Efficiency:**
  - Lazy-loaded Firebase SDK modules (`src/utils/firebaseClient.js`), split vendor chunks, memoized dashboard selectors, client-side image resizing, and a compact repository footprint (`< 1 MB` excluding `node_modules` and `dist`).
- **Accessibility:**
  - Semantic HTML landmarks (`<header>`, `<main>`, `<nav>`), `#main-content` skip link, `<label htmlFor>` on all inputs, `alt` text on all images, `role="dialog"` + `aria-modal="true"` + `Escape`-key handling on modals, and WCAG-conscious Light/Dark contrast.

---

## Local Setup

### Prerequisites
- Node.js 18+ and npm 9+

### Install & Run
```bash
npm install
npm run dev
```

### Optional Gemini API Configuration
Copy `.env.example` to `.env` if you want to provide a build-time key:
```bash
cp .env.example .env
```
Set `VITE_GEMINI_API_KEY` inside `.env` (never commit `.env`), or enter a key directly in the browser via the **"Set Gemini API Key"** button in the navbar.

---

## Running Automated Tests (Vitest)

```bash
npm test
```

The Vitest suite covers **22 tests** across two test files:
- `src/test/agents.test.jsx` (`17` tests): Weighted matching score calculation (`45/25/15/15`), timeline validation (`Found >= Lost`), ownership verification questions & grading, Smart Offline vision extraction, 6-digit Pickup Code generation, CSV formula-injection neutralization (`CWE-1236`), staff-only Activity Log visibility, and Campus Desk check-in/handover.
- `src/test/ui.integration.test.jsx` (`5` tests): Accessible landmarks/labels/alt text, Found report drop-off instructions, full end-to-end `Verify Ownership -> 6-Digit Code -> Campus Desk Login -> Handover` flow, direct Found item claim flow, and Light/Dark theme toggling.

---

## Production Build & Firebase Deployment

The app works **100% statically** out of the box (`localStorage` mode) and upgrades automatically to **Firebase Live Sync** when Firebase environment variables are set in `.env`:

1. **Static Hosting Only (`localStorage` Demo Mode)**
   ```bash
   npm run build
   npm install -g firebase-tools
   firebase login
   firebase use --add
   firebase deploy --only hosting
   ```
2. **Full Multi-Device Campus Mode (Firebase Auth + Firestore + Storage + Cloud Functions)**
   - Populate `VITE_FIREBASE_*` and `VITE_FIREBASE_FUNCTIONS_URL` in `.env` (see [.env.example](.env.example)).
   - Set your server-side Gemini secret and install function dependencies:
     ```bash
     cd functions && npm install && cd ..
     firebase functions:secrets:set GEMINI_API_KEY
     ```
   - Create Campus Desk staff accounts in **Firebase Authentication** (Email/Password) and deploy:
     ```bash
     npm run build
     firebase deploy
     ```
