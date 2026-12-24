const fs = require('fs');
const path = require('path');
const multer = require('multer');

const audioDir = path.join(__dirname, '..', 'uploads', 'audio');
const imageDir = path.join(__dirname, '..', 'uploads', 'images');

fs.mkdirSync(audioDir, { recursive: true });
fs.mkdirSync(imageDir, { recursive: true });

const storage = multer.diskStorage({
  destination(req, file, cb) {
    if (file.mimetype.startsWith('audio/')) {
      cb(null, audioDir);
    } else {
      cb(null, imageDir);
    }
  },
  filename(req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase() || (file.mimetype.startsWith('audio/') ? '.mp3' : '.png');
    const safeBase = path
      .basename(file.originalname, ext)
      .replace(/[^a-zA-Z0-9_-]/g, '-')
      .slice(0, 40);
    cb(null, `${Date.now()}-${safeBase}${ext}`);
  },
});

function fileFilter(req, file, cb) {
  const isAudio = file.mimetype.startsWith('audio/');
  const isImage = file.mimetype.startsWith('image/');
  if (file.fieldname === 'audio' && !isAudio) {
    return cb(new Error('Audio field must be a valid audio file (mp3, wav, ogg, m4a).'));
  }
  if ((file.fieldname === 'cover' || file.fieldname === 'image' || file.fieldname === 'avatar') && !isImage) {
    return cb(new Error('Image field must be a valid image file (png, jpg, webp, svg).'));
  }
  if (!isAudio && !isImage) {
    return cb(new Error('Unsupported file type.'));
  }
  return cb(null, true);
}

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 25 * 1024 * 1024, // 25MB max
  },
});

module.exports = { upload, audioDir, imageDir };
