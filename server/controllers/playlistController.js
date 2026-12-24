const Playlist = require('../models/Playlist');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const { uploadToCloudinary } = require('../config/cloudinary');

const createPlaylist = asyncHandler(async (req, res) => {
  const { name, description = '', isPublic = true, category = 'Personal', songs = [] } = req.body;
  if (!name || !name.trim()) {
    res.status(400);
    throw new Error('Playlist name is required.');
  }

  let coverImage = '/uploads/images/playlist-default.svg';
  if (req.file) {
    const cloudUrl = await uploadToCloudinary(req.file.path, 'image', 'soundify/playlists', true);
    coverImage = cloudUrl || `/uploads/images/${req.file.filename}`;
  } else if (req.body.coverImage) {
    coverImage = req.body.coverImage;
  }

  const playlist = await Playlist.create({
    name: name.trim(),
    description: description.trim(),
    isPublic: isPublic === 'false' ? false : Boolean(isPublic),
    category: category.trim(),
    coverImage,
    owner: req.user._id,
    songs: Array.isArray(songs) ? songs : [],
  });

  const populated = await Playlist.findById(playlist._id)
    .populate('owner', 'name avatar')
    .populate({
      path: 'songs',
      populate: [
        { path: 'artist', select: 'name image verified accentColor' },
        { path: 'album', select: 'title coverImage releaseYear accentColor' },
      ],
    });

  res.status(201).json({ success: true, playlist: populated });
});

const getPlaylists = asyncHandler(async (req, res) => {
  const { featured, mine } = req.query;
  const query = {};

  if (mine === 'true' && req.user) {
    query.owner = req.user._id;
  } else if (req.user) {
    query.$or = [{ isPublic: true }, { owner: req.user._id }];
  } else {
    query.isPublic = true;
  }

  if (featured === 'true') {
    query.isFeatured = true;
  }

  const playlists = await Playlist.find(query)
    .populate('owner', 'name avatar')
    .populate({
      path: 'songs',
      populate: [
        { path: 'artist', select: 'name image verified accentColor' },
        { path: 'album', select: 'title coverImage releaseYear accentColor' },
      ],
    })
    .sort('-isFeatured -createdAt');

  res.json({ success: true, count: playlists.length, playlists });
});

const getPlaylistById = asyncHandler(async (req, res) => {
  const playlist = await Playlist.findById(req.params.id)
    .populate('owner', 'name avatar')
    .populate({
      path: 'songs',
      populate: [
        { path: 'artist', select: 'name image verified accentColor' },
        { path: 'album', select: 'title coverImage releaseYear accentColor' },
      ],
    });

  if (!playlist) {
    res.status(404);
    throw new Error('Playlist not found.');
  }

  const isOwner = req.user && String(playlist.owner?._id) === String(req.user._id);
  if (!playlist.isPublic && !isOwner && req.user?.role !== 'admin') {
    res.status(403);
    throw new Error('This playlist is private.');
  }

  res.json({ success: true, playlist });
});

const updatePlaylist = asyncHandler(async (req, res) => {
  const playlist = await Playlist.findById(req.params.id);
  if (!playlist) {
    res.status(404);
    throw new Error('Playlist not found.');
  }

  const isOwner = String(playlist.owner) === String(req.user._id);
  if (!isOwner && req.user.role !== 'admin') {
    res.status(403);
    throw new Error('You can only edit playlists you own.');
  }

  const { name, description, isPublic, songs, coverImage } = req.body;
  if (typeof name === 'string' && name.trim()) playlist.name = name.trim();
  if (typeof description === 'string') playlist.description = description.trim();
  if (isPublic !== undefined) {
    playlist.isPublic = isPublic === 'false' ? false : Boolean(isPublic);
  }
  if (Array.isArray(songs)) {
    playlist.songs = songs;
  }
  if (req.file) {
    const cloudUrl = await uploadToCloudinary(req.file.path, 'image', 'soundify/playlists', true);
    playlist.coverImage = cloudUrl || `/uploads/images/${req.file.filename}`;
  } else if (typeof coverImage === 'string' && coverImage.trim()) {
    playlist.coverImage = coverImage.trim();
  }

  await playlist.save();

  const updated = await Playlist.findById(playlist._id)
    .populate('owner', 'name avatar')
    .populate({
      path: 'songs',
      populate: [
        { path: 'artist', select: 'name image verified accentColor' },
        { path: 'album', select: 'title coverImage releaseYear accentColor' },
      ],
    });

  res.json({ success: true, playlist: updated });
});

