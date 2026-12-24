const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const searchHistoryItemSchema = new mongoose.Schema(
  {
    query: { type: String, required: true, trim: true },
    searchedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [60, 'Name cannot exceed 60 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
    },
    avatar: {
      type: String,
      default: '/uploads/images/default-avatar.svg',
    },
    bio: {
      type: String,
      default: 'Music enthusiast exploring new sounds on Soundify.',
      maxlength: 240,
    },
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user',
    },
    likedSongs: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Song' }],
    likedPlaylists: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Playlist' }],
    savedAlbums: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Album' }],
    followedArtists: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Artist' }],
    searchHistory: {
      type: [searchHistoryItemSchema],
      default: [],
    },
  },
  { timestamps: true }
);

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = async function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

module.exports = mongoose.model('User', userSchema);
