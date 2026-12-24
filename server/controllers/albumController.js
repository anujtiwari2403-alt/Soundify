const Album = require('../models/Album');
const Song = require('../models/Song');
const asyncHandler = require('../utils/asyncHandler');

const getAlbums = asyncHandler(async (req, res) => {
  const { newReleases, genre } = req.query;
  const filter = {};
  if (newReleases === 'true') filter.isNewRelease = true;
  if (genre) filter.genre = new RegExp(`^${genre.trim()}$`, 'i');

  const albums = await Album.find(filter)
    .populate('artist', 'name image verified accentColor')
    .sort('-releaseYear -createdAt');

  res.json({ success: true, count: albums.length, albums });
});

const getAlbumById = asyncHandler(async (req, res) => {
  const album = await Album.findById(req.params.id).populate(
    'artist',
    'name image verified accentColor'
  );
  if (!album) {
    res.status(404);
    throw new Error('Album not found.');
  }

  const songs = await Song.find({ album: album._id })
    .populate('artist', 'name image verified accentColor')
    .populate('album', 'title coverImage releaseYear accentColor')
    .sort('trackNumber createdAt');

  res.json({ success: true, album, songs });
});

module.exports = { getAlbums, getAlbumById };
