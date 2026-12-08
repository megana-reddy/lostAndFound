# The Lost & Found Detective — Project Implementation Plan

> **Status:** Phase 1 Scaffold Complete (Firebase Architecture)  
> **Project Name:** The Lost & Found Detective  
> **Tech Stack:** React + Vite + JavaScript + Tailwind CSS + React Router + Lucide React | Node.js + Express.js | Firebase Cloud Firestore & Firebase Authentication + Firebase Admin SDK | Google Gemini API | Cloudinary | Nodemailer | Leaflet & OpenStreetMap

---

## 1. Problem Analysis & Core Vision

Traditional lost-and-found portals rely on manual keyword searches and static bulletin boards, forcing users to constantly re-check listings and manually message strangers without reliable proof of ownership.

**The Lost & Found Detective** solves this with an **autonomous, agentic workflow**:
1. **Multimodal Intake:** Users submit structured + unstructured reports (photos, descriptions, timestamps, and interactive map coordinates) for either a *Lost* or *Found* item.
2. **AI Enrichment:** Google Gemini analyzes uploaded images and text to extract structured attributes (category, brand, color palette, distinguishing marks, hidden/private traits) and semantic descriptions.
3. **Autonomous Matching:** Whenever a report is created or updated, an autonomous matching pipeline evaluates candidate pairs across modality signals (visual similarity, semantic description match, spatial proximity, and temporal plausibility).
4. **Blind Ownership Verification:** Rather than exposing sensitive found-item photos or private details publicly, the Detective Agent generates targeted verification questions derived from *private* distinguishing traits (e.g., serial digits, sticker text, lock-screen details, contents inside a bag) and evaluates the claimant's answers to produce a verification confidence score.
5. **Guided Recovery & Notifications:** Verified matches trigger automated email (Nodemailer) and Firestore in-app notifications, unlock a moderated recovery coordination channel, and track handoff confirmation using a secure recovery code/checklist until case closure.

---

## 2. Application Modules

The system is organized into clean, loosely coupled modules across frontend and backend:

| Module | Responsibility |
| :--- | :--- |
| **Auth & Identity Module** | Firebase Authentication (Google Sign-In via `GoogleAuthProvider`), Firebase ID token transmission (`Authorization: Bearer <token>`), Firebase Admin SDK token verification middleware, user profile management in Firestore `users`, and role enforcement (`user`, `moderator`, `admin`). |
| **Item Intake & Media Module** | Submission of `lostItems` and `foundItems` reports, Cloudinary image upload (server-proxied), image metadata extraction, and location + geohash capture via Leaflet. |
| **AI Detective & Enrichment Module** | Google Gemini multimodal analysis (extracting public traits, hidden verification traits, tags, normalized descriptions, and semantic comparison features). |
| **Autonomous Matching Engine** | Multi-factor scoring pipeline (AI semantic + visual compatibility, Haversine geospatial distance, temporal decay/ordering) and `matchRequests` lifecycle management. |
| **Agentic Workflow Orchestrator** | Event-driven state machine / background task runner that transitions cases autonomously (`reported -> enriched -> matched -> verification_pending -> verified -> recovery_scheduled -> recovered`), retries failed AI steps, and logs every agent decision. |
| **Ownership Verification Module** | Dynamic generation of blind verification challenges (`verificationChallenges`) from private attributes, answer submission, AI-assisted semantic grading + confidence thresholding, and attempt rate-limiting. |
| **Recovery & Handoff Module** | Safe meetup/drop-off scheduling, moderated case messaging, unique 6-character handoff verification code, and dual-confirmation closure. |
| **Geospatial & Map Explorer Module** | Leaflet + OpenStreetMap interactive map for picking coordinates on report forms, filtering public reports, and visualizing search radii (with privacy fuzzing for sensitive pins). |
| **Notification & Digest Module** | Cloud Firestore `notifications` collection + Nodemailer transactional HTML/text emails (match alerts, verification prompts, verification outcomes, recovery handoff reminders). |
| **Admin / Moderator Oversight Module** | Flagged report review, disputed claim resolution, agent audit log inspection, and platform analytics. |

---

## 3. User Roles & Permissions

