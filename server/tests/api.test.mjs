import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
require('dotenv').config({ path: new URL('../.env', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1') });

const { connectDB, disconnectDB } = require('../config/db');
const { seedDatabaseIfEmpty } = require('../services/seedService');
const { app } = require('../server');

async function runTests() {
  await connectDB();
  await seedDatabaseIfEmpty(false);

  const server = app.listen(0);
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  async function req(path, options = {}) {
    const res = await fetch(`${baseUrl}${path}`, options);
    const body = await res.json().catch(() => ({}));
    return { status: res.status, headers: res.headers, body };
  }

  try {
    // 1. Health check
    const health = await req('/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.body.status, 'ok');
    console.log('✓ Health check passed');

    // 2. Register new user
    const uniqueEmail = `test_${Date.now()}@soundify.app`;
    const reg = await req('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Test Listener', email: uniqueEmail, password: 'Password123!' }),
    });
    assert.equal(reg.status, 201);
    assert.ok(reg.body.token);
    const userToken = reg.body.token;
    console.log('✓ User registration passed');

    // 3. Login + /me
    const login = await req('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: uniqueEmail, password: 'Password123!' }),
    });
    assert.equal(login.status, 200);
    const me = await req('/api/auth/me', {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    assert.equal(me.status, 200);
    assert.equal(me.body.user.email, uniqueEmail);
    console.log('✓ Login & /api/auth/me passed');

    // 4. Songs, Artists, Albums, Search
    const songsRes = await req('/api/songs');
    assert.equal(songsRes.status, 200);
    assert.ok(songsRes.body.songs.length >= 16);
    const firstSong = songsRes.body.songs[0];

    const audioCheck = await fetch(`${baseUrl}${firstSong.audioUrl}`, {
      headers: { Range: 'bytes=0-1023' },
    });
    assert.ok(audioCheck.status === 200 || audioCheck.status === 206);
    const audioBuf = await audioCheck.arrayBuffer();
    assert.ok(audioBuf.byteLength > 44);
    console.log('✓ Audio streaming & Range request passed');

    const searchRes = await req('/api/songs/search?q=Midnight');
    assert.equal(searchRes.status, 200);
    assert.ok(searchRes.body.songs.length > 0);
    console.log('✓ Multi-entity search passed');

    const artistsRes = await req('/api/artists');
    assert.equal(artistsRes.status, 200);
    assert.ok(artistsRes.body.artists.length >= 6);

    const albumsRes = await req('/api/albums');
    assert.equal(albumsRes.status, 200);
    assert.ok(albumsRes.body.albums.length >= 8);
    console.log('✓ Artists & Albums endpoints passed');

    // 5. Playlist CRUD
    const createPl = await req('/api/playlists', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userToken}`,
      },
      body: JSON.stringify({ name: 'Integration Test Mix', description: 'Testing CRUD', isPublic: true }),
    });
    assert.equal(createPl.status, 201);
    const playlistId = createPl.body.playlist._id;

    const addSong = await req(`/api/playlists/${playlistId}/songs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userToken}`,
      },
      body: JSON.stringify({ songId: firstSong._id }),
    });
    assert.equal(addSong.status, 200);
    assert.equal(addSong.body.playlist.songs.length, 1);

    const renamePl = await req(`/api/playlists/${playlistId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userToken}`,
      },
      body: JSON.stringify({ name: 'Renamed Test Mix' }),
    });
    assert.equal(renamePl.status, 200);
    assert.equal(renamePl.body.playlist.name, 'Renamed Test Mix');

    const delSong = await req(`/api/playlists/${playlistId}/songs/${firstSong._id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${userToken}` },
    });
    assert.equal(delSong.status, 200);
    assert.equal(delSong.body.playlist.songs.length, 0);

    const delPl = await req(`/api/playlists/${playlistId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${userToken}` },
    });
    assert.equal(delPl.status, 200);
    console.log('✓ Playlist CRUD passed');

    // 6. Library Like/Unlike & Listening History
    const likeRes = await req(`/api/library/like/${firstSong._id}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userToken}` },
    });
    assert.equal(likeRes.status, 200);
    assert.ok(likeRes.body.likedSongs.includes(firstSong._id));

    const libRes = await req('/api/library', {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    assert.equal(libRes.status, 200);
    assert.equal(libRes.body.likedSongs.length, 1);

    const histPost = await req('/api/history', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userToken}`,
      },
      body: JSON.stringify({ songId: firstSong._id, durationPlayed: 20 }),
    });
    assert.equal(histPost.status, 201);

    const histGet = await req('/api/history', {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    assert.equal(histGet.status, 200);
    assert.ok(histGet.body.recentSongs.length >= 1);
    console.log('✓ Library & Listening History passed');

    // 7. Admin RBAC protection & Admin Stats
    const forbiddenAdmin = await req('/api/admin/stats', {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    assert.equal(forbiddenAdmin.status, 403);

    const adminLogin = await req('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@soundify.app', password: 'Admin@123' }),
    });
    assert.equal(adminLogin.status, 200);
    const adminToken = adminLogin.body.token;

    const adminStats = await req('/api/admin/stats', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(adminStats.status, 200);
    assert.ok(adminStats.body.stats.songsCount >= 16);
    console.log('✓ Admin RBAC & Platform Stats passed');

    // 8. Gemini AI integration endpoints
    const aiStatus = await req('/api/ai/status');
    assert.equal(aiStatus.status, 200);
    assert.equal(aiStatus.body.enabled, true);
    assert.equal(aiStatus.body.provider, 'Google Gemini');

    const aiCurate = await req('/api/ai/curate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: 'Late night synthwave coding drive' }),
    });
    assert.equal(aiCurate.status, 200);
    assert.ok(aiCurate.body.curation?.title);
    assert.ok(aiCurate.body.curation?.songs?.length > 0);

    const aiInsights = await req('/api/ai/insights', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ songId: firstSong._id }),
    });
    assert.equal(aiInsights.status, 200);
    assert.equal(aiInsights.body.insights?.songId, firstSong._id);
    assert.ok(aiInsights.body.insights?.sonicSummary);
    console.log('✓ Live Gemini AI DJ & Track Insights passed');

    console.log('\nALL API INTEGRATION TESTS PASSED!');
  } finally {
    server.close();
    await disconnectDB();
  }
}

runTests().catch((err) => {
  console.error('API test failure:', err);
  process.exit(1);
});
