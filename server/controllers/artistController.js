const Artist = require('../models/Artist');
const Song = require('../models/Song');
const Album = require('../models/Album');
const asyncHandler = require('../utils/asyncHandler');

const getArtists = asyncHandler(async (req, res) => {
  const artists = await Artist.find().sort('-monthlyListeners');
  res.json({ success: true, count: artists.length, artists });
});

const getArtistById = asyncHandler(async (req, res) => {
  const artist = await Artist.findById(req.params.id);
  if (!artist) {
    res.status(404);
    throw new Error('Artist not found.');
  }

  const [songs, albums] = await Promise.all([
    Song.find({ artist: artist._id })
      .populate('artist', 'name image verified accentColor')
      .populate('album', 'title coverImage releaseYear accentColor')
      .sort('-plays'),
    Album.find({ artist: artist._id })
      .populate('artist', 'name image')
      .sort('-releaseYear'),
  ]);

  res.json({
    success: true,
    artist,
    songs,
    albums,
  });
});

module.exports = { getArtists, getArtistById };
