const Task = require('../models/Task');
const Project = require('../models/Project');
const Workspace = require('../models/Workspace');
const User = require('../models/User');
const { logActivity } = require('../utils/activityLogger');

// @desc    Create a task
// @route   POST /api/tasks
// @access  Private
const createTask = async (req, res, next) => {
  try {
    const { title, description, status, priority, dueDate, assigneeId, projectId, workspaceId, subtasks } = req.body;

    if (!title || !projectId || !workspaceId) {
      res.status(400);
      throw new Error('Task title, project, and workspace are required');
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

    const taskData = {
      title,
      description: description || '',
      status: status || 'Backlog',
      priority: priority || 'Medium',
      dueDate,
      assignee: assigneeId || null,
      creator: req.user._id,
      project: projectId,
      workspace: workspaceId,
      subtasks: subtasks || [],
      comments: [],
      activityLogs: [
        {
          action: 'Task Created',
          user: req.user._id,
          timestamp: new Date()
        }
      ]
    };

    if (assigneeId) {
      const assignedUser = await User.findById(assigneeId);
      if (assignedUser) {
        taskData.activityLogs.push({
          action: `Assigned to ${assignedUser.name}`,
          user: req.user._id,
          timestamp: new Date()
        });
      }
    }

    const task = await Task.create(taskData);
    await logActivity(req.user._id, 'created task', task.title, 'Task', workspaceId);

    const populatedTask = await Task.findById(task._id)
      .populate('assignee', 'name email avatar')
      .populate('creator', 'name email avatar')
      .populate('project', 'name');

    res.status(201).json(populatedTask);
  } catch (error) {
    next(error);
  }
};

// @desc    Get all tasks with filters, search, sorting, and pagination
// @route   GET /api/tasks
// @access  Private
const getTasks = async (req, res, next) => {
  try {
    const { workspaceId, projectId, status, priority, assigneeId, search, sortBy, page, limit } = req.query;

    if (!workspaceId) {
      res.status(400);
      throw new Error('Workspace ID is required');
    }

    // Verify membership
    const workspace = await Workspace.findOne({
      _id: workspaceId,
      'members.user': req.user._id
    });

    if (!workspace) {
      res.status(404);
      throw new Error('Workspace not found or unauthorized');
    }

    // Exclude soft-deleted tasks by default
    let query = { workspace: workspaceId, deleted: { $ne: true } };

    if (projectId) {
      query.project = projectId;
    }
    if (status) {
      query.status = status;
    }
    if (priority) {
      query.priority = priority;
    }
    if (assigneeId) {
      query.assignee = assigneeId;
    }
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    // Configure Sorting
    let sort = {};
    if (sortBy) {
      const [field, order] = sortBy.split(':');
      sort[field] = order === 'desc' ? -1 : 1;
    } else {
      sort = { createdAt: -1 };
    }

    // If page and limit are omitted, return full array directly (maintains backward compatibility with Board/Dashboard)
    if (!page && !limit) {
      const tasks = await Task.find(query)
        .populate('assignee', 'name email avatar')
        .populate('creator', 'name email avatar')
        .populate('project', 'name')
        .sort(sort);
      return res.json(tasks);
    }

    // Otherwise paginate
    const pageNumber = parseInt(page) || 1;
    const limitNumber = parseInt(limit) || 10;
    const skip = (pageNumber - 1) * limitNumber;

    const totalTasks = await Task.countDocuments(query);
    const tasks = await Task.find(query)
      .populate('assignee', 'name email avatar')
      .populate('creator', 'name email avatar')
      .populate('project', 'name')
      .sort(sort)
      .skip(skip)
      .limit(limitNumber);

    res.json({
      tasks,
      total: totalTasks,
      page: pageNumber,
      pages: Math.ceil(totalTasks / limitNumber)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get task by ID
// @route   GET /api/tasks/:id
// @access  Private
const getTaskById = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate('assignee', 'name email avatar')
      .populate('creator', 'name email avatar')
      .populate('project', 'name')
      .populate('comments.user', 'name email avatar')
      .populate('activityLogs.user', 'name email avatar');

    if (!task) {
      res.status(404);
      throw new Error('Task not found');
    }

    // Verify membership
    const workspace = await Workspace.findOne({
      _id: task.workspace,
      'members.user': req.user._id
    });

    if (!workspace) {
      res.status(403);
      throw new Error('Not authorized to access this task');
    }

    res.json(task);
  } catch (error) {
    next(error);
  }
};

// @desc    Update a task
// @route   PUT /api/tasks/:id
// @access  Private
const updateTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);

    if (!task) {
      res.status(404);
      throw new Error('Task not found');
    }

    const originalStatus = task.status;

    // Verify workspace membership
    const workspace = await Workspace.findOne({
      _id: task.workspace,
      'members.user': req.user._id
    });

    if (!workspace) {
      res.status(403);
      throw new Error('Not authorized to update this task');
    }

    const logs = [];

    // Track status change
    if (req.body.status && req.body.status !== task.status) {
      logs.push({
        action: `Status changed to ${req.body.status}`,
        user: req.user._id,
        timestamp: new Date()
      });
      task.status = req.body.status;
    }

    // Track priority change
    if (req.body.priority && req.body.priority !== task.priority) {
      logs.push({
        action: `Priority changed to ${req.body.priority}`,
        user: req.user._id,
        timestamp: new Date()
      });
      task.priority = req.body.priority;
    }

    // Track assignee change
    if (req.body.assigneeId !== undefined) {
      const newAssigneeId = req.body.assigneeId === '' || req.body.assigneeId === null ? null : req.body.assigneeId;
      const currentAssigneeId = task.assignee ? task.assignee.toString() : null;

      if (newAssigneeId !== currentAssigneeId) {
        if (newAssigneeId) {
          const assignedUser = await User.findById(newAssigneeId);
          if (assignedUser) {
            logs.push({
              action: currentAssigneeId ? `Reassigned to ${assignedUser.name}` : `Assigned to ${assignedUser.name}`,
              user: req.user._id,
              timestamp: new Date()
            });
          }
        } else {
          logs.push({
            action: 'Unassigned task',
            user: req.user._id,
            timestamp: new Date()
          });
        }
        task.assignee = newAssigneeId;
      }
    }

    // Track due date change
    if (req.body.dueDate !== undefined && String(req.body.dueDate) !== String(task.dueDate)) {
      logs.push({
        action: 'Due date updated',
        user: req.user._id,
        timestamp: new Date()
      });
      task.dueDate = req.body.dueDate;
    }

    // Track description/title change
    let genericUpdate = false;
    if (req.body.title && req.body.title !== task.title) {
      task.title = req.body.title;
      genericUpdate = true;
    }
    if (req.body.description !== undefined && req.body.description !== task.description) {
      task.description = req.body.description;
      genericUpdate = true;
    }
    if (genericUpdate) {
      logs.push({
        action: 'Task Updated',
        user: req.user._id,
        timestamp: new Date()
      });
    }

    if (req.body.subtasks !== undefined) {
      task.subtasks = req.body.subtasks;
    }

    if (req.body.attachments !== undefined) {
      task.attachments = req.body.attachments;
    }

    if (logs.length > 0) {
      task.activityLogs.push(...logs);
    }

    const updatedTask = await task.save();

    let actionMessage = 'updated task';
    if (req.body.status && req.body.status !== originalStatus) {
      actionMessage = `moved task to ${req.body.status}`;
    } else if (req.body.assigneeId !== undefined) {
      actionMessage = req.body.assigneeId ? 'assigned task' : 'unassigned task';
    }
    await logActivity(req.user._id, actionMessage, task.title, 'Task', task.workspace);

    const populatedTask = await Task.findById(updatedTask._id)
      .populate('assignee', 'name email avatar')
      .populate('creator', 'name email avatar')
      .populate('project', 'name')
      .populate('comments.user', 'name email avatar')
      .populate('activityLogs.user', 'name email avatar');

    res.json(populatedTask);
  } catch (error) {
    next(error);
  }
};

