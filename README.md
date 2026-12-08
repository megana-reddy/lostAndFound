# The Lost & Found Detective

An AI-powered, agentic Lost & Found platform that autonomously matches lost and found items across **images, descriptions, timestamps, and geospatial locations**, verifies true ownership through blind AI-generated challenges, notifies users in real time, and guides safe item recovery.

> **Current Status:** Phase 1 Scaffolding & Firebase Architecture Complete. See [PROJECT_PLAN.md](./PROJECT_PLAN.md) for the complete technical specification.

---

## Key Capabilities

- **Multimodal Intake & Mapping:** Report lost or found items with photos (Cloudinary), structured descriptions, timestamps, and interactive map pins (Leaflet + OpenStreetMap).
- **AI Detective Enrichment (Google Gemini):** Automatically extracts visual traits, normalized descriptions, and private verification clues from item photos and text.
- **Autonomous Multi-Signal Matching:** Combines visual similarity, semantic text matching, Haversine spatial proximity, and temporal plausibility to identify high-confidence matches automatically.
- **Blind Ownership Verification:** Protects found items from false claims by keeping sensitive clues hidden and generating targeted verification questions evaluated autonomously by Gemini.
- **Agentic Workflow & Audit Trail:** Event-driven pipeline (`reported -> enriched -> matched -> verification_pending -> verified -> recovered`) with transparent reasoning logs.
- **Guided Recovery & Notifications:** Dual-channel alerts (in-app + Nodemailer email), moderated recovery chat, public meetup spot selector, and handoff code confirmation.
- **Semantic HTML5 & Accessibility First:** Built with strict semantic landmarks (`header`, `nav`, `main`, `section`, `article`, `aside`, `footer`, `figure`, `figcaption`, `form`, `fieldset`, `legend`, `time`, `details`, `summary`) and WCAG 2.1 AA practices.

---

## Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React.js, Vite, JavaScript, Tailwind CSS, React Router, Lucide React |
| **Backend** | Node.js, Express.js |
| **Database** | Firebase Cloud Firestore |
| **Authentication** | Firebase Authentication (Google Sign-In) + Firebase ID Tokens |
| **Backend Firebase SDK** | Firebase Admin SDK |
| **AI Engine** | Google Gemini API (`@google/genai`) |
| **Media Storage** | Cloudinary |
| **Notifications** | Nodemailer (SMTP) + Firestore In-App Notifications |
| **Maps & Geolocation** | Leaflet + OpenStreetMap |

---

## Project Structure

```text
LostAndFound/
├── client/                         # React + Vite frontend
│   ├── src/
│   │   ├── components/             # Reusable semantic UI components (layout, common)
│   │   ├── config/
│   │   │   └── firebase.js         # Centralized Firebase Web SDK (Auth + Firestore)
│   │   ├── context/                # Firebase Auth context provider
│   │   ├── hooks/                  # Custom React hooks (API health, etc.)
│   │   ├── pages/                  # Route pages (Home, Explore, Report, Dashboard, Login, Register)
│   │   ├── services/               # Frontend HTTP API client
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── server/                         # Node.js + Express backend
│   ├── src/
│   │   ├── config/                 # env, Firebase Admin, Gemini, Cloudinary, Nodemailer
│   │   ├── controllers/            # HTTP route controllers
│   │   ├── middleware/             # Firebase ID token verification, rate limiting, error handling
│   │   ├── models/                 # Firestore collection schema definitions
│   │   ├── routes/                 # Versioned REST API routes (/api/v1)
│   │   ├── services/               # Reusable Firestore service + Phase 2-5 domain services
│   │   ├── utils/                  # AppError, asyncHandler, and shared helpers
│   │   ├── app.js
│   │   └── server.js
│   ├── .env.example
│   └── package.json
├── .gitignore
├── PROJECT_PLAN.md                 # Detailed architecture, Firestore collections, APIs & workflows
└── README.md
```

---

## Firebase Setup Guide

### 1. Create a Firebase Project
1. Go to the [Firebase Console](https://console.firebase.google.com/).
2. Click **Add project** (or **Create a project**), enter a project name (e.g., `lost-and-found-detective`), and complete the setup wizard.

### 2. Enable Cloud Firestore
1. In the Firebase Console left sidebar, open **Build -> Firestore Database**.
2. Click **Create database**.
3. Choose a Cloud Firestore location closest to your users.
4. Start in **Test mode** during initial development (or **Production mode** and configure Firestore Security Rules before deployment).
5. The application prepares the following top-level collections:
   - `users`
   - `lostItems`
   - `foundItems`
   - `matchRequests`
   - `verificationChallenges`
   - `notifications`

### 3. Enable Google Authentication
1. In the Firebase Console left sidebar, open **Build -> Authentication**.
2. Click **Get started**.
3. Under the **Sign-in method** tab, select **Google**, enable it, choose a project support email, and click **Save**.

### 4. Configure Firebase Frontend Credentials (`client/.env`)
1. In the Firebase Console, open **Project Settings** (gear icon) -> **General** -> **Your apps**.
2. Click the **Web (`</>`)** icon to register a web app.
3. Copy the `firebaseConfig` values into `client/.env` (created from `client/.env.example`):

```env
VITE_API_BASE_URL=http://localhost:5000/api/v1
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

### 5. Configure Firebase Admin SDK Credentials (`server/.env`)
1. In the Firebase Console, open **Project Settings** -> **Service accounts**.
2. Click **Generate new private key** to download a service account JSON file.
3. **Never commit this JSON file or private key to GitHub** (both `*firebase-adminsdk*.json` and `.env` are excluded in `.gitignore`).
4. Copy `server/.env.example` to `server/.env` and configure Firebase Admin using **either**:
   - **Option A (Local JSON file path):**
     ```env
     FIREBASE_SERVICE_ACCOUNT_PATH=./firebase-service-account.json
     ```
   - **Option B (Inline environment variables):**
     ```env
     FIREBASE_PROJECT_ID=your-project-id
     FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your-project.iam.gserviceaccount.com
     FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
     ```
5. Also add your backend service keys in `server/.env` as you enable later phases:
   - `GEMINI_API_KEY`, `GEMINI_MODEL`
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
   - `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`

---

## Running the Application

### 1. Install Dependencies
```bash
cd server && npm install
cd ../client && npm install
```

### 2. Start the Backend Server
```bash
cd server
npm run dev
```
The API listens on `http://localhost:5000` with health status available at `GET /api/v1/health`.

### 3. Start the Frontend Development Server
```bash
cd client
npm run dev
```
The React + Vite app opens on `http://localhost:5173` and proxies `/api/*` requests to port `5000`.

---

## Development Rules & Standards

1. Modular, scalable architecture separating routes, controllers, services, and Firestore data access.
2. Strict semantic HTML5 elements—avoid `<div>` and `<span>` wherever a semantic tag applies.
3. Exactly one `<main>` element per page.
4. Full keyboard navigation, proper form labels/fieldsets, and screen-reader accessibility.
5. Backend credentials and Firebase Admin service accounts stay strictly on the server and out of version control.
# lostAndFound
