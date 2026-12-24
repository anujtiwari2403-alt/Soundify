const mongoose = require('mongoose');

const albumSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Album title is required'],
      trim: true,
      maxlength: 120,
    },
    artist: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Artist',
      required: [true, 'Artist is required'],
    },
    coverImage: {
      type: String,
      required: [true, 'Cover image is required'],
    },
    releaseYear: {
      type: Number,
      required: true,
      min: 1950,
      max: 2100,
    },
    genre: {
      type: String,
      required: true,
      trim: true,
    },
    albumType: {
      type: String,
      enum: ['album', 'ep', 'single'],
      default: 'album',
    },
    description: {
      type: String,
      default: '',
      maxlength: 500,
    },
    accentColor: {
      type: String,
      default: '#1DB954',
    },
    isNewRelease: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

albumSchema.index({ title: 'text', genre: 'text' });

module.exports = mongoose.model('Album', albumSchema);
