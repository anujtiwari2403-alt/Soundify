const express = require('express');
const { getAiStatus, curatePlaylist, getSongInsights } = require('../controllers/aiController');

const router = express.Router();

router.get('/status', getAiStatus);
router.post('/curate', curatePlaylist);
router.post('/insights', getSongInsights);

module.exports = router;