| Role | Description | Key Capabilities |
| :--- | :--- | :--- |
| **Guest (Unauthenticated)** | Casual visitor exploring public listings. | Browse sanitized public Found/Lost feed, view OpenStreetMap overview (approximate zones), search/filter public items, register/login via Firebase Auth. Cannot view private details, claim items, or submit reports. |
| **Reporter / Finder (`user`)** | User reporting a found item. | Submit Found report with photos + private traits, receive match alerts, review verification status, coordinate safe recovery, confirm item handoff. |
| **Claimant / Owner (`user`)** | User searching for or reporting a lost item. *(Note: Any authenticated `user` can submit both Lost and Found reports.)* | Submit Lost report, receive autonomous match notifications, answer Detective Agent ownership verification questions, coordinate recovery upon verification, confirm receipt. |
| **Moderator / Steward (`moderator`)** | Campus/venue/event lost-and-found desk staff or platform reviewer. | View disputed claims, manually approve/reject edge-case verifications, moderate flagged listings, assist physical desk handoffs. |
| **Administrator (`admin`)** | System operator. | Full oversight dashboard, manage user roles (via Firebase custom claims + Firestore `users`), inspect agentic workflow logs & AI health, manage system thresholds. |

---

## 4. Frontend Pages & Semantic Structure

All frontend pages live inside a modular React + Vite application (`client/src/`) using React Router, Tailwind CSS, Lucide React icons, and the Firebase Web SDK (`client/src/config/firebase.js`), strictly enforcing **one `<main>` per page** and semantic HTML5 elements throughout.

### Page Inventory

1. **Landing / Home Page (`/`)**
   - `<header>` (global site navbar), `<main>` containing:
     - Hero `<section>` with value proposition and primary CTAs ("Report Lost or Found Item", "Explore Map & Listings").
     - How the Detective Works `<section>` (`<ol>` / `<article>` cards explaining intake, AI matching, blind verification, and recovery).
     - Core Infrastructure Status `<section>` inspecting live `/api/v1/health` and Firebase client configuration readiness.
   - `<footer>` with project info and navigation links.

2. **Explore & Map Page (`/explore`)**
   - `<main>` with:
     - Filter `<aside>` containing `<form>` + `<fieldset>` + `<legend>` for category, report type (`lost`/`found`), date range, and radius.
     - Interactive Leaflet + OpenStreetMap `<section>` (`<figure>` + `<figcaption>`).
     - Results `<section>` displaying `<article>` item cards with `<time>` and `<address>`/location labels.

3. **Report Item Page (`/report`)**
   - `<main>` with a multi-section semantic `<form>` divided into `<fieldset>` + `<legend>` blocks:
     - Item Type (`Lost` vs `Found`) & Category
     - Description, Date/Time (`<input type="datetime-local">`), and Brand/Identifiers
     - Image Upload (`<figure>` preview + `<figcaption>` alt-text/caption)
     - Interactive Leaflet Location Picker
     - *Private Verification Clues* (kept hidden from public responses)

4. **Item Detail Page (`/items/:type/:id`)** *(Phase 2)*
   - `<main>` with `<article>` for the item summary, `<figure>` for sanitized photo(s), `<time>` for timestamps, `<address>` or location map `<section>`, and `<aside>` for detective status & actions.

5. **Detective Dashboard (`/dashboard`)**
   - `<main>` with:
     - Summary metrics `<section>` (`<dl>`, `<dt>`, `<dd>`)
     - User's Lost & Found Reports `<section>` (`<article>` per case)
     - Active Matches & Notifications `<aside>`
     - `<details>` / `<summary>` expandable Detective Agent reasoning timeline.

6. **Match & Verification Room (`/matches/:matchId`)** *(Phase 4)*
   - `<main>` with side-by-side comparison `<section>` (enforcing blind-privacy projection), AI match breakdown `<details>`/`<summary>`, and dynamic ownership verification `<form>`.

7. **Recovery & Handoff Workspace (`/recovery/:matchId`)** *(Phase 5)*
   - `<main>` unlocked after verification passes: moderated messaging `<section>`, safe meetup scheduler `<form>` with OpenStreetMap selector, and handoff code confirmation `<section>`.

