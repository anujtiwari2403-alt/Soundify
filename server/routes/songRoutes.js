const express = require('express');
const {
  getSongs,
  getSongById,
  searchAll,
  getRecommendations,
  incrementPlay,
} = require('../controllers/songController');
const { optionalAuth } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', getSongs);
router.get('/search', searchAll);
router.get('/recommendations', optionalAuth, getRecommendations);
router.get('/:id', getSongById);
router.post('/:id/play', incrementPlay);

module.exports = router;