const deletePlaylist = asyncHandler(async (req, res) => {
  const playlist = await Playlist.findById(req.params.id);
  if (!playlist) {
    res.status(404);
    throw new Error('Playlist not found.');
  }

  const isOwner = String(playlist.owner) === String(req.user._id);
  if (!isOwner && req.user.role !== 'admin') {
    res.status(403);
    throw new Error('You can only delete playlists you own.');
  }

  await playlist.deleteOne();
  await User.updateMany(
    { likedPlaylists: playlist._id },
    { $pull: { likedPlaylists: playlist._id } }
  );

  res.json({ success: true, message: 'Playlist deleted.' });
});

const addSongToPlaylist = asyncHandler(async (req, res) => {
  const { songId } = req.body;
  if (!songId) {
    res.status(400);
    throw new Error('songId is required.');
  }

  const playlist = await Playlist.findById(req.params.id);
  if (!playlist) {
    res.status(404);
    throw new Error('Playlist not found.');
  }

  if (String(playlist.owner) !== String(req.user._id) && req.user.role !== 'admin') {
    res.status(403);
    throw new Error('You can only modify playlists you own.');
  }

  const alreadyIn = playlist.songs.some((id) => String(id) === String(songId));
  if (!alreadyIn) {
    playlist.songs.push(songId);
    await playlist.save();
  }

  const updated = await Playlist.findById(playlist._id)
    .populate('owner', 'name avatar')
    .populate({
      path: 'songs',
      populate: [
        { path: 'artist', select: 'name image verified accentColor' },
        { path: 'album', select: 'title coverImage releaseYear accentColor' },
      ],
    });

  res.json({ success: true, playlist: updated });
});

const removeSongFromPlaylist = asyncHandler(async (req, res) => {
  const playlist = await Playlist.findById(req.params.id);
  if (!playlist) {
    res.status(404);
    throw new Error('Playlist not found.');
  }

  if (String(playlist.owner) !== String(req.user._id) && req.user.role !== 'admin') {
    res.status(403);
    throw new Error('You can only modify playlists you own.');
  }

  playlist.songs = playlist.songs.filter(
    (id) => String(id) !== String(req.params.songId)
  );
  await playlist.save();

  const updated = await Playlist.findById(playlist._id)
    .populate('owner', 'name avatar')
    .populate({
      path: 'songs',
      populate: [
        { path: 'artist', select: 'name image verified accentColor' },
        { path: 'album', select: 'title coverImage releaseYear accentColor' },
      ],
    });

  res.json({ success: true, playlist: updated });
});

const likePlaylist = asyncHandler(async (req, res) => {
  const playlist = await Playlist.findById(req.params.id);
  if (!playlist) {
    res.status(404);
    throw new Error('Playlist not found.');
  }

  const user = await User.findById(req.user._id);
  const exists = user.likedPlaylists.some((id) => String(id) === String(playlist._id));
  if (!exists) {
    user.likedPlaylists.push(playlist._id);
    playlist.likesCount += 1;
    await Promise.all([user.save(), playlist.save()]);
  }

  res.json({ success: true, likedPlaylists: user.likedPlaylists, likesCount: playlist.likesCount });
});

const unlikePlaylist = asyncHandler(async (req, res) => {
  const playlist = await Playlist.findById(req.params.id);
  if (!playlist) {
    res.status(404);
    throw new Error('Playlist not found.');
  }

  const user = await User.findById(req.user._id);
  const exists = user.likedPlaylists.some((id) => String(id) === String(playlist._id));
  if (exists) {
    user.likedPlaylists = user.likedPlaylists.filter((id) => String(id) !== String(playlist._id));
    playlist.likesCount = Math.max(0, playlist.likesCount - 1);
    await Promise.all([user.save(), playlist.save()]);
  }

  res.json({ success: true, likedPlaylists: user.likedPlaylists, likesCount: playlist.likesCount });
});

module.exports = {
  createPlaylist,
  getPlaylists,
  getPlaylistById,
  updatePlaylist,
  deletePlaylist,
  addSongToPlaylist,
  removeSongFromPlaylist,
  likePlaylist,
  unlikePlaylist,
};
