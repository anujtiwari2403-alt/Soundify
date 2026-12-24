const GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models';
const DEFAULT_MODEL = 'gemini-flash-lite-latest';

function getGeminiApiKey() {
  return (process.env.GEMINI_API_KEY || '').trim();
}

function isGeminiConfigured() {
  return Boolean(getGeminiApiKey());
}

async function callGeminiJson(prompt, model = DEFAULT_MODEL) {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    const err = new Error('GEMINI_API_KEY is not configured on the server.');
    err.statusCode = 503;
    throw err;
  }

  const endpoint = `${GEMINI_BASE_URL}/${model}:generateContent`;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.7,
        responseMimeType: 'application/json',
      },
    }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const msg = data?.error?.message || `Gemini API returned status ${response.status}`;
    const err = new Error(msg);
    err.statusCode = response.status >= 400 && response.status < 600 ? response.status : 502;
    throw err;
  }

  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  if (!rawText) {
    throw new Error('Gemini API returned an empty response.');
  }

  try {
    return JSON.parse(rawText);
  } catch {
    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    throw new Error('Failed to parse structured JSON from Gemini response.');
  }
}

async function generateVibePlaylist(vibePrompt, catalogSongs) {
  const compactCatalog = catalogSongs.map((s) => ({
    id: String(s._id),
    title: s.title,
    artist: s.artist?.name || 'Unknown',
    genre: s.genre,
    album: s.album?.title || '',
  }));

  const prompt = [
    'You are Soundify AI DJ, an expert music curator.',
    `User mood/activity request: "${vibePrompt}"`,
    'Select 4 to 6 songs from the Soundify catalog below that best fit this request.',
    'Return ONLY valid JSON with this exact schema:',
    '{',
    '  "title": "Short catchy playlist title (3-5 words)",',
    '  "description": "One-sentence playlist description",',
    '  "djNote": "Friendly 1-2 sentence DJ intro explaining the sonic flow",',
    '  "picks": [{ "songId": "<exact id from catalog>", "reason": "<short 6-12 word reason>" }]',
    '}',
    `Catalog: ${JSON.stringify(compactCatalog)}`,
  ].join('\n');

  return callGeminiJson(prompt);
}

async function generateSongInsights(targetSong, catalogSongs) {
  const otherSongs = catalogSongs
    .filter((s) => String(s._id) !== String(targetSong._id))
    .map((s) => ({
      id: String(s._id),
      title: s.title,
      artist: s.artist?.name || 'Unknown',
      genre: s.genre,
    }));

  const prompt = [
    'You are Soundify AI Musicologist.',
    `Analyze this track: "${targetSong.title}" by ${targetSong.artist?.name || 'Artist'} (Genre: ${targetSong.genre}, Album: ${targetSong.album?.title || 'Single'}).`,
    'Also pick 3 complementary "Up Next" songIds from the catalog list below.',
    'Return ONLY valid JSON with this exact schema:',
    '{',
    '  "vibeTag": "2-3 word mood label",',
    '  "sonicSummary": "Concise 2-sentence description of the mood, instrumentation feel, and listening context",',
    '  "bestMoment": "Short phrase like Late-night coding or Sunset drive",',
    '  "recommendedIds": ["<id1>", "<id2>", "<id3>"]',
    '}',
    `Other catalog tracks: ${JSON.stringify(otherSongs)}`,
  ].join('\n');

  return callGeminiJson(prompt);
}

module.exports = {
  isGeminiConfigured,
  generateVibePlaylist,
  generateSongInsights,
};
