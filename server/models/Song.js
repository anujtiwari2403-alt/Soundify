const mongoose = require('mongoose');

const songSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Song title is required'],
      trim: true,
      maxlength: 120,
    },
    artist: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Artist',
      required: [true, 'Artist is required'],
    },
    album: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Album',
      required: [true, 'Album is required'],
    },
    duration: {
      type: Number,
      required: [true, 'Duration in seconds is required'],
      min: 1,
    },
    audioUrl: {
      type: String,
      required: [true, 'Audio URL is required'],
    },
    coverImage: {
      type: String,
      required: [true, 'Cover image is required'],
    },
    genre: {
      type: String,
      required: true,
      trim: true,
    },
    trackNumber: {
      type: Number,
      default: 1,
      min: 1,
    },
    releaseYear: {
      type: Number,
      default: 2026,
    },
    plays: {
      type: Number,
      default: 0,
      min: 0,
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
    isTrending: {
      type: Boolean,
      default: false,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    lyrics: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

songSchema.index({ title: 'text', genre: 'text' });

module.exports = mongoose.model('Song', songSchema);
