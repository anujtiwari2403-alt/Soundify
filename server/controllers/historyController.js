const ListeningHistory = require('../models/ListeningHistory');
const Song = require('../models/Song');
const asyncHandler = require('../utils/asyncHandler');

const getHistory = asyncHandler(async (req, res) => {
  const entries = await ListeningHistory.find({ user: req.user._id })
    .sort('-playedAt')
    .limit(50)
    .populate({
      path: 'song',
      populate: [
        { path: 'artist', select: 'name image verified accentColor' },
        { path: 'album', select: 'title coverImage releaseYear accentColor' },
      ],
    })
    .populate({
      path: 'album',
      populate: { path: 'artist', select: 'name image verified' },
    });

  // Deduplicate songs & albums in recency order
  const recentSongs = [];
  const seenSongs = new Set();
  const recentAlbums = [];
  const seenAlbums = new Set();

  for (const entry of entries) {
    if (entry.song && !seenSongs.has(String(entry.song._id))) {
      seenSongs.add(String(entry.song._id));
      recentSongs.push({
        ...entry.song.toObject(),
        playedAt: entry.playedAt,
      });
    }
    if (entry.album && !seenAlbums.has(String(entry.album._id))) {
      seenAlbums.add(String(entry.album._id));
      recentAlbums.push({
        ...entry.album.toObject(),
        playedAt: entry.playedAt,
      });
    }
  }

  res.json({
    success: true,
    recentSongs: recentSongs.slice(0, 25),
    recentAlbums: recentAlbums.slice(0, 12),
    history: entries,
  });
});

const recordPlay = asyncHandler(async (req, res) => {
  const { songId, durationPlayed = 0 } = req.body;
  if (!songId) {
    res.status(400);
    throw new Error('songId is required.');
  }

  const song = await Song.findById(songId);
  if (!song) {
    res.status(404);
    throw new Error('Song not found.');
  }

  song.plays += 1;
  await song.save();

  const entry = await ListeningHistory.create({
    user: req.user._id,
    song: song._id,
    album: song.album,
    durationPlayed,
    playedAt: new Date(),
  });

  res.status(201).json({ success: true, entry, plays: song.plays });
});

module.exports = { getHistory, recordPlay };
