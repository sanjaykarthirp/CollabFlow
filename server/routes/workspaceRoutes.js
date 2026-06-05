const express = require('express');
const router = express.Router();
const {
  createWorkspace,
  getWorkspaces,
  getWorkspaceById,
  updateWorkspace,
  deleteWorkspace,
  inviteMember,
  removeMember,
  getWorkspaceMetrics,
  getWorkspaceActivities
} = require('../controllers/workspaceController');
const { protect } = require('../middleware/authMiddleware');

router.route('/')
  .post(protect, createWorkspace)
  .get(protect, getWorkspaces);

router.route('/:id')
  .get(protect, getWorkspaceById)
  .put(protect, updateWorkspace)
  .delete(protect, deleteWorkspace);

router.route('/:id/members')
  .post(protect, inviteMember);

router.route('/:id/members/:userId')
  .delete(protect, removeMember);

router.route('/:id/metrics')
  .get(protect, getWorkspaceMetrics);

router.route('/:id/activities')
  .get(protect, getWorkspaceActivities);

module.exports = router;
