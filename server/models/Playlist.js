const mongoose = require('mongoose');

const playlistSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Playlist name is required'],
      trim: true,
      maxlength: 100,
    },
    description: {
      type: String,
      default: '',
      maxlength: 400,
    },
    coverImage: {
      type: String,
      default: '/uploads/images/playlist-default.svg',
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    songs: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Song' }],
    isPublic: {
      type: Boolean,
      default: true,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    category: {
      type: String,
      default: 'Curated',
      trim: true,
    },
    likesCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    accentColor: {
      type: String,
      default: '#1DB954',
    },
  },
  { timestamps: true }
);

playlistSchema.index({ name: 'text', description: 'text', category: 'text' });

module.exports = mongoose.model('Playlist', playlistSchema);
