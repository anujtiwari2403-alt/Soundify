const express = require('express');
const {
  getLibrary,
  likeSong,
  unlikeSong,
  followArtist,
  unfollowArtist,
  saveAlbum,
  unsaveAlbum,
} = require('../controllers/libraryController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', getLibrary);
router.post('/like/:songId', likeSong);
router.delete('/like/:songId', unlikeSong);
router.post('/follow/:artistId', followArtist);
router.delete('/follow/:artistId', unfollowArtist);
router.post('/save-album/:albumId', saveAlbum);
router.delete('/save-album/:albumId', unsaveAlbum);

module.exports = router;
