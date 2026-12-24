const User = require('../models/User');
const Song = require('../models/Song');
const Artist = require('../models/Artist');
const Album = require('../models/Album');
const Playlist = require('../models/Playlist');
const ListeningHistory = require('../models/ListeningHistory');
const asyncHandler = require('../utils/asyncHandler');
const { uploadToCloudinary } = require('../config/cloudinary');

const getStats = asyncHandler(async (req, res) => {
  const [usersCount, songsCount, artistsCount, albumsCount, playlistsCount, songs, recentUsers] =
    await Promise.all([
      User.countDocuments(),
      Song.countDocuments(),
      Artist.countDocuments(),
      Album.countDocuments(),
      Playlist.countDocuments(),
      Song.find().select('plays genre likesCount'),
      User.find().sort('-createdAt').limit(8).select('name email role avatar createdAt'),
    ]);

  const totalPlays = songs.reduce((sum, s) => sum + (s.plays || 0), 0);
  const genreMap = {};
  for (const s of songs) {
    genreMap[s.genre] = (genreMap[s.genre] || 0) + 1;
  }

  res.json({
    success: true,
    stats: {
      usersCount,
      songsCount,
      artistsCount,
      albumsCount,
      playlistsCount,
      totalPlays,
      genreBreakdown: Object.entries(genreMap).map(([genre, count]) => ({ genre, count })),
      recentUsers,
    },
  });
});

const getUsers = asyncHandler(async (req, res) => {
  const users = await User.find()
    .sort('-createdAt')
    .select('name email role avatar bio likedSongs createdAt');
  res.json({ success: true, users });
});

const updateUserRole = asyncHandler(async (req, res) => {
  const { role } = req.body;
  if (!['user', 'admin'].includes(role)) {
    res.status(400);
    throw new Error('Role must be user or admin.');
  }
  const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true }).select(
    'name email role avatar createdAt'
  );
  if (!user) {
    res.status(404);
    throw new Error('User not found.');
  }
  res.json({ success: true, user });
});

const createSong = asyncHandler(async (req, res) => {
  const {
    title,
    artistId,
    albumId,
    duration = 180,
    genre,
    trackNumber = 1,
    releaseYear = 2026,
    accentColor = '#1DB954',
    isTrending = false,
    isFeatured = false,
    audioUrl: bodyAudioUrl,
    coverImage: bodyCoverImage,
  } = req.body;

  if (!title || !artistId || !albumId || !genre) {
    res.status(400);
    throw new Error('Title, artistId, albumId, and genre are required.');
  }

  const audioFile = req.files?.audio?.[0];
  const coverFile = req.files?.cover?.[0];

  let audioUrl = bodyAudioUrl;
  if (audioFile) {
    const cloudAudio = await uploadToCloudinary(audioFile.path, 'video', 'soundify/audio', true);
    audioUrl = cloudAudio || `/uploads/audio/${audioFile.filename}`;
  }

  if (!audioUrl) {
    res.status(400);
    throw new Error('Either an uploaded audio file or audioUrl is required.');
  }

  const album = await Album.findById(albumId);
  let coverImage = bodyCoverImage || album?.coverImage || '/uploads/images/playlist-default.svg';
  if (coverFile) {
    const cloudCover = await uploadToCloudinary(coverFile.path, 'image', 'soundify/covers', true);
    coverImage = cloudCover || `/uploads/images/${coverFile.filename}`;
  }

  const song = await Song.create({
    title: title.trim(),
    artist: artistId,
    album: albumId,
    duration: Math.max(1, Number(duration) || 180),
    audioUrl,
    coverImage,
    genre: genre.trim(),
    trackNumber: Number(trackNumber) || 1,
    releaseYear: Number(releaseYear) || 2026,
    accentColor,
    isTrending: isTrending === 'true' || isTrending === true,
    isFeatured: isFeatured === 'true' || isFeatured === true,
  });

  const populated = await Song.findById(song._id)
    .populate('artist', 'name image verified accentColor')
    .populate('album', 'title coverImage releaseYear accentColor');

  res.status(201).json({ success: true, song: populated });
});

