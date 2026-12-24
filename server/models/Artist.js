const mongoose = require('mongoose');

const artistSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Artist name is required'],
      trim: true,
      maxlength: 100,
    },
    bio: {
      type: String,
      default: '',
      maxlength: 1200,
    },
    image: {
      type: String,
      required: [true, 'Artist image is required'],
    },
    coverImage: {
      type: String,
      default: '',
    },
    genres: {
      type: [String],
      default: ['Electronic'],
    },
    monthlyListeners: {
      type: Number,
      default: 100000,
      min: 0,
    },
    followersCount: {
      type: Number,
      default: 15000,
      min: 0,
    },
    verified: {
      type: Boolean,
      default: true,
    },
    accentColor: {
      type: String,
      default: '#1DB954',
    },
  },
  { timestamps: true }
);

artistSchema.index({ name: 'text', genres: 'text' });

module.exports = mongoose.model('Artist', artistSchema);
