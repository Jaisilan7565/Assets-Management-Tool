const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const assetController = require('../controllers/assetController');
const { authMiddleware } = require('../middlewares/auth');

// Multer Config for Asset Image Uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../uploads'));
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const filetypes = /jpeg|jpg|png|webp/;
    const mimetype = filetypes.test(file.mimetype);
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    if (mimetype && extname) {
      return cb(null, true);
    }
    cb(new Error('Only images (jpg, jpeg, png, webp) are allowed'));
  }
});

// Routes
router.get('/', authMiddleware, assetController.getAssets);
router.get('/maintenance/all', authMiddleware, assetController.getMaintenanceLogs);
router.put('/maintenance/:logId/complete', authMiddleware, assetController.completeMaintenanceLog);
router.put('/maintenance/:logId', authMiddleware, assetController.updateMaintenanceLog);
router.delete('/maintenance/:logId', authMiddleware, assetController.deleteMaintenanceLog);
router.get('/:id', authMiddleware, assetController.getAssetById);
router.post('/', authMiddleware, upload.array('images', 5), assetController.createAsset);
router.put('/:id', authMiddleware, upload.array('images', 5), assetController.updateAsset);
router.delete('/:id', authMiddleware, assetController.deleteAsset);
router.delete('/:id/images/:imageId', authMiddleware, assetController.deleteAssetImage);
router.post('/:id/maintenance', authMiddleware, assetController.addMaintenanceLog);

module.exports = router;
