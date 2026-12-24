const User = require('../models/User');
const { signToken } = require('../utils/jwt');
const asyncHandler = require('../utils/asyncHandler');
const { uploadToCloudinary } = require('../config/cloudinary');

function sanitizeUser(user) {
  return {
    _id: user._id,
    id: user._id,
    name: user.name,
    email: user.email,
    avatar: user.avatar,
    bio: user.bio,
    role: user.role,
    likedSongs: user.likedSongs || [],
    likedPlaylists: user.likedPlaylists || [],
    savedAlbums: user.savedAlbums || [],
    followedArtists: user.followedArtists || [],
    searchHistory: user.searchHistory || [],
    createdAt: user.createdAt,
  };
}

const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    res.status(400);
    throw new Error('Name, email, and password are required.');
  }
  if (password.length < 6) {
    res.status(400);
    throw new Error('Password must be at least 6 characters.');
  }

  const normalizedEmail = email.toLowerCase().trim();
  const exists = await User.findOne({ email: normalizedEmail });
  if (exists) {
    res.status(409);
    throw new Error('An account with this email already exists.');
  }

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password,
    role: 'user',
  });

  const token = signToken({ id: user._id, role: user.role });

  res.status(201).json({
    success: true,
    token,
    user: sanitizeUser(user),
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    res.status(400);
    throw new Error('Email and password are required.');
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
  if (!user) {
    res.status(401);
    throw new Error('Invalid email or password.');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    res.status(401);
    throw new Error('Invalid email or password.');
  }

  const token = signToken({ id: user._id, role: user.role });
  res.json({
    success: true,
    token,
    user: sanitizeUser(user),
  });
});

const getMe = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    user: sanitizeUser(req.user),
  });
});

const updateProfile = asyncHandler(async (req, res) => {
  const { name, bio, avatar } = req.body;
  const user = await User.findById(req.user._id);
  if (!user) {
    res.status(404);
    throw new Error('User not found.');
  }

  if (typeof name === 'string' && name.trim().length >= 2) {
    user.name = name.trim();
  }
  if (typeof bio === 'string') {
    user.bio = bio.trim().slice(0, 240);
  }
  if (req.file) {
    const cloudUrl = await uploadToCloudinary(req.file.path, 'image', 'soundify/avatars', true);
    user.avatar = cloudUrl || `/uploads/images/${req.file.filename}`;
  } else if (typeof avatar === 'string' && avatar.trim()) {
    user.avatar = avatar.trim();
  }

  await user.save();
  res.json({
    success: true,
    user: sanitizeUser(user),
  });
});

const addSearchHistory = asyncHandler(async (req, res) => {
  const query = (req.body.query || '').trim();
  if (!query) {
    return res.json({ success: true, searchHistory: req.user.searchHistory || [] });
  }
  const user = await User.findById(req.user._id);
  user.searchHistory = [
    { query, searchedAt: new Date() },
    ...(user.searchHistory || []).filter((item) => item.query.toLowerCase() !== query.toLowerCase()),
  ].slice(0, 12);
  await user.save();
  res.json({ success: true, searchHistory: user.searchHistory });
});

const clearSearchHistory = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  user.searchHistory = [];
  await user.save();
  res.json({ success: true, searchHistory: [] });
});

module.exports = {
  register,
  login,
  getMe,
  updateProfile,
  addSearchHistory,
  clearSearchHistory,
  sanitizeUser,
};
