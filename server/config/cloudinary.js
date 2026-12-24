const fs = require('fs');
const cloudinary = require('cloudinary').v2;

const isCloudinaryConfigured = Boolean(
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_SECRET
);

if (isCloudinaryConfigured) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
}

async function uploadToCloudinary(
  filePath,
  resourceType = 'auto',
  folder = 'soundify',
  removeLocal = false
) {
  if (!isCloudinaryConfigured) return null;
  const result = await cloudinary.uploader.upload(filePath, {
    resource_type: resourceType,
    folder,
  });
  if (removeLocal && filePath && fs.existsSync(filePath)) {
    try {
      fs.unlinkSync(filePath);
    } catch (_) {
      // ignore temp cleanup errors
    }
  }
  return result.secure_url;
}

module.exports = { cloudinary, isCloudinaryConfigured, uploadToCloudinary };
