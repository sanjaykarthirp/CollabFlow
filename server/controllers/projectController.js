const Project = require('../models/Project');
const Workspace = require('../models/Workspace');
const { logActivity } = require('../utils/activityLogger');

// @desc    Create a project
// @route   POST /api/projects
// @access  Private
const createProject = async (req, res, next) => {
  try {
    const { name, description, priority, status, startDate, endDate, workspaceId, managerId } = req.body;

    if (!name || !workspaceId || !managerId) {
      res.status(400);
      throw new Error('Project name, workspace, and manager are required');
    }

    // Verify workspace exists and user is a member
    const workspace = await Workspace.findOne({
      _id: workspaceId,
      'members.user': req.user._id
    });

    if (!workspace) {
      res.status(404);
      throw new Error('Workspace not found or unauthorized');
    }

    const project = await Project.create({
      name,
      description,
      priority: priority || 'Medium',
      status: status || 'Planning',
      startDate,
      endDate,
      workspace: workspaceId,
      manager: managerId
    });

    await logActivity(req.user._id, 'created project', project.name, 'Project', workspaceId);

    const populatedProject = await Project.findById(project._id)
      .populate('manager', 'name email avatar')
      .populate('workspace', 'name');

    res.status(201).json(populatedProject);
  } catch (error) {
    next(error);
  }
};

// @desc    Get projects in workspace
// @route   GET /api/projects
// @access  Private
const getProjects = async (req, res, next) => {
  try {
    const { workspaceId } = req.query;

    if (!workspaceId) {
      res.status(400);
      throw new Error('Workspace ID is required');
    }

    // Verify workspace membership
    const workspace = await Workspace.findOne({
      _id: workspaceId,
      'members.user': req.user._id
    });

    if (!workspace) {
      res.status(404);
      throw new Error('Workspace not found or unauthorized');
    }

    const projects = await Project.find({ workspace: workspaceId })
      .populate('manager', 'name email avatar')
      .populate('workspace', 'name');

    res.json(projects);
  } catch (error) {
    next(error);
  }
};

// @desc    Get project by ID
// @route   GET /api/projects/:id
// @access  Private
const getProjectById = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('manager', 'name email avatar')
      .populate('workspace', 'name');

    if (!project) {
      res.status(404);
      throw new Error('Project not found');
    }

    // Verify workspace membership
    const workspace = await Workspace.findOne({
      _id: project.workspace,
      'members.user': req.user._id
    });

    if (!workspace) {
      res.status(403);
      throw new Error('Not authorized to access this project');
    }

    res.json(project);
  } catch (error) {
    next(error);
  }
};

// @desc    Update project
// @route   PUT /api/projects/:id
// @access  Private
const updateProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      res.status(404);
      throw new Error('Project not found');
    }

    // Verify workspace membership and roles (Super Admin or Project Manager of this project)
    const workspace = await Workspace.findById(project.workspace);
    if (!workspace) {
      res.status(404);
      throw new Error('Workspace not found');
    }

    const memberRole = workspace.members.find(
      (m) => m.user.toString() === req.user._id.toString()
    )?.role;

    const isProjectManager = project.manager.toString() === req.user._id.toString();

    if (!memberRole || (memberRole !== 'Super Admin' && !isProjectManager)) {
      res.status(403);
      throw new Error('Not authorized to update this project');
    }

    project.name = req.body.name || project.name;
    project.description = req.body.description || project.description;
    project.priority = req.body.priority || project.priority;
    project.status = req.body.status || project.status;
    project.startDate = req.body.startDate || project.startDate;
    project.endDate = req.body.endDate || project.endDate;
    
    if (req.body.managerId) {
      project.manager = req.body.managerId;
    }

    const updatedProject = await project.save();
    await logActivity(req.user._id, 'updated project', project.name, 'Project', project.workspace);

    const populatedProject = await Project.findById(updatedProject._id)
      .populate('manager', 'name email avatar')
      .populate('workspace', 'name');

    res.json(populatedProject);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete project
// @route   DELETE /api/projects/:id
// @access  Private
const deleteProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      res.status(404);
      throw new Error('Project not found');
    }

    // Only owner of the workspace or Super Admin can delete
    const workspace = await Workspace.findById(project.workspace);
    if (!workspace) {
      res.status(404);
      throw new Error('Workspace not found');
    }

    const requesterMember = workspace.members.find(
      (m) => m.user.toString() === req.user._id.toString()
    );

    if (!requesterMember || (requesterMember.role !== 'Super Admin' && workspace.owner.toString() !== req.user._id.toString())) {
      res.status(403);
      throw new Error('Not authorized to delete this project');
    }

    await project.deleteOne();
    await logActivity(req.user._id, 'deleted project', project.name, 'Project', project.workspace);

    res.json({ message: 'Project deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createProject,
  getProjects,
  getProjectById,
  updateProject,
  deleteProject
};
