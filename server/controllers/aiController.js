const Song = require('../models/Song');
const asyncHandler = require('../utils/asyncHandler');
const {
  isGeminiConfigured,
  generateVibePlaylist,
  generateSongInsights,
} = require('../services/geminiService');

const getAiStatus = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    enabled: isGeminiConfigured(),
    provider: 'Google Gemini',
  });
});

const curatePlaylist = asyncHandler(async (req, res) => {
  const vibe = (req.body.prompt || '').trim();
  if (!vibe || vibe.length < 2) {
    res.status(400);
    throw new Error('Please describe a mood, genre, or activity (at least 2 characters).');
  }

  const catalog = await Song.find({})
    .populate('artist', 'name image verified accentColor')
    .populate('album', 'title coverImage releaseYear accentColor')
    .sort('-plays')
    .limit(40);

  if (catalog.length === 0) {
    res.status(404);
    throw new Error('No songs available in catalog to curate.');
  }

  const aiResult = await generateVibePlaylist(vibe, catalog);
  const songMap = new Map(catalog.map((s) => [String(s._id), s]));

  const picks = [];
  const seen = new Set();
  for (const item of aiResult.picks || []) {
    const song = songMap.get(String(item.songId));
    if (song && !seen.has(String(song._id))) {
      seen.add(String(song._id));
      picks.push({ song, reason: item.reason || 'Matches your vibe' });
    }
  }

  // Fallback safeguard if model returned fewer than 3 valid IDs
  if (picks.length === 0) {
    for (const song of catalog.slice(0, 4)) {
      picks.push({ song, reason: 'Featured Soundify selection' });
    }
  }

  res.json({
    success: true,
    curation: {
      title: aiResult.title || 'Soundify AI Mix',
      description: aiResult.description || `Curated for "${vibe}"`,
      djNote: aiResult.djNote || 'Handpicked tracks tuned to your current vibe.',
      songs: picks.map((p) => p.song),
      reasons: Object.fromEntries(picks.map((p) => [String(p.song._id), p.reason])),
    },
  });
});

const getSongInsights = asyncHandler(async (req, res) => {
  const { songId } = req.body;
  if (!songId) {
    res.status(400);
    throw new Error('songId is required.');
  }

  const targetSong = await Song.findById(songId)
    .populate('artist', 'name image verified accentColor')
    .populate('album', 'title coverImage releaseYear accentColor');

  if (!targetSong) {
    res.status(404);
    throw new Error('Song not found.');
  }

  const catalog = await Song.find({})
    .populate('artist', 'name image verified accentColor')
    .populate('album', 'title coverImage releaseYear accentColor')
    .sort('-plays')
    .limit(30);

  const aiResult = await generateSongInsights(targetSong, catalog);
  const songMap = new Map(catalog.map((s) => [String(s._id), s]));

  const recommendedSongs = (aiResult.recommendedIds || [])
    .map((id) => songMap.get(String(id)))
    .filter(Boolean)
    .slice(0, 3);

  res.json({
    success: true,
    insights: {
      songId: String(targetSong._id),
      vibeTag: aiResult.vibeTag || targetSong.genre,
      sonicSummary: aiResult.sonicSummary || '',
      bestMoment: aiResult.bestMoment || 'Anytime listening',
      recommendedSongs,
    },
  });
});

module.exports = { getAiStatus, curatePlaylist, getSongInsights };
