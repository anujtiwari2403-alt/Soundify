const express = require('express');
const { getAlbums, getAlbumById } = require('../controllers/albumController');

const router = express.Router();

router.get('/', getAlbums);
router.get('/:id', getAlbumById);

module.exports = router;
