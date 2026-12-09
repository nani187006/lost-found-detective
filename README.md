# The Lost & Found Detective

An AI-powered multi-agent campus Lost & Found web application built with **React**, **Vite**, and **Tailwind CSS**, configured for static deployment on **Firebase Hosting**.

---

## Multi-Agent Architecture

1. **Vision Intake Agent** (`src/agents/visionIntakeAgent.js`)
   - Analyzes uploaded item photos (with client-side compression & live preview) and item descriptions using **Gemini (`gemini-2.5-flash-lite`)** (with automatic HTTP 404 fallback to `gemini-3-flash-preview`) when an API key is configured, or automatically falls back to the built-in **Smart Offline AI Fallback** engine.
   - Extracts `category`, `color`, `brand`, `keywords`, and a `hiddenDetail` used for downstream ownership verification.
2. **Detective Matching Agent** (`src/agents/detectiveMatchingAgent.js`)
   - Evaluates Lost vs. Found item pairs using deterministic weighted scoring:
     - **45%** Visual & text similarity (keywords, title, description, color, brand)
     - **25%** Campus location match (exact building = 25 pts, same campus zone = 12.5 pts)
     - **15%** Valid timeline check (**Found time ≥ Lost time**)
     - **15%** Category match
3. **Ownership Verifier Agent** (`src/agents/ownershipVerifierAgent.js`)
   - Activated for candidate matches scoring **≥ 70%**.
   - Challenges the claimant with **2 targeted verification questions** grounded in the Found item's hidden intake details and verifies answers via Gemini `gemini-2.5-flash-lite` (with automatic HTTP 404 fallback to `gemini-3-flash-preview`) or the Smart Offline Semantic Verifier.
4. **Recovery Coordinator Agent** (`src/agents/recoveryCoordinatorAgent.js`)
   - Approves verified claims, generates a **6-digit Pickup Code**, assigns the campus pickup desk, updates claim status, and surfaces an accessible notification alert.

---

## Key Features

- **Live Agent Activity Log & Audit Export**: Real-time step-by-step feed across all 4 agents visible on the Dashboard, with one-click **CSV** and **JSON** export (`src/utils/exportAudit.js`) for campus security records.
- **Interactive Campus Hotspot Map & Searchable Registry**: Responsive SVG campus map (`src/components/CampusHotspotMap.jsx`) showing Lost/Found counts and match hotspots across 7 campus buildings, paired with keyword search, Lost/Found, category, and location filters.
- **Pre-loaded Campus Demo Data**: Starts with realistic campus Lost & Found items (student ID card, wireless earbuds, black wallet, DBMS textbook, water bottle, laptop charger) persisted in `localStorage` so Dashboard metrics and AI Matches work immediately.
- **3 Clean, Responsive Tabs**:
  - **Dashboard**: Campus stats, 4-agent pipeline overview, Campus Hotspot Map, searchable item registry, and Live Agent Activity Log.
  - **Report Lost/Found**: Accessible form with image upload preview, AI auto-categorization, and instant match scanning.
  - **AI Matches**: Confidence progress bars, 4-factor score breakdowns, shared matched clue tags, clickable photo lightbox modal, false-positive **Not My Item** dismissal/restore, and the **Verify Ownership** modal for matches ≥ 70%.
  - **Campus Desk Portal** *(Staff Login in same portal)*: Representative desk staff sign in via **Campus Desk Login** (no login needed for students) to check in finder drop-offs (`Pending Drop-Off` → `At Desk`) and verify an owner's **6-digit Pickup Code** to mark the item **Claimed by Owner / Collected**.
- **Campus Desk Credentials (Demo Mode)**:
  - Default demo login: `desk@campus.edu` / `Desk@2026` (auto-fill button available in the login modal, or override via `VITE_DESK_USERNAME` and `VITE_DESK_PASSWORD` in `.env`).
- **Flexible AI Mode (No Hardcoded Keys)**:
  - Reads optional `VITE_GEMINI_API_KEY` from `import.meta.env`.
  - Includes a **"Set Gemini API Key"** button in the navbar with a live **"Test Key"** connection checker (`gemini-2.5-flash-lite` with HTTP 404 fallback to `gemini-3-flash-preview`), plus automatic **Smart Offline AI Mode** fallback.
- **100% Static & Responsive**: Automatically adapts across mobile, tablet, and desktop screen sizes and deploys directly to Firebase Hosting (`dist/`) with zero required backend.
- **Accessible Semantic HTML**: Uses `<header>`, `<main>`, `<nav>`, `<label htmlFor>` on all inputs, `alt` text on all images, and `aria-label` / `role="dialog"` on modals.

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
Then set `VITE_GEMINI_API_KEY` inside `.env` (never commit `.env`), or enter a key directly in the browser via the **"Set Gemini API Key"** button in the navbar.

---

## Running Automated Tests (Vitest)

```bash
npm test
```
The Vitest suite (`src/test/agents.test.js`) verifies:
- Weighted matching score calculation (45% / 25% / 15% / 15%)
- Timeline validation (`Found >= Lost`)
- Ownership verification question generation & answer checking
- Vision intake offline extraction, 6-digit Pickup Code generation, and accessible semantic UI rendering

---

## Production Build & Firebase Full-Stack Deployment

The app works **100% statically** out of the box (persisted in `localStorage`), and automatically upgrades to **Firebase Live Sync** when Firebase environment variables are set in `.env`:

1. **Static Hosting Only (`localStorage` Demo Mode)**
   ```bash
   npm run build
   npm install -g firebase-tools
   firebase login
   firebase use --add
   firebase deploy --only hosting
   ```
2. **Full Multi-Device Campus Mode (Firebase Auth + Firestore + Storage + Cloud Functions)**
   - Populate `VITE_FIREBASE_*` and `VITE_FIREBASE_FUNCTIONS_URL` in `.env` (see [.env.example](file:///d:/lost-and-found-detective/.env.example)).
   - Set your server-side Gemini secret and install function dependencies:
     ```bash
     cd functions && npm install && cd ..
     firebase functions:secrets:set GEMINI_API_KEY
     ```
   - Create Campus Desk staff accounts in **Firebase Authentication** (Email/Password) and deploy rules, functions, and hosting:
     ```bash
     npm run build
     firebase deploy
     ```
