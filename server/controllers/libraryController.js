const User = require('../models/User');
const Song = require('../models/Song');
const Artist = require('../models/Artist');
const Album = require('../models/Album');
const Playlist = require('../models/Playlist');
const asyncHandler = require('../utils/asyncHandler');

const getLibrary = asyncHandler(async (req, res) => {
  const [user, userPlaylists] = await Promise.all([
    User.findById(req.user._id)
      .populate({
        path: 'likedSongs',
        populate: [
          { path: 'artist', select: 'name image verified accentColor' },
          { path: 'album', select: 'title coverImage releaseYear accentColor' },
        ],
      })
      .populate({
        path: 'likedPlaylists',
        populate: { path: 'owner', select: 'name avatar' },
      })
      .populate({
        path: 'savedAlbums',
        populate: { path: 'artist', select: 'name image verified' },
      })
      .populate('followedArtists'),
    Playlist.find({ owner: req.user._id })
      .populate('owner', 'name avatar')
      .populate({
        path: 'songs',
        populate: [
          { path: 'artist', select: 'name image verified accentColor' },
          { path: 'album', select: 'title coverImage releaseYear accentColor' },
        ],
      })
      .sort('-createdAt'),
  ]);

  res.json({
    success: true,
    likedSongs: (user?.likedSongs || []).reverse(),
    likedPlaylists: user?.likedPlaylists || [],
    savedAlbums: user?.savedAlbums || [],
    followedArtists: user?.followedArtists || [],
    userPlaylists,
  });
});

const likeSong = asyncHandler(async (req, res) => {
  const song = await Song.findById(req.params.songId);
  if (!song) {
    res.status(404);
    throw new Error('Song not found.');
  }

  const user = await User.findById(req.user._id);
  const exists = user.likedSongs.some((id) => String(id) === String(song._id));
  if (!exists) {
    user.likedSongs.push(song._id);
    song.likesCount += 1;
    await Promise.all([user.save(), song.save()]);
  }

  res.json({ success: true, likedSongs: user.likedSongs, likesCount: song.likesCount });
});

const unlikeSong = asyncHandler(async (req, res) => {
  const song = await Song.findById(req.params.songId);
  if (!song) {
    res.status(404);
    throw new Error('Song not found.');
  }

  const user = await User.findById(req.user._id);
  const exists = user.likedSongs.some((id) => String(id) === String(song._id));
  if (exists) {
    user.likedSongs = user.likedSongs.filter((id) => String(id) !== String(song._id));
    song.likesCount = Math.max(0, song.likesCount - 1);
    await Promise.all([user.save(), song.save()]);
  }

  res.json({ success: true, likedSongs: user.likedSongs, likesCount: song.likesCount });
});

const followArtist = asyncHandler(async (req, res) => {
  const artist = await Artist.findById(req.params.artistId);
  if (!artist) {
    res.status(404);
    throw new Error('Artist not found.');
  }

  const user = await User.findById(req.user._id);
  const exists = user.followedArtists.some((id) => String(id) === String(artist._id));
  if (!exists) {
    user.followedArtists.push(artist._id);
    artist.followersCount += 1;
    await Promise.all([user.save(), artist.save()]);
  }

  res.json({ success: true, followedArtists: user.followedArtists, followersCount: artist.followersCount });
});

const unfollowArtist = asyncHandler(async (req, res) => {
  const artist = await Artist.findById(req.params.artistId);
  if (!artist) {
    res.status(404);
    throw new Error('Artist not found.');
  }

  const user = await User.findById(req.user._id);
  const exists = user.followedArtists.some((id) => String(id) === String(artist._id));
  if (exists) {
    user.followedArtists = user.followedArtists.filter((id) => String(id) !== String(artist._id));
    artist.followersCount = Math.max(0, artist.followersCount - 1);
    await Promise.all([user.save(), artist.save()]);
  }

  res.json({ success: true, followedArtists: user.followedArtists, followersCount: artist.followersCount });
});

const saveAlbum = asyncHandler(async (req, res) => {
  const album = await Album.findById(req.params.albumId);
  if (!album) {
    res.status(404);
    throw new Error('Album not found.');
  }

  const user = await User.findById(req.user._id);
  const exists = user.savedAlbums.some((id) => String(id) === String(album._id));
  if (!exists) {
    user.savedAlbums.push(album._id);
    await user.save();
  }

  res.json({ success: true, savedAlbums: user.savedAlbums });
});

const unsaveAlbum = asyncHandler(async (req, res) => {
  const album = await Album.findById(req.params.albumId);
  if (!album) {
    res.status(404);
    throw new Error('Album not found.');
  }

  const user = await User.findById(req.user._id);
  user.savedAlbums = user.savedAlbums.filter((id) => String(id) !== String(album._id));
  await user.save();

  res.json({ success: true, savedAlbums: user.savedAlbums });
});

module.exports = {
  getLibrary,
  likeSong,
  unlikeSong,
  followArtist,
  unfollowArtist,
  saveAlbum,
  unsaveAlbum,
};
