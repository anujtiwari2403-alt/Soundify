const Song = require('../models/Song');
const Artist = require('../models/Artist');
const Album = require('../models/Album');
const Playlist = require('../models/Playlist');
const ListeningHistory = require('../models/ListeningHistory');
const asyncHandler = require('../utils/asyncHandler');

const getSongs = asyncHandler(async (req, res) => {
  const { genre, trending, featured, limit = 50, sort = '-plays' } = req.query;
  const filter = {};
  if (genre && genre.toLowerCase() !== 'all') {
    filter.genre = new RegExp(`^${genre.trim()}$`, 'i');
  }
  if (trending === 'true') filter.isTrending = true;
  if (featured === 'true') filter.isFeatured = true;

  const songs = await Song.find(filter)
    .populate('artist', 'name image verified accentColor')
    .populate('album', 'title coverImage releaseYear accentColor')
    .sort(sort)
    .limit(Math.min(Number(limit) || 50, 100));

  res.json({ success: true, count: songs.length, songs });
});

const getSongById = asyncHandler(async (req, res) => {
  const song = await Song.findById(req.params.id)
    .populate('artist', 'name image bio genres monthlyListeners followersCount verified accentColor')
    .populate('album', 'title coverImage releaseYear genre accentColor');

  if (!song) {
    res.status(404);
    throw new Error('Song not found.');
  }

  res.json({ success: true, song });
});

const searchAll = asyncHandler(async (req, res) => {
  const q = (req.query.q || '').trim();
  const genreFilter = (req.query.genre || '').trim();

  if (!q && !genreFilter) {
    const genres = await Song.distinct('genre');
    return res.json({
      success: true,
      query: '',
      songs: [],
      artists: [],
      albums: [],
      playlists: [],
      genres,
      suggestions: [],
    });
  }

  const regex = q ? new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') : null;
  const genreRegex = genreFilter ? new RegExp(`^${genreFilter.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') : null;

  const songQuery = {};
  if (regex && genreRegex) {
    songQuery.$and = [{ genre: genreRegex }, { $or: [{ title: regex }, { genre: regex }] }];
  } else if (regex) {
    songQuery.$or = [{ title: regex }, { genre: regex }];
  } else if (genreRegex) {
    songQuery.genre = genreRegex;
  }

  const [matchingArtistsByName, allSongsByMatch, albums, playlists, allGenres] = await Promise.all([
    regex
      ? Artist.find({ $or: [{ name: regex }, { genres: regex }] }).limit(12)
      : Artist.find(genreRegex ? { genres: genreRegex } : {}).limit(12),
    Song.find(songQuery)
      .populate('artist', 'name image verified accentColor')
      .populate('album', 'title coverImage releaseYear accentColor')
      .sort('-plays')
      .limit(24),
    Album.find(
      regex
        ? { $or: [{ title: regex }, { genre: regex }] }
        : genreRegex
        ? { genre: genreRegex }
        : {}
    )
      .populate('artist', 'name image')
      .limit(12),
    Playlist.find(
      regex
        ? { isPublic: true, $or: [{ name: regex }, { description: regex }, { category: regex }] }
        : { isPublic: true, ...(genreRegex ? { category: genreRegex } : {}) }
    )
      .populate('owner', 'name')
      .limit(12),
    Song.distinct('genre'),
  ]);

  // Also include songs belonging to matched artists
  let songs = allSongsByMatch;
  if (matchingArtistsByName.length > 0 && regex) {
    const artistIds = matchingArtistsByName.map((a) => a._id);
    const artistSongs = await Song.find({ artist: { $in: artistIds } })
      .populate('artist', 'name image verified accentColor')
      .populate('album', 'title coverImage releaseYear accentColor')
      .sort('-plays')
      .limit(15);

    const seen = new Set(songs.map((s) => String(s._id)));
    for (const s of artistSongs) {
      if (!seen.has(String(s._id))) {
        songs.push(s);
        seen.add(String(s._id));
      }
    }
  }

  const matchedGenres = regex ? allGenres.filter((g) => regex.test(g)) : allGenres;
  const suggestions = [
    ...songs.slice(0, 4).map((s) => ({ type: 'song', label: s.title, sub: s.artist?.name, id: s._id })),
    ...matchingArtistsByName.slice(0, 3).map((a) => ({ type: 'artist', label: a.name, sub: 'Artist', id: a._id })),
    ...albums.slice(0, 2).map((al) => ({ type: 'album', label: al.title, sub: al.artist?.name, id: al._id })),
  ];

  res.json({
    success: true,
    query: q,
    songs,
    artists: matchingArtistsByName,
    albums,
    playlists,
    genres: matchedGenres,
    suggestions,
  });
});

const getRecommendations = asyncHandler(async (req, res) => {
  let preferredGenres = [];

  if (req.user) {
    const recent = await ListeningHistory.find({ user: req.user._id })
      .sort('-playedAt')
      .limit(10)
      .populate('song', 'genre');
    const historyGenres = recent.map((r) => r.song?.genre).filter(Boolean);
    preferredGenres = [...new Set(historyGenres)];
  }

  const query = preferredGenres.length > 0 ? { genre: { $in: preferredGenres } } : {};
  let recommended = await Song.find(query)
    .populate('artist', 'name image verified accentColor')
    .populate('album', 'title coverImage releaseYear accentColor')
    .sort('-likesCount -plays')
    .limit(12);

  if (recommended.length < 8) {
    const fallback = await Song.find({})
      .populate('artist', 'name image verified accentColor')
      .populate('album', 'title coverImage releaseYear accentColor')
      .sort('-plays')
      .limit(12);
    const seen = new Set(recommended.map((s) => String(s._id)));
    for (const s of fallback) {
      if (!seen.has(String(s._id))) recommended.push(s);
    }
  }

  res.json({ success: true, songs: recommended });
});

const incrementPlay = asyncHandler(async (req, res) => {
  const song = await Song.findByIdAndUpdate(
    req.params.id,
    { $inc: { plays: 1 } },
    { new: true }
  );
  if (!song) {
    res.status(404);
    throw new Error('Song not found.');
  }
  res.json({ success: true, plays: song.plays });
});

module.exports = {
  getSongs,
  getSongById,
  searchAll,
  getRecommendations,
  incrementPlay,
};
