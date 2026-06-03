const express = require('express');
const router = express.Router();
const { getAdminMetrics, getAllUsers, updateUserRole, deleteUser } = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/authMiddleware');

// Lock down all these routes to Super Admin role
router.use(protect, authorize('Super Admin'));

router.get('/metrics', getAdminMetrics);
router.get('/users', getAllUsers);
router.route('/users/:id')
  .delete(deleteUser);
router.put('/users/:id/role', updateUserRole);

module.exports = router;
