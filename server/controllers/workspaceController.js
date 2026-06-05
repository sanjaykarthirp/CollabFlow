const Workspace = require('../models/Workspace');
const User = require('../models/User');
const Project = require('../models/Project');
const Task = require('../models/Task');
const { logActivity } = require('../utils/activityLogger');

// @desc    Create a new workspace
// @route   POST /api/workspaces
// @access  Private
const createWorkspace = async (req, res, next) => {
  try {
    const { name, description } = req.body;

    if (!name) {
      res.status(400);
      throw new Error('Workspace name is required');
    }

    const workspace = await Workspace.create({
      name,
      description,
      owner: req.user._id,
      members: [
        {
          user: req.user._id,
          role: 'Super Admin'
        }
      ]
    });

    const populatedWorkspace = await Workspace.findById(workspace._id)
      .populate('owner', 'name email avatar')
      .populate('members.user', 'name email avatar');

    res.status(201).json(populatedWorkspace);
  } catch (error) {
    next(error);
  }
};

// @desc    Get all workspaces for current user
// @route   GET /api/workspaces
// @access  Private
const getWorkspaces = async (req, res, next) => {
  try {
    const workspaces = await Workspace.find({
      'members.user': req.user._id
    })
      .populate('owner', 'name email avatar')
      .populate('members.user', 'name email avatar');

    res.json(workspaces);
  } catch (error) {
    next(error);
  }
};

// @desc    Get workspace by ID
// @route   GET /api/workspaces/:id
// @access  Private
const getWorkspaceById = async (req, res, next) => {
  try {
    const workspace = await Workspace.findById(req.params.id)
      .populate('owner', 'name email avatar')
      .populate('members.user', 'name email avatar');

    if (!workspace) {
      res.status(404);
      throw new Error('Workspace not found');
    }

    // Verify membership
    const isMember = workspace.members.some(
      (m) => m.user._id.toString() === req.user._id.toString()
    );

    if (!isMember) {
      res.status(403);
      throw new Error('Not authorized to access this workspace');
    }

    res.json(workspace);
  } catch (error) {
    next(error);
  }
};