8. **Authentication Page (`/login`)**
   - `<main>` with semantic Google Sign-In section powered by Firebase Authentication (`signInWithPopup` + `GoogleAuthProvider`).

9. **Profile & Notification Preferences Page (`/settings`)** *(Phase 2/4)*
   - `<main>` with account `<form>` and notification preference toggles.

10. **Moderator / Admin Console (`/admin`)** *(Phase 5)*
    - `<main>` with `<nav>` tabs/sections for Disputed Claims, Flagged Items, and Agentic Workflow Logs (`<table>` with `<thead>`, `<tbody>`, `<caption>`).

---

## 5. Backend Architecture

Modular layered Express.js architecture under `server/src/`:

```text
server/
├── src/
│   ├── config/
│   │   ├── env.js              # Centralized validated environment variables
│   │   ├── firebaseAdmin.js    # Firebase Admin SDK (Firestore + Auth token verification)
│   │   ├── cloudinary.js       # Cloudinary SDK setup
│   │   ├── gemini.js           # Google Gemini API client wrapper
│   │   └── mailer.js           # Nodemailer transporter configuration
│   ├── models/                 # Firestore collection definitions & data contracts
│   ├── middleware/
│   │   ├── authMiddleware.js   # Firebase ID token verification & role guards
│   │   ├── upload.js           # Multer memory upload + file type/size validation (Phase 2)
│   │   ├── rateLimiter.js      # Route-level rate limiting
│   │   └── errorHandler.js     # Centralized sanitized error handler
│   ├── services/
│   │   ├── firestoreService.js # Reusable Cloud Firestore CRUD & query service
│   │   ├── aiService.js        # Gemini vision + text extraction, verification Q&A grading (Phase 3)
│   │   ├── matchingService.js  # Multi-factor matching algorithm & candidate scoring (Phase 3)
│   │   ├── agentService.js     # Autonomous agentic workflow state machine (Phase 3)
│   │   ├── verificationService.js # Challenge generation, grading, attempt limits (Phase 4)
│   │   ├── recoveryService.js  # Handoff codes, meetup scheduling, case closure (Phase 5)
│   │   ├── mediaService.js     # Cloudinary upload/delete handling (Phase 2)
│   │   └── notificationService.js # Firestore notifications + Nodemailer dispatch (Phase 4)
│   ├── controllers/            # Thin HTTP request/response handlers
│   ├── routes/                 # Express routers mounted under /api/v1
│   ├── utils/                  # AppError, asyncHandler, geospatial & crypto helpers
│   └── app.js                  # Express app composition (helmet, cors, routes)
└── server.js                   # Server bootstrap & graceful shutdown
```

### Architectural Principles
- **Thin Controllers, Rich Services:** Controllers parse validated inputs and return HTTP responses; business logic resides strictly in `services/`.
- **Centralized Firestore Access:** All server-side database operations go through `firestoreService.js` using the Firebase Admin SDK so collections, timestamps, and query filters stay consistent.
- **Privacy by Projection:** Backend serializers strip `privateClues`, `hiddenVerificationFacts`, `expectedAnswerSummary`, and exact coordinates before sending responses to unauthorized users.

---

## 6. Cloud Firestore Architecture

The backend uses Firebase Cloud Firestore with six primary collections defined in `server/src/services/firestoreService.js`:

### 6.1 `users` (Document ID = Firebase Auth `uid`)
- `uid` (String)
- `name` (String)
- `email` (String)
- `role` (Enum: `'user' | 'moderator' | 'admin'`, default `'user'`)
- `phone` (String, optional — shared only upon recovery consent)
- `notificationPrefs` (`{ emailMatches: boolean, emailRecovery: boolean, minMatchScore: number }`)
- `reputationScore` (Number, default `100`)
- `isActive` (Boolean, default `true`)
- `createdAt`, `updatedAt` (Firestore `Timestamp`)

