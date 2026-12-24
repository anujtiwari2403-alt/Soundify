# Soundify Production Deployment Guide (Vercel + Render + MongoDB Atlas + Cloudinary)

## 1. Prerequisites
- **GitHub** repository containing this codebase (`.env`, `node_modules`, and generated audio/image files are excluded by `.gitignore`).
- **MongoDB Atlas** cluster & database user (`MONGODB_URI`).
- **Cloudinary** account (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`).
- **Render** account (for the Node.js + Express backend).
- **Vercel** account (for the React + Vite frontend).

---

## 2. Database Setup (MongoDB Atlas)
1. Create a free M0 cluster on [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Under **Database Access**, create a database user with `readWriteAnyDatabase` or `readWrite` on the `soundify` database.
3. Under **Network Access**, allow access from Render (`0.0.0.0/0` or Render outbound IPs).
4. Copy the connection string:
   ```
   mongodb+srv://<username>:<password>@<cluster>.mongodb.net/soundify?retryWrites=true&w=majority
   ```

---

## 3. Media Storage (Cloudinary)
1. Sign in to [Cloudinary](https://cloudinary.com/) and copy from **Settings / Dashboard**:
   - `CLOUDINARY_CLOUD_NAME`
   - `CLOUDINARY_API_KEY`
   - `CLOUDINARY_API_SECRET`
2. When these variables are set on Render, Soundify automatically uploads seeded audio/artwork and admin-uploaded audio/images directly to Cloudinary (`soundify/audio`, `soundify/covers`, `soundify/artists`, `soundify/albums`, `soundify/playlists`, `soundify/avatars`).

---

## 4. Backend Deployment (Render)
This repository includes a ready-to-use `render.yaml` blueprint:
1. Push this repository to GitHub.
2. In Render, click **New + -> Blueprint** (or **New Web Service**):
   - **Root Directory**: `server`
   - **Build Command**: `npm install --omit=dev`
   - **Start Command**: `npm start`
   - **Health Check Path**: `/api/health`
3. Set Environment Variables in Render:
   - `NODE_ENV=production`
   - `PORT=5000`
   - `MONGODB_URI=<your-atlas-connection-string>`
   - `JWT_SECRET=<strong-random-64-char-secret>`
   - `JWT_EXPIRES_IN=7d`
   - `CLIENT_URL=https://<your-vercel-app>.vercel.app`
   - `CLOUDINARY_CLOUD_NAME=<your-cloud-name>`
   - `CLOUDINARY_API_KEY=<your-api-key>`
   - `CLOUDINARY_API_SECRET=<your-api-secret>`
   - `GEMINI_API_KEY=<your-gemini-api-key>` (for Soundify AI DJ & Track Insights)
4. Deploy and verify `https://<your-render-service>.onrender.com/api/health` returns `{"status":"ok"}`.

---

## 5. Frontend Deployment (Vercel)
`client/vercel.json` is pre-configured with SPA rewrites (`/(.*) -> /index.html`).
1. In Vercel, import the GitHub repository and set **Root Directory** to `client`.
2. Framework Preset: **Vite** (`npm run build`, output `dist`).
3. Add Environment Variable:
   - `VITE_API_URL=https://<your-render-service>.onrender.com`
4. Deploy, then update `CLIENT_URL` in Render to match the exact Vercel production URL.

---

## 6. Post-Deployment Verification Checklist
- Open the live Vercel URL and confirm `GET /api/songs` loads seeded tracks.
- Register a new account and log in (`demo@soundify.app` / `Demo@123`, `admin@soundify.app` / `Admin@123`).
- Play a track, seek, adjust volume, and verify audio streams cleanly.
- Test Search, Playlist CRUD, Liked Songs, and Admin Studio uploads.