// @desc    Update workspace
// @route   PUT /api/workspaces/:id
// @access  Private
const updateWorkspace = async (req, res, next) => {
  try {
    const workspace = await Workspace.findById(req.params.id);

    if (!workspace) {
      res.status(404);
      throw new Error('Workspace not found');
    }

    // Only owner or Super Admin can edit
    const userRole = workspace.members.find(
      (m) => m.user.toString() === req.user._id.toString()
    )?.role;

    if (workspace.owner.toString() !== req.user._id.toString() && userRole !== 'Super Admin') {
      res.status(403);
      throw new Error('Not authorized to update this workspace');
    }

    workspace.name = req.body.name || workspace.name;
    workspace.description = req.body.description || workspace.description;

    const updatedWorkspace = await workspace.save();
    const populatedWorkspace = await Workspace.findById(updatedWorkspace._id)
      .populate('owner', 'name email avatar')
      .populate('members.user', 'name email avatar');

    res.json(populatedWorkspace);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete workspace
// @route   DELETE /api/workspaces/:id
// @access  Private
const deleteWorkspace = async (req, res, next) => {
  try {
    const workspace = await Workspace.findById(req.params.id);

    if (!workspace) {
      res.status(404);
      throw new Error('Workspace not found');
    }

    // Only owner can delete
    if (workspace.owner.toString() !== req.user._id.toString()) {
      res.status(403);
      throw new Error('Only the owner can delete this workspace');
    }

    await workspace.deleteOne();

    res.json({ message: 'Workspace deleted successfully' });
  } catch (error) {
    next(error);
  }
};

// @desc    Invite member to workspace
// @route   POST /api/workspaces/:id/members
// @access  Private
const inviteMember = async (req, res, next) => {
  try {
    const { email, role } = req.body;
    if (!email) {
      res.status(400);
      throw new Error('Email is required');
    }

    const workspace = await Workspace.findById(req.params.id);
    if (!workspace) {
      res.status(404);
      throw new Error('Workspace not found');
    }

    // Verify authorized roles to invite: Super Admin or Project Manager
    const requesterMemberObj = workspace.members.find(
      (m) => m.user.toString() === req.user._id.toString()
    );

    if (!requesterMemberObj || (requesterMemberObj.role !== 'Super Admin' && requesterMemberObj.role !== 'Project Manager')) {
      res.status(403);
      throw new Error('Not authorized to invite members');
    }

    const invitee = await User.findOne({ email });
    if (!invitee) {
      res.status(404);
      throw new Error('User with this email does not exist');
    }

    // Check if user is already a member
    const alreadyMember = workspace.members.some(
      (m) => m.user.toString() === invitee._id.toString()
    );

    if (alreadyMember) {
      res.status(400);
      throw new Error('User is already a member of this workspace');
    }

    workspace.members.push({
      user: invitee._id,
      role: role || 'Team Member'
    });

    await workspace.save();

    const populatedWorkspace = await Workspace.findById(workspace._id)
      .populate('owner', 'name email avatar')
      .populate('members.user', 'name email avatar');

    res.json(populatedWorkspace);
  } catch (error) {
    next(error);
  }
};

// @desc    Remove member from workspace
// @route   DELETE /api/workspaces/:id/members/:userId
// @access  Private
const removeMember = async (req, res, next) => {
  try {
    const workspace = await Workspace.findById(req.params.id);
    if (!workspace) {
      res.status(404);
      throw new Error('Workspace not found');
    }

    // Verify requester role
    const requesterMemberObj = workspace.members.find(
      (m) => m.user.toString() === req.user._id.toString()
    );

    if (!requesterMemberObj || (requesterMemberObj.role !== 'Super Admin' && workspace.owner.toString() !== req.user._id.toString())) {
      // Members can remove themselves, otherwise must be Super Admin or Owner
      if (req.user._id.toString() !== req.params.userId) {
        res.status(403);
        throw new Error('Not authorized to remove members');
      }
    }

    // Prevent removing owner
    if (workspace.owner.toString() === req.params.userId) {
      res.status(400);
      throw new Error('Cannot remove the workspace owner');
    }

    workspace.members = workspace.members.filter(
      (m) => m.user.toString() !== req.params.userId
    );

    await workspace.save();

    const populatedWorkspace = await Workspace.findById(workspace._id)
      .populate('owner', 'name email avatar')
      .populate('members.user', 'name email avatar');

    res.json(populatedWorkspace);
  } catch (error) {
    next(error);
  }
};

// @desc    Get workspace metrics/dashboard data
// @route   GET /api/workspaces/:id/metrics
// @access  Private
const getWorkspaceMetrics = async (req, res, next) => {
  try {
    const workspaceId = req.params.id;

    // Verify member
    const workspace = await Workspace.findOne({
      _id: workspaceId,
      'members.user': req.user._id
    });

    if (!workspace) {
      res.status(404);
      throw new Error('Workspace not found or unauthorized');
    }

    const projectsCount = await Project.countDocuments({ workspace: workspaceId });
    const membersCount = workspace.members.length;

    const completedTasksCount = await Task.countDocuments({
      workspace: workspaceId,
      status: 'Completed'
    });

    const pendingTasksCount = await Task.countDocuments({
      workspace: workspaceId,
      status: { $ne: 'Completed' }
    });

    res.json({
      totalProjects: projectsCount,
      activeMembers: membersCount,
      completedTasks: completedTasksCount,
      pendingTasks: pendingTasksCount
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get workspace activity logs
// @route   GET /api/workspaces/:id/activities
// @access  Private
const getWorkspaceActivities = async (req, res, next) => {
  try {
    const workspaceId = req.params.id;
    
    // Verify membership
    const workspace = await Workspace.findOne({
      _id: workspaceId,
      'members.user': req.user._id
    });

    if (!workspace) {
      res.status(404);
      throw new Error('Workspace not found or unauthorized');
    }

    const ActivityLog = require('../models/ActivityLog');
    const activities = await ActivityLog.find({ workspace: workspaceId })
      .populate('user', 'name email avatar')
      .sort({ createdAt: -1 })
      .limit(30);

    res.json(activities);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createWorkspace,
  getWorkspaces,
  getWorkspaceById,
  updateWorkspace,
  deleteWorkspace,
  inviteMember,
  removeMember,
  getWorkspaceMetrics,
  getWorkspaceActivities
};
