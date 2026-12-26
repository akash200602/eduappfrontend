# Deploying EduIntern (Vercel Frontend + Spring Boot Backend)

> **Important platform note**: **Vercel** natively hosts React/Vite static frontends and Node/Python/Go serverless functions—it does **not** run persistent **Java Spring Boot** servers or file-based H2 databases.  
> The recommended architecture is:
> - **Frontend (`eduappfrontend`)** → **Vercel**
> - **Backend (`eduappbackend`)** → **Render**, **Railway**, **Fly.io**, or **Google Cloud Run** (using the included `Dockerfile`)
> - **Database** → **PostgreSQL** (Neon, Supabase, Render Postgres, or Railway Postgres)

---

## Step 1: Push Both Repositories to GitHub

From your terminal:
```bash
# Backend repo
cd ~/repos/eduappbackend
git init
git add .
git commit -m "Initial commit: EduIntern Spring Boot API"
git branch -M main
git remote add origin https://github.com/<your-username>/eduappbackend.git
git push -u origin main

# Frontend repo
cd ~/repos/eduappfrontend
git init
git add .
git commit -m "Initial commit: EduIntern React Vite frontend"
git branch -M main
git remote add origin https://github.com/<your-username>/eduappfrontend.git
git push -u origin main
```

*(Both `.gitignore` files already exclude `node_modules/`, `dist/`, `target/`, `data/`, `uploads/`, and `.env`.)*

---

## Step 2: Create a Free PostgreSQL Database (Neon or Supabase or Render)

Create a PostgreSQL database and note:
- JDBC URL: `jdbc:postgresql://<host>:5432/<dbname>?sslmode=require`
- Username
- Password

---

## Step 3: Deploy Backend (`eduappbackend`) on Render (Docker)

1. Go to [https://dashboard.render.com](https://dashboard.render.com) → **New +** → **Web Service**.
2. Connect your GitHub repo **`eduappbackend`**.
3. Render automatically detects `Dockerfile` (and `render.yaml` Blueprint works too).
   - **Runtime**: `Docker`
   - **Health Check Path**: `/api/health`
4. Set these **Environment Variables**:

| Key | Value |
|---|---|
| `SPRING_PROFILES_ACTIVE` | `prod` |
| `DB_URL` | `jdbc:postgresql://<host>:5432/<dbname>?sslmode=require` |
| `DB_USERNAME` | `<your-db-user>` |
| `DB_PASSWORD` | `<your-db-password>` |
| `JWT_SECRET` | `<64+ char random secret>` |
| `APP_DEV_MODE` | `false` |
| `SEED_ENABLED` | `true` *(for initial demo data; set `false` after first boot)* |
| `JPA_DDL_AUTO` | `update` *(creates schema on first boot; switch to `validate` + Flyway for strict prod)* |
| `COOKIE_SECURE` | `true` |
| `COOKIE_SAMESITE` | `None` |
| `PAYMENT_PROVIDER` | `MOCK` *(or `RAZORPAY` with live keys)* |
| `APP_BASE_URL` | `https://<your-frontend>.vercel.app` *(update after Step 4)* |
| `CORS_ALLOWED_ORIGINS` | `https://<your-frontend>.vercel.app,https://*.vercel.app` |

5. Deploy and verify `https://<your-backend>.onrender.com/api/health` returns `{"status":"UP",...}`.

*(Alternatively, on **Railway**: New Project → Deploy from GitHub → select `eduappbackend` → Railway detects `Dockerfile` automatically; add a PostgreSQL plugin and map the same env vars.)*

---

## Step 4: Deploy Frontend (`eduappfrontend`) on Vercel

### Option A: Vercel Dashboard (recommended)
1. Go to [https://vercel.com/new](https://vercel.com/new) and import **`eduappfrontend`**.
2. Vercel detects `vercel.json` automatically:
   - **Framework Preset**: Vite
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Add **Environment Variables**:
   - `VITE_API_URL` = `https://<your-backend>.onrender.com/api`
   - `VITE_APP_ENV` = `production` *(hides demo credentials on login page; set `development` only if you want the demo quick-fill cards visible)*
4. Click **Deploy**.
5. Copy your live Vercel URL (`https://eduappfrontend.vercel.app`) and update `APP_BASE_URL` + `CORS_ALLOWED_ORIGINS` on your backend host (Render/Railway), then redeploy the backend once.

### Option B: Vercel CLI
```bash
npm i -g vercel
cd ~/repos/eduappfrontend
vercel
vercel env add VITE_API_URL production
vercel env add VITE_APP_ENV production
vercel --prod
```

---

## Step 5: Smoke-Test Your Live Deployment
1. Open `https://<your-frontend>.vercel.app` — landing page loads 6 seeded courses from PostgreSQL.
2. Refresh any nested route (e.g., `/verify/EDU-2026-DEMO0001` or `/login`) — `vercel.json` SPA rewrite serves `index.html` cleanly (no 404).
3. Sign in as Admin (`admin@eduintern.in` / `Admin@1234` if `SEED_ENABLED=true`) — **change demo passwords immediately or disable seeding**.
4. Verify certificate download (PDF + QR code pointing to your live Vercel URL).

---

## Production Reminders
- Use cloud object storage (S3/GCS/R2) instead of ephemeral container `./uploads` disk.
- Switch `PAYMENT_PROVIDER=RAZORPAY` with live keys + webhook verification before accepting real payments.
- Turn off `SEED_ENABLED` after initial setup and remove demo credentials.
