const express = require('express');
const {
  createPlaylist,
  getPlaylists,
  getPlaylistById,
  updatePlaylist,
  deletePlaylist,
  addSongToPlaylist,
  removeSongFromPlaylist,
  likePlaylist,
  unlikePlaylist,
} = require('../controllers/playlistController');
const { protect, optionalAuth } = require('../middleware/authMiddleware');
const { upload } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.post('/', protect, upload.single('cover'), createPlaylist);
router.get('/', optionalAuth, getPlaylists);
router.get('/:id', optionalAuth, getPlaylistById);
router.put('/:id', protect, upload.single('cover'), updatePlaylist);
router.delete('/:id', protect, deletePlaylist);
router.post('/:id/songs', protect, addSongToPlaylist);
router.delete('/:id/songs/:songId', protect, removeSongFromPlaylist);
router.post('/:id/like', protect, likePlaylist);
router.delete('/:id/like', protect, unlikePlaylist);

module.exports = router;
