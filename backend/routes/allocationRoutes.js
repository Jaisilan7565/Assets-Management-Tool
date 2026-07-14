const express = require('express');
const router = express.Router();
const allocationController = require('../controllers/allocationController');
const { authMiddleware } = require('../middlewares/auth');

router.get('/', authMiddleware, allocationController.getAllocations);
router.post('/', authMiddleware, allocationController.allocateAsset);
router.put('/:id', authMiddleware, allocationController.updateAllocation);
router.delete('/:id', authMiddleware, allocationController.deleteAllocation);
router.post('/:id/return', authMiddleware, allocationController.returnAsset);

module.exports = router;