const deleteSong = asyncHandler(async (req, res) => {
  const song = await Song.findById(req.params.id);
  if (!song) {
    res.status(404);
    throw new Error('Song not found.');
  }

  await song.deleteOne();
  await Promise.all([
    Playlist.updateMany({ songs: song._id }, { $pull: { songs: song._id } }),
    User.updateMany({ likedSongs: song._id }, { $pull: { likedSongs: song._id } }),
    ListeningHistory.deleteMany({ song: song._id }),
  ]);

  res.json({ success: true, message: 'Song deleted.' });
});

const createArtist = asyncHandler(async (req, res) => {
  const { name, bio = '', genres = 'Electronic', monthlyListeners = 100000, accentColor = '#1DB954', image: bodyImage } = req.body;
  if (!name || !name.trim()) {
    res.status(400);
    throw new Error('Artist name is required.');
  }

  let image = bodyImage || '/uploads/images/artist-1.svg';
  if (req.file) {
    const cloudImg = await uploadToCloudinary(req.file.path, 'image', 'soundify/artists', true);
    image = cloudImg || `/uploads/images/${req.file.filename}`;
  }

  const parsedGenres = Array.isArray(genres)
    ? genres
    : String(genres)
        .split(',')
        .map((g) => g.trim())
        .filter(Boolean);

  const artist = await Artist.create({
    name: name.trim(),
    bio: bio.trim(),
    genres: parsedGenres.length ? parsedGenres : ['Electronic'],
    monthlyListeners: Number(monthlyListeners) || 100000,
    accentColor,
    image,
    coverImage: image,
    verified: true,
  });

  res.status(201).json({ success: true, artist });
});

const deleteArtist = asyncHandler(async (req, res) => {
  const artist = await Artist.findById(req.params.id);
  if (!artist) {
    res.status(404);
    throw new Error('Artist not found.');
  }
  await Promise.all([
    Song.deleteMany({ artist: artist._id }),
    Album.deleteMany({ artist: artist._id }),
    artist.deleteOne(),
  ]);
  res.json({ success: true, message: 'Artist and associated catalog removed.' });
});

const createAlbum = asyncHandler(async (req, res) => {
  const {
    title,
    artistId,
    releaseYear = 2026,
    genre = 'Electronic',
    albumType = 'album',
    description = '',
    accentColor = '#1DB954',
    isNewRelease = true,
    coverImage: bodyCover,
  } = req.body;

  if (!title || !artistId) {
    res.status(400);
    throw new Error('Album title and artistId are required.');
  }

  let coverImage = bodyCover || '/uploads/images/album-1.svg';
  if (req.file) {
    const cloudCover = await uploadToCloudinary(req.file.path, 'image', 'soundify/albums', true);
    coverImage = cloudCover || `/uploads/images/${req.file.filename}`;
  }

  const album = await Album.create({
    title: title.trim(),
    artist: artistId,
    coverImage,
    releaseYear: Number(releaseYear) || 2026,
    genre: genre.trim(),
    albumType,
    description: description.trim(),
    accentColor,
    isNewRelease: isNewRelease === 'true' || isNewRelease === true,
  });

  const populated = await Album.findById(album._id).populate('artist', 'name image');
  res.status(201).json({ success: true, album: populated });
});

const deleteAlbum = asyncHandler(async (req, res) => {
  const album = await Album.findById(req.params.id);
  if (!album) {
    res.status(404);
    throw new Error('Album not found.');
  }
  await Promise.all([Song.deleteMany({ album: album._id }), album.deleteOne()]);
  res.json({ success: true, message: 'Album and its songs deleted.' });
});

module.exports = {
  getStats,
  getUsers,
  updateUserRole,
  createSong,
  deleteSong,
  createArtist,
  deleteArtist,
  createAlbum,
  deleteAlbum,
};
