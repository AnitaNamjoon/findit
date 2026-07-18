# FindIt – Campus Lost & Found Management System

> Daystar University's central platform for reporting lost items and posting found belongings.

## 🚀 Quick Start

### Prerequisites

- **Node.js** 18+ and npm
- A **Firebase** project with:
  - Authentication (Email/Password provider enabled)
  - Cloud Firestore database
  - Firebase Storage bucket

### 1. Clone & Install

```bash
cd findit
npm install
```

### 2. Configure Firebase

Copy the example env file and paste your real Firebase config values:

```bash
cp .env.example .env.local
```

Edit `.env.local` with your project keys from the Firebase Console → Project Settings:

```
NEXT_PUBLIC_FIREBASE_API_KEY=…
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=…
NEXT_PUBLIC_FIREBASE_PROJECT_ID=…
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=…
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=…
NEXT_PUBLIC_FIREBASE_APP_ID=…
```

### 3. Deploy Security Rules

Deploy the Firestore and Storage rules from the project root:

```bash
firebase deploy --only firestore:rules,storage
```

Or copy the contents of `firestore.rules` and `storage.rules` into the Firebase Console.

### 4. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## 📋 Feature Status

| Story | Description | Status |
|-------|-------------|--------|
| **US-01** | Sign-up/login (restricted to `@daystar.ac.ke`) | ✅ Done |
| **US-02** | Report a lost item (photo compression + upload retry) | ✅ Done |
| **US-03** | Post a found item (pickup-point dropdown) | ✅ Done |
| **US-04** | Hero page: real-time feed, newest first | ✅ Done |
| **US-05** | Search/filter by category, date, location | 🔲 Sprint 2 |
| **US-06** | Notification on lost/found match | 🔲 Sprint 2 |
| **US-07** | Admin dashboard (verify, claim, archive) | 🔲 Sprint 2 |
| **US-08** | Claimant verification question | 🔲 Sprint 2 |
| **US-09** | Flag suspicious/inappropriate posts | 🔲 Backlog |
| **US-10** | Admin usage stats | 🔲 Backlog |

### Sprint 1 Acceptance Criteria

- ✅ University email domain restriction on sign-up
- ✅ Client-side image compression (target ≈200 KB via `browser-image-compression`)
- ✅ Upload retry on network drop (exponential backoff, 3 attempts)
- ✅ Real-time feed via Firestore `onSnapshot` (no manual refresh)
- ✅ Mobile-first responsive layout
- ✅ Firestore + Storage security rules (auth-only, owner/admin edits)

---

## 🗃️ Firestore Schema

```
items/{itemId}
  type: "lost" | "found"
  category: string
  description: string
  photoUrl: string
  pickupPoint: string | null
  status: "open" | "claimed" | "archived"
  reportedBy: uid
  createdAt: timestamp

users/{uid}
  email: string
  role: "student" | "admin"
  createdAt: timestamp
```

---

## 🛡️ Security Rules

- **Firestore**: Only `@daystar.ac.ke` authenticated users can create posts. Only the post owner or a user with `role: "admin"` can update or archive.
- **Storage**: Only `@daystar.ac.ke` users can upload; file size capped at 500 KB.

---

## 📦 Tech Stack

- **Next.js 14** (App Router, React functional components)
- **Firebase Auth** (email/password)
- **Cloud Firestore** (real-time database)
- **Firebase Storage** (item photos)
- **browser-image-compression** (client-side photo compression)
- **react-hot-toast** (toast notifications)
