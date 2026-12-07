# IRONVAULT — Gym Management System (Windows Local Setup Guide)

IRONVAULT is a full-stack gym management platform built with **React 19 + Vite + Tailwind CSS v4** on the frontend and **Express + Node.js (`pg` + Drizzle ORM)** on the backend, serving both the API (`/api/*`) and the Vite frontend from a single Express server on port `3000`.

It supports **both**:
- **Local PostgreSQL (pgAdmin 4 on Windows)** via TCP (`SQL_HOST`, `SQL_PORT`, `SQL_DB_NAME`, `SQL_USER`, `SQL_PASSWORD`).
- **Google Cloud SQL** via Unix domain socket (`/app/cloudsql/...`).

---

## 1. Prerequisites on Windows

1. **Node.js 20+ (LTS or v22)** — [https://nodejs.org](https://nodejs.org)
   Verify in PowerShell:
   ```powershell
   node -v
   npm -v
   ```
2. **PostgreSQL 14+ & pgAdmin 4** — Installed and running on your Windows PC.
3. **Your Existing Database** — Created in pgAdmin 4 with the 7 core tables:
   - `members`
   - `trainers`
   - `membership_plans`
   - `subscriptions`
   - `payments`
   - `gym_sessions`
   - `session_bookings`

---

## 2. Inspect & Verify Your Local pgAdmin 4 Database

1. Open **pgAdmin 4** and expand **Servers → PostgreSQL → Databases → `<your_database_name>` → Schemas → `public` → Tables**.
2. Confirm your PostgreSQL service is listening on `localhost` port `5432` (default; check **Properties → Connection** on the server node if you chose a custom port).
3. Right-click your database → **Query Tool** and run a quick check to confirm all 7 tables and row counts:
   ```sql
   SELECT table_name
   FROM information_schema.tables
   WHERE table_schema = 'public'
   ORDER BY table_name;
   ```
4. **Do NOT recreate or alter your tables** — IRONVAULT queries your existing 7 tables directly. (If the optional `users` table does not exist in your pgAdmin database, the backend detects `42P01` and safely skips inserting into `users` without failing authentication.)

---

## 3. Download & Install Dependencies

1. Download or clone the project folder onto your Windows PC (for example `C:\Projects\ironvault`).
2. Open **PowerShell** or **VS Code Terminal** inside that folder and install dependencies:
   ```powershell
   npm install
   ```

---

## 4. Configure Environment Variables (`.env`)

1. Copy `.env.example` to `.env`:
   ```powershell
   Copy-Item .env.example .env
   ```
2. Open `.env` in a text editor and update the PostgreSQL fields to match your pgAdmin 4 server:
   ```env
   PORT=3000

   SQL_HOST="localhost"
   SQL_PORT="5432"
   SQL_DB_NAME="your_pgadmin_database_name"
   SQL_USER="postgres"
   SQL_PASSWORD="your_pgadmin_password"
   SQL_SSL="false"
   ```
   - Replace `your_pgadmin_database_name` with the exact database name shown in pgAdmin 4.
   - Replace `your_pgadmin_password` with your PostgreSQL user password.
   - Never commit `.env` to Git (`.gitignore` already excludes `.env*`).

---

## 5. Configure Firebase Authentication Locally

IRONVAULT protects all `/api/*` endpoints with Google Sign-In via Firebase Auth (`src/lib/firebase.ts` on the frontend and `src/lib/firebase-admin.ts` + `src/middleware/auth.ts` on the backend).

The downloadable source archive includes `firebase-applet-config.example.json` (template only, with no production credentials).

1. Go to the [Firebase Console](https://console.firebase.google.com/) and create (or select) a project.
2. Enable **Authentication → Sign-in method → Google**.
3. Under **Authentication → Settings → Authorized domains**, ensure `localhost` is listed.
4. Copy the Firebase configuration template:
   ```powershell
   Copy-Item firebase-applet-config.example.json firebase-applet-config.json
   ```
5. Go to **Project Settings → Your apps → Web app** in the Firebase Console and paste your project's values into `firebase-applet-config.json`:
   ```json
   {
     "projectId": "YOUR_FIREBASE_PROJECT_ID",
     "appId": "YOUR_FIREBASE_APP_ID",
     "apiKey": "YOUR_FIREBASE_WEB_API_KEY",
     "authDomain": "YOUR_FIREBASE_PROJECT_ID.firebaseapp.com",
     "storageBucket": "YOUR_FIREBASE_PROJECT_ID.firebasestorage.app",
     "messagingSenderId": "YOUR_FIREBASE_MESSAGING_SENDER_ID",
     "measurementId": "",
     "oAuthClientId": "",
     "recaptchaSiteKey": ""
   }
   ```
6. Both the React client (`src/lib/firebase.ts`) and Express backend (`src/lib/firebase-admin.ts`) read `firebase-applet-config.json` directly—`verifyIdToken` verifies Google-signed ID tokens against Firebase public keys without requiring a separate private key file.

---

## 6. Start Frontend and Backend Locally

In development mode, **one command** launches Express (`/api/*` routes) and Vite (React frontend) together on port `3000`:

```powershell
npm run dev
```

You should see:
```text
IRONVAULT server listening on http://localhost:3000 (0.0.0.0:3000)
```

Open your browser to **[http://localhost:3000](http://localhost:3000)**.

### Production Build Check (Optional)
To build the frontend and run the compiled bundle locally:
```powershell
npm run build
$env:NODE_ENV="production"
npm start
```

---

## 7. Verify Real Database Integration in pgAdmin 4

After starting `npm run dev` and signing in at `http://localhost:3000`:

1. Open the **Members** page from the left sidebar.
2. Click **Add Member**, enter a new test member (for example, `Local Test Member`, unique email, phone, DOB, gender), and click **Create Member**.
3. You should see a green confirmation toast and the new row in the **Members** table.
4. Switch to **pgAdmin 4**, open **Query Tool** on your original database, and run:
   ```sql
   SELECT member_id, name, phone, email, date_of_birth, gender
   FROM members
   ORDER BY member_id DESC
   LIMIT 5;
   ```
5. Confirm that the newly created member appears directly in your original pgAdmin 4 `members` table.
6. Verify the **Overview** KPI card (**Total Members**) and **Reports** page reflect the updated count after refreshing or navigating back.