// @desc    Soft Delete a task
// @route   DELETE /api/tasks/:id
// @access  Private
const deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);

    if (!task) {
      res.status(404);
      throw new Error('Task not found');
    }

    // Verify workspace membership
    const workspace = await Workspace.findOne({
      _id: task.workspace,
      'members.user': req.user._id
    });

    if (!workspace) {
      res.status(403);
      throw new Error('Not authorized to delete this task');
    }

    task.deleted = true;
    task.activityLogs.push({
      action: 'Task Deleted',
      user: req.user._id,
      timestamp: new Date()
    });

    await task.save();
    await logActivity(req.user._id, 'deleted task', task.title, 'Task', task.workspace);

    res.json({ message: 'Task soft-deleted successfully' });
  } catch (error) {
    next(error);
  }
};

// @desc    Restore a task
// @route   PATCH /api/tasks/:id/restore
// @access  Private
const restoreTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);

    if (!task) {
      res.status(404);
      throw new Error('Task not found');
    }

    // Verify workspace membership
    const workspace = await Workspace.findOne({
      _id: task.workspace,
      'members.user': req.user._id
    });

    if (!workspace) {
      res.status(403);
      throw new Error('Not authorized to restore this task');
    }

    task.deleted = false;
    task.activityLogs.push({
      action: 'Task Restored',
      user: req.user._id,
      timestamp: new Date()
    });

    await task.save();
    await logActivity(req.user._id, 'restored task', task.title, 'Task', task.workspace);

    const populatedTask = await Task.findById(task._id)
      .populate('assignee', 'name email avatar')
      .populate('creator', 'name email avatar')
      .populate('project', 'name')
      .populate('comments.user', 'name email avatar')
      .populate('activityLogs.user', 'name email avatar');

    res.json(populatedTask);
  } catch (error) {
    next(error);
  }
};

