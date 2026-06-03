const User = require('../models/User');
const Project = require('../models/Project');
const Task = require('../models/Task');
const Workspace = require('../models/Workspace');

// @desc    Get platform-wide admin metrics
// @route   GET /api/admin/metrics
// @access  Private/Admin (Super Admin role checking done in middleware)
const getAdminMetrics = async (req, res, next) => {
  try {
    const totalUsers = await User.countDocuments({});
    const totalProjects = await Project.countDocuments({});
    const totalTasks = await Task.countDocuments({});
    const totalWorkspaces = await Workspace.countDocuments({});

    // Simple mock active users tracking (users updated within last 24h, or role status)
    const activeUsers = await User.countDocuments({ verified: true });

    res.json({
      totalUsers,
      activeUsers,
      totalProjects,
      totalTasks,
      totalWorkspaces
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all users list
// @route   GET /api/admin/users
// @access  Private/Admin
const getAllUsers = async (req, res, next) => {
  try {
    const users = await User.find({}).select('-password');
    res.json(users);
  } catch (error) {
    next(error);
  }
};

// @desc    Update a user role
// @route   PUT /api/admin/users/:id/role
// @access  Private/Admin
const updateUserRole = async (req, res, next) => {
  try {
    const { role } = req.body;
    if (!role || !['Super Admin', 'Project Manager', 'Team Member'].includes(role)) {
      res.status(400);
      throw new Error('Invalid or missing role parameter');
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      res.status(404);
      throw new Error('User not found');
    }

    // Prevent changing own role
    if (user._id.toString() === req.user._id.toString()) {
      res.status(400);
      throw new Error('You cannot modify your own administrative role');
    }

    user.role = role;
    await user.save();

    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete user
// @route   DELETE /api/admin/users/:id
// @access  Private/Admin
const deleteUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      res.status(404);
      throw new Error('User not found');
    }

    if (user._id.toString() === req.user._id.toString()) {
      res.status(400);
      throw new Error('You cannot delete your own admin account');
    }

    await user.deleteOne();
    res.json({ message: 'User account removed successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAdminMetrics,
  getAllUsers,
  updateUserRole,
  deleteUser
};
