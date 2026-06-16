# Deploy JewelBox ERP (Netlify + Render)

JewelBox is **two apps**: React frontend + NestJS API + PostgreSQL.  
**Netlify only hosts the frontend.** Login fails if the API is not deployed separately.

---

## Step 1 — Database (you may already have Neon)

Use your existing `DATABASE_URL` from Neon (or any PostgreSQL).

Run once locally (with `DATABASE_URL` set):

```bash
npm run db:generate
npx prisma db push --schema=prisma/schema.prisma --accept-data-loss
npm run db:seed
```

---

## Step 2 — Deploy API on Render (free)

1. Push this repo to GitHub
2. Go to [render.com](https://render.com) → **New → Blueprint** → connect repo  
   (uses `render.yaml` in the repo root)
3. Set environment variables in Render:

| Variable | Value |
|----------|--------|
| `DATABASE_URL` | Your Neon PostgreSQL URL |
| `CORS_ORIGIN` | `https://YOUR-SITE.netlify.app` (your Netlify URL) |
| `JWT_ACCESS_SECRET` | Any long random string (32+ chars) |
| `JWT_REFRESH_SECRET` | Another long random string |

4. Deploy → copy your API URL, e.g. `https://jewelbox-api.onrender.com`

Test: open `https://YOUR-API.onrender.com/api/docs` — Swagger should load.

---

## Step 3 — Deploy frontend on Netlify

1. [netlify.com](https://netlify.com) → **Add new site → Import from Git**
2. Netlify reads `netlify.toml` automatically:
   - **Build command:** `npm ci && npm run build --workspace=@jewelbox/web`
   - **Publish directory:** `apps/web/dist`
3. **Site settings → Environment variables → Add:**

| Key | Value |
|-----|--------|
| `VITE_API_URL` | `https://YOUR-API.onrender.com/api/v1` |

4. **Deploy site** (or trigger redeploy after adding env var)

---

## Step 4 — Sign in

- URL: your Netlify site  
- Email: `admin@jewelbox.app`  
- Password: `admin123`

---

## Local development (unchanged)

```bash
# Terminal 1
npm run dev:api

# Terminal 2
npm run dev:web
```

Open http://localhost:5173 — no `VITE_API_URL` needed (Vite proxy handles `/api`).

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| Sign in button does nothing / fails | Set `VITE_API_URL` on Netlify and redeploy |
| CORS error in browser console | Set `CORS_ORIGIN` on Render to exact Netlify URL (https, no trailing slash) |
| 404 on page refresh | `netlify.toml` SPA redirect should fix this — redeploy |
| API slow first request | Render free tier sleeps after 15 min — first click wakes it (~30s) |