// @desc    Add comment to task
// @route   POST /api/tasks/:id/comments
// @access  Private
const addComment = async (req, res, next) => {
  try {
    const { comment, content } = req.body;
    const commentText = comment || content;

    if (!commentText) {
      res.status(400);
      throw new Error('Comment content is required');
    }

    const task = await Task.findById(req.params.id);
    if (!task) {
      res.status(404);
      throw new Error('Task not found');
    }

    // Verify membership
    const workspace = await Workspace.findOne({
      _id: task.workspace,
      'members.user': req.user._id
    });

    if (!workspace) {
      res.status(403);
      throw new Error('Not authorized to comment on this task');
    }

    task.comments.push({
      user: req.user._id,
      comment: commentText,
      timestamp: new Date()
    });

    task.activityLogs.push({
      action: 'Comment added',
      user: req.user._id,
      timestamp: new Date()
    });

    await task.save();
    await logActivity(req.user._id, 'added comment to', task.title, 'Comment', task.workspace);

    const updatedTask = await Task.findById(task._id)
      .populate('comments.user', 'name email avatar');

    const savedComment = updatedTask.comments[updatedTask.comments.length - 1];

    res.status(201).json(savedComment);
  } catch (error) {
    next(error);
  }
};

// @desc    Get comments for a task
// @route   GET /api/tasks/:id/comments
// @access  Private
const getComments = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id).populate('comments.user', 'name email avatar');
    if (!task) {
      res.status(404);
      throw new Error('Task not found');
    }

    // Verify membership
    const workspace = await Workspace.findOne({
      _id: task.workspace,
      'members.user': req.user._id
    });

    if (!workspace) {
      res.status(403);
      throw new Error('Not authorized to access comments');
    }

    res.json(task.comments);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a comment from a task
// @route   DELETE /api/tasks/:id/comments/:commentId
// @access  Private
const deleteComment = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      res.status(404);
      throw new Error('Task not found');
    }

    // Verify membership
    const workspace = await Workspace.findOne({
      _id: task.workspace,
      'members.user': req.user._id
    });

    if (!workspace) {
      res.status(403);
      throw new Error('Not authorized to delete comments');
    }

    const comment = task.comments.id(req.params.commentId);
    if (!comment) {
      res.status(404);
      throw new Error('Comment not found');
    }

    // Verify authorship
    if (comment.user.toString() !== req.user._id.toString()) {
      res.status(401);
      throw new Error('Not authorized to delete other users comments');
    }

    comment.deleteOne();

    task.activityLogs.push({
      action: 'Comment deleted',
      user: req.user._id,
      timestamp: new Date()
    });

    await task.save();
    await logActivity(req.user._id, 'deleted comment from', task.title, 'Comment', task.workspace);

    res.json({ message: 'Comment deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createTask,
  getTasks,
  getTaskById,
  updateTask,
  deleteTask,
  restoreTask,
  addComment,
  getComments,
  deleteComment
};
