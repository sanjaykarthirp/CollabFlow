const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { protect } = require('../middleware/authMiddleware');
const { cloudinary, isCloudinaryConfigured } = require('../config/cloudinary');

// Ensure uploads directory exists
const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

// @desc    Upload file attachment
// @route   POST /api/files/upload
// @access  Private
router.post('/upload', protect, upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) {
      res.status(400);
      throw new Error('No file provided');
    }

    let fileData = {
      name: req.file.originalname,
      url: '',
      publicId: '',
      mimeType: req.file.mimetype
    };

    if (isCloudinaryConfigured()) {
      // Upload to Cloudinary
      const result = await cloudinary.uploader.upload(req.file.path, {
        folder: 'collabflow_attachments',
        resource_type: 'auto'
      });
      fileData.url = result.secure_url;
      fileData.publicId = result.public_id;

      // Delete local temp file
      fs.unlinkSync(req.file.path);
    } else {
      // Keep local URL
      fileData.url = `/uploads/${req.file.filename}`;
      fileData.publicId = req.file.filename;
    }

    res.status(201).json(fileData);
  } catch (error) {
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    next(error);
  }
});

module.exports = router;
