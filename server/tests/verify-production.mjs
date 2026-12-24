import assert from 'node:assert/strict';

function getArg(name) {
  const idx = process.argv.indexOf(name);
  return idx !== -1 && process.argv[idx + 1] ? process.argv[idx + 1].replace(/\/+$/, '') : '';
}

const apiUrl = getArg('--api') || (process.env.API_URL || '').replace(/\/+$/, '');
const clientUrl = getArg('--client') || (process.env.CLIENT_URL || '').replace(/\/+$/, '');

if (!apiUrl || !clientUrl) {
  console.error('Usage: node server/tests/verify-production.mjs --api https://<render-url> --client https://<vercel-url>');
  process.exit(1);
}

async function req(path, options = {}) {
  const headers = {
    Origin: clientUrl,
    ...(options.headers || {}),
  };
  const res = await fetch(`${apiUrl}${path}`, { ...options, headers });
  const body = await res.json().catch(() => ({}));
  return { status: res.status, headers: res.headers, body };
}

async function main() {
  console.log(`Verifying Soundify Production:\n  Frontend: ${clientUrl}\n  Backend:  ${apiUrl}\n`);

  // 1. Frontend SPA accessibility (including client-side route)
  const frontHome = await fetch(clientUrl);
  assert.equal(frontHome.status, 200, 'Frontend root must return 200');
  const frontAiDj = await fetch(`${clientUrl}/ai-dj`);
  assert.equal(frontAiDj.status, 200, 'Frontend SPA route /ai-dj must rewrite to index.html (200)');
  console.log('✓ Frontend & SPA routing live');

  // 2. Backend Health & CORS
  const health = await req('/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.body.status, 'ok');
  const allowOrigin = health.headers.get('access-control-allow-origin');
  assert.ok(allowOrigin === clientUrl || allowOrigin === '*', `CORS must allow ${clientUrl}, got ${allowOrigin}`);
  console.log('✓ Backend /api/health & CORS verified');

  // 3. Database Catalog & Audio Streaming
  const songsRes = await req('/api/songs');
  assert.equal(songsRes.status, 200);
  assert.ok(songsRes.body.songs?.length >= 1, 'Database must have seeded songs');
  const firstSong = songsRes.body.songs[0];

  const resolvedAudioUrl = /^https?:\/\//i.test(firstSong.audioUrl)
    ? firstSong.audioUrl
    : `${apiUrl}${firstSong.audioUrl}`;
  const audioRes = await fetch(resolvedAudioUrl, { headers: { Range: 'bytes=0-1023' } });
  assert.ok(audioRes.status === 200 || audioRes.status === 206, `Audio URL returned ${audioRes.status}`);
  const audioBytes = await audioRes.arrayBuffer();
  assert.ok(audioBytes.byteLength > 44, 'Audio stream must contain playable bytes');
  console.log(`✓ MongoDB Atlas catalog & audio streaming verified (${resolvedAudioUrl})`);

  // 4. Authentication & Playlist Persistence
  const email = `prod_verify_${Date.now()}@soundify.app`;
  const reg = await req('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Prod Verifier', email, password: 'Verify@12345' }),
  });
  assert.equal(reg.status, 201);
  const token = reg.body.token;

  const login = await req('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'Verify@12345' }),
  });
  assert.equal(login.status, 200);

  const createPl = await req('/api/playlists', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ name: 'Prod Smoke Mix', songs: [firstSong._id] }),
  });
  assert.equal(createPl.status, 201);
  const plId = createPl.body.playlist._id;

  const getPl = await req(`/api/playlists/${plId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(getPl.status, 200);
  assert.equal(getPl.body.playlist.songs.length, 1);

  const delPl = await req(`/api/playlists/${plId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(delPl.status, 200);
  console.log('✓ Auth & MongoDB Atlas playlist persistence verified');

  // 5. Gemini AI DJ & Track Insights
  const aiStatus = await req('/api/ai/status');
  assert.equal(aiStatus.status, 200);
  assert.equal(aiStatus.body.enabled, true, 'GEMINI_API_KEY must be active on Render');

  const aiCurate = await req('/api/ai/curate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt: 'Midnight synthwave drive' }),
  });
  assert.equal(aiCurate.status, 200);
  assert.ok(aiCurate.body.curation?.songs?.length > 0);

  const aiInsights = await req('/api/ai/insights', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ songId: firstSong._id }),
  });
  assert.equal(aiInsights.status, 200);
  assert.ok(aiInsights.body.insights?.sonicSummary);
  console.log('✓ Live Gemini AI DJ & playlist generation verified');

  console.log('\nALL PRODUCTION DEPLOYMENT CHECKS PASSED!');
}

main().catch((err) => {
  console.error('\nProduction verification failed:', err.message);
  process.exit(1);
});
