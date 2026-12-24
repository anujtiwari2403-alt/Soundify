const express = require('express');
const {
  register,
  login,
  getMe,
  updateProfile,
  addSearchHistory,
  clearSearchHistory,
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { upload } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', protect, getMe);
router.put('/profile', protect, upload.single('avatar'), updateProfile);
router.post('/search-history', protect, addSearchHistory);
router.delete('/search-history', protect, clearSearchHistory);

module.exports = router;
