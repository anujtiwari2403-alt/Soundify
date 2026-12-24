# Soundify — Full-Stack Music Streaming Platform

Soundify is a production-quality, Spotify-inspired full-stack music streaming application built with React, TypeScript, Tailwind CSS, Framer Motion, Zustand, Node.js, Express, and MongoDB/Mongoose.

## Key Features
- **Spotify-Inspired Dark UI**: 3-column layout (Left Navigation & Library Sidebar, Center Browse Feed with dynamic album-art gradients, Right Now Playing & Queue Sidebar) + persistent Bottom Player + expandable Mobile Player.
- **Real HTML5 Audio Playback**: Play/pause, seek bar with Range-supported audio streaming, volume/mute, shuffle, repeat (off/all/one), queue management, keyboard shortcuts (`Space`, `Shift+Left/Right`, `M`, `S`, `R`), and state persistence across navigation.
- **Complete Auth & Profiles**: JWT authentication, bcrypt password hashing, protected routes, profile & avatar editing, and demo listener/admin accounts.
- **Live Search & Discovery**: Instant debounced search across songs, artists, albums, playlists, and genres with live suggestions and persistent search history.
- **Playlists & Library**: Full playlist CRUD (create, rename, edit description/cover/visibility, add/remove tracks, delete), Liked Songs, Followed Artists, Saved Albums, and Recently Played tracking.
- **Admin Studio**: Role-protected admin dashboard with platform analytics, audio/artwork uploads (local `/uploads` or optional Cloudinary), artist/album/song management, and user role controls.

## Quick Start

1. **Install dependencies**:
   ```bash
   npm install --prefix server
   npm install --prefix client
   npm install
   ```

2. **Environment**:
   Copy `server/.env.example` to `server/.env` and customize `JWT_SECRET` and `MONGO_URI` (in development, if local MongoDB is not running on port 27017, Soundify automatically boots an embedded MongoDB instance and seeds 16 synthesized musical tracks, 6 artists, 8 albums, and 5 playlists).

3. **Run development servers**:
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:5000`

4. **Demo Credentials**:
   - Listener: `demo@soundify.app` / `Demo@123`
   - Admin: `admin@soundify.app` / `Admin@123`

5. **Run Verification**:
   ```bash
   npm run build
   npm run test:api
   ```
