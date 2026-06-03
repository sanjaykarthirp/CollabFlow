const express = require('express');
const router = express.Router();
const { getTaskBreakdown, getProjectSummary } = require('../controllers/aiController');
const { protect } = require('../middleware/authMiddleware');

router.post('/task-breakdown', protect, getTaskBreakdown);
router.post('/project-summary/:projectId', protect, getProjectSummary);

module.exports = router;