### 6.2 `lostItems`
- `reporterUid` (String — Firebase Auth UID)
- `status` (Enum: `'open' | 'processing' | 'matched' | 'verification_pending' | 'verified' | 'recovered' | 'archived'`)
- `title` (String)
- `category` (Enum: `'electronics' | 'documents' | 'accessories' | 'bags' | 'keys' | 'clothing' | 'valuables' | 'other'`)
- `description` (String)
- `privateClues` (String — excluded from public API projections)
- `occurredAt` (Firestore `Timestamp`)
- `location` (`{ lat: number, lng: number, geohash: string, label: string, precision: 'exact' | 'approximate' }`)
- `images` (`[{ url, publicId, altText }]`)
- `aiAnalysis` (`{ summary, detectedCategory, colors, brand, distinguishingFeatures, hiddenVerificationFacts, embeddingVector, analyzedAt, status }`)
- `searchKeywords` (`string[]`)
- `createdAt`, `updatedAt` (Firestore `Timestamp`)

### 6.3 `foundItems`
- Same core structure as `lostItems` (`reporterUid`, `status`, `title`, `category`, `description`, `privateClues`, `occurredAt`, `location`, `images`, `aiAnalysis`, `searchKeywords`, `createdAt`, `updatedAt`), with `images[].isBlurredPublic` supported for privacy-sensitive finds.

### 6.4 `matchRequests`
- `lostItemId` (String -> `lostItems`)
- `foundItemId` (String -> `foundItems`)
- `lostUserUid` (String -> `users`)
- `foundUserUid` (String -> `users`)
- `scores` (`{ visual: number, semantic: number, spatial: number, temporal: number, composite: number }`)
- `aiRationale` (String — Detective Agent explanation)
- `status` (Enum: `'suggested' | 'notified' | 'verification_in_progress' | 'verified' | 'rejected' | 'disputed' | 'expired'`)
- `agentSteps` (`[{ stepName, status, detail, durationMs, timestamp }]`)
- `recovery` (`{ handoffMethod, meetupLocation, scheduledAt, handoffCodeHash, ownerConfirmed, finderConfirmed, messages, status, completedAt }` — populated once verified)
- `createdAt`, `updatedAt` (Firestore `Timestamp`)

### 6.5 `verificationChallenges`
- `matchRequestId` (String -> `matchRequests`)
- `claimantUid` (String -> `users`)
- `questions` (`[{ questionId, prompt, sourceTrait, expectedAnswerSummary, weight }]` — `expectedAnswerSummary` stripped from client payloads)
- `submissions` (`[{ attemptNumber, answers, aiEvaluation: { score, perQuestionFeedback, reasoning }, submittedAt }]`)
- `attemptsUsed` (Number, default `0`)
- `maxAttempts` (Number, default `3`)
- `finalScore` (Number)
- `outcome` (Enum: `'pending' | 'passed' | 'failed' | 'escalated'`)
- `createdAt`, `updatedAt` (Firestore `Timestamp`)

### 6.6 `notifications`
- `recipientUid` (String -> `users`)
- `type` (Enum: `'match_found' | 'verification_required' | 'verification_passed' | 'verification_failed' | 'recovery_message' | 'recovery_scheduled' | 'item_recovered' | 'system_alert'`)
- `title` (String)
- `message` (String)
- `relatedItemId` (String)
- `relatedMatchId` (String)
- `isRead` (Boolean, default `false`)
- `emailSent` (Boolean, default `false`)
- `emailSentAt` (Firestore `Timestamp` | null)
- `createdAt`, `updatedAt` (Firestore `Timestamp`)

---

## 7. Authentication & REST API Endpoints (`/api/v1`)

### Authentication Flow (Firebase Authentication + Admin SDK)
1. Users sign in on the frontend using the **Firebase Web SDK** (`signInWithPopup` with `GoogleAuthProvider`).
2. The frontend obtains the user's **Firebase ID Token** (`user.getIdToken()`) and sends it in `Authorization: Bearer <idToken>` on protected API requests.
3. Backend middleware (`server/src/middleware/authMiddleware.js`) verifies the token via `getFirebaseAuth().verifyIdToken(idToken)` and attaches `req.user`.
4. No custom password hashing or separate JWT signing system is used.

### Implemented & Planned API Endpoints

- **Health (`/api/v1/health`)** *(Implemented)*
  - `GET /` — API metadata, Firestore Admin readiness, and integration status
- **Auth (`/api/v1/auth`)** *(Implemented)*
  - `POST /sync` — Sync/create Firestore `users` profile from verified Firebase ID token claims
  - `GET /me` — Get current user's Firestore profile and token identity
  - `GET /verify` — Protected test endpoint verifying Firebase ID token validation
