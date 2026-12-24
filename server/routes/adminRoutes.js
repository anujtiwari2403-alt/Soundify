const express = require('express');
const {
  getStats,
  getUsers,
  updateUserRole,
  createSong,
  deleteSong,
  createArtist,
  deleteArtist,
  createAlbum,
  deleteAlbum,
} = require('../controllers/adminController');
const { protect, requireAdmin } = require('../middleware/authMiddleware');
const { upload } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.use(protect, requireAdmin);

router.get('/stats', getStats);
router.get('/users', getUsers);
router.put('/users/:id/role', updateUserRole);

router.post(
  '/songs',
  upload.fields([
    { name: 'audio', maxCount: 1 },
    { name: 'cover', maxCount: 1 },
  ]),
  createSong
);
router.delete('/songs/:id', deleteSong);

router.post('/artists', upload.single('image'), createArtist);
router.delete('/artists/:id', deleteArtist);

router.post('/albums', upload.single('cover'), createAlbum);
router.delete('/albums/:id', deleteAlbum);

module.exports = router;
