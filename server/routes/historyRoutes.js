const express = require('express');
const { getHistory, recordPlay } = require('../controllers/historyController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', getHistory);
router.post('/', recordPlay);

module.exports = router;