- **Items (`/api/v1/items`)** *(Phase 2–3)*
  - `GET /` — Search/filter sanitized public `lostItems` and `foundItems`
  - `GET /my` — List current user's reported items
  - `GET /:type/:id` — Get sanitized item details
  - `POST /` — Create Lost or Found item (multipart image upload -> Cloudinary -> Detective Agent)
  - `PATCH /:type/:id` — Update item details (owner only)
  - `DELETE /:type/:id` — Archive/withdraw item
  - `POST /:type/:id/rescan` — Re-trigger Detective Agent matching
- **Matches (`/api/v1/matches`)** *(Phase 3)*
  - `GET /` — List `matchRequests` involving the authenticated user
  - `GET /:matchId` — Get match breakdown & scores (with blind-privacy projection)
  - `POST /:matchId/dismiss` — Dismiss a false-positive match
- **Verification (`/api/v1/verification`)** *(Phase 4)*
  - `POST /:matchId/start` — Initialize or fetch `verificationChallenges` questions
  - `POST /:matchId/submit` — Submit claimant answers for Gemini evaluation
  - `POST /:matchId/escalate` — Request moderator review
- **Recovery (`/api/v1/recovery`)** *(Phase 5)*
  - `GET /:matchId` — Fetch recovery workspace
  - `POST /:matchId/messages` — Post coordinated recovery message
  - `PATCH /:matchId/schedule` — Propose safe meetup location & time
  - `POST /:matchId/confirm` — Confirm handoff with verification code
- **Notifications (`/api/v1/notifications`)** *(Phase 4)*
  - `GET /` — List user notifications
  - `PATCH /:id/read` — Mark notification as read
  - `PATCH /read-all` — Mark all notifications as read
- **Admin & Moderator (`/api/v1/admin`)** *(Phase 5)*
  - `GET /disputes` — List escalated/disputed verifications and recovery cases
  - `PATCH /disputes/:matchId/resolve` — Moderator override decision

---

## 8. AI Integration Requirements (Google Gemini API)

All Gemini calls occur strictly server-side using `GEMINI_API_KEY` and `GEMINI_MODEL` via `@google/genai`:

1. **Multimodal Item Analysis (Vision + Text):** Extracts `normalizedSummary`, `detectedCategory`, `visualAttributes`, `publicDistinguishingFeatures`, and `hiddenVerificationFacts` (reserved only for verification).
2. **Semantic Embeddings / Pairwise Compatibility Scoring:** Generates text embeddings for pre-filtering and runs Gemini pairwise reasoning to produce `aiRationale`.
3. **Blind Verification Question Generation:** Produces 3–4 unambiguous questions from a found item's `hiddenVerificationFacts` and `privateClues`.
4. **Verification Answer Grading:** Semantically evaluates claimant answers against hidden ground truth (`0–100` confidence + per-question feedback).
5. **Resilience & Fallbacks:** Strict JSON schema validation, rate-limit backoff, and graceful degradation if AI quota is temporarily unavailable.

---

## 9. Matching Algorithm

### Stage 1: Hard Pre-Filters (Candidate Pruning)
- **Opposite Collection:** `lostItems` match against `foundItems` (and vice versa).
- **Active Status:** Both items must be `open` or `matched`.
- **Category Compatibility:** Exact category match or compatible adjacent categories.
- **Temporal Feasibility:** `foundItem.occurredAt >= lostItem.occurredAt - tolerance`.
- **Spatial Bounds:** Firestore geohash prefix range query followed by exact Haversine distance filter within configurable radius (default `50 km`).

### Stage 2: Multi-Signal Scoring
$$\text{CompositeScore} = 0.35 \cdot S_{\text{visual}} + 0.35 \cdot S_{\text{semantic}} + 0.20 \cdot S_{\text{spatial}} + 0.10 \cdot S_{\text{temporal}}$$

*(Weights dynamically re-normalize if one item lacks an image.)*

### Stage 3: Thresholding
- **$\ge 75$:** High-confidence match -> auto-notify both parties and prepare `verificationChallenges`.
- **$55\text{–}74$:** Possible match -> surfaced in Dashboard without aggressive email alerts.
- **$< 55$:** Discarded.

---

## 10. Ownership Verification, Agentic Workflow, Notifications & Recovery

1. **Blind Ownership Verification:** Public listings withhold `privateClues` and `hiddenVerificationFacts`. Claimants answer 3–4 Gemini-generated questions in `/matches/:matchId` (up to `3` attempts; $\ge 75\%$ passes, $50\text{–}74\%$ allows retry/escalation, $< 50\%$ locks after max attempts).
2. **Agentic Workflow:** Event-driven pipeline (`Enrich -> Scan -> Score -> Alert -> Verify -> Recover`) recorded in `matchRequests.agentSteps` for full transparency.
3. **Notifications:** Dual-channel delivery via Cloud Firestore `notifications` + Nodemailer HTML/text emails respecting user `notificationPrefs`.
4. **Recovery Workspace:** Unlocked after verification passes; includes moderated chat, OpenStreetMap public-spot meetup picker, hashed 6-character handoff code, and dual confirmation closure.

---

## 11. Security Requirements

1. **Secrets Management:** Firebase Admin service account credentials, `GEMINI_API_KEY`, `CLOUDINARY_*`, and `SMTP_*` reside strictly on the backend (`server/.env` or ignored service account JSON) and are excluded via `.gitignore`.
2. **Frontend Firebase Config:** Only public Firebase Web App config (`VITE_FIREBASE_*`) and `VITE_API_BASE_URL` live in `client/.env`.
3. **Firebase Token & Role Verification:** Protected routes verify Firebase ID tokens via `requireAuth` (`admin.auth().verifyIdToken`) and enforce ownership/roles (`requireRole`).
4. **Firestore Security Rules & Privacy Projection:** Firestore rules restrict direct client reads/writes on sensitive collections (`verificationChallenges`, `privateClues`), while backend DTOs strip hidden verification fields and jitter approximate coordinates (`~100–250m`).
5. **Input & Upload Hardening:** `helmet`, strict CORS allowlist, `express-rate-limit`, MIME type & file size validation before Cloudinary upload.

---

## 12. Semantic HTML5 & Accessibility Requirements

1. **One `<main>` Per Page:** Enforced by `MainLayout.jsx`.
2. **Zero Unnecessary `<div>` / `<span>`:** Use `<header>`, `<nav>`, `<section>`, `<article>`, `<aside>`, `<footer>`, `<figure>`, `<figcaption>`, `<form>`, `<fieldset>`, `<legend>`, `<label>`, `<time>`, `<address>`, `<details>`, `<summary>`, `<dl>`, `<dt>`, `<dd>`, `<hgroup>`.
3. **WCAG 2.1 AA:** Skip-to-content link, strict heading hierarchy, `alt` text on photos, `aria-hidden="true"` on decorative icons, `role="status"` / `role="alert"` notices, and visible focus outlines.

---

## 13. Phased Implementation Roadmap

1. **Phase 1: Project Scaffolding & Firebase Core Infrastructure** *(Completed)*
   - React + Vite + Tailwind + React Router + Lucide frontend with semantic layout shell and Firebase Web SDK config.
   - Express backend with Firebase Admin SDK, reusable `firestoreService`, `requireAuth` middleware, health endpoint, and Gemini/Cloudinary/Nodemailer configs.
2. **Phase 2: Firebase Authentication & Item Intake + Media + Map**
   - Wire Firebase Email/Password auth UI + `users` sync, Multer + Cloudinary image upload, `lostItems`/`foundItems` CRUD + geohash indexing, and Leaflet + OpenStreetMap picker/explorer.
3. **Phase 3: Gemini AI Enrichment & Autonomous Matching Engine**
   - Implement `aiService.js`, `matchingService.js`, and `agentService.js` writing to `matchRequests`.
4. **Phase 4: Blind Ownership Verification & Notifications**
   - Implement `verificationChallenges` generation/grading, `notificationService.js` (Firestore + Nodemailer), and Match & Verification Room UI.
5. **Phase 5: Recovery Workspace, Moderation & Polish**
   - Implement recovery chat, meetup map, handoff code confirmation, Moderator/Admin console, and end-to-end verification tests.
