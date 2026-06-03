const mongoose = require('mongoose');

const activityLogSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  action: {
    type: String,
    required: true // e.g. "created task", "moved task to In Progress", "added comment"
  },
  target: {
    type: String,
    required: true // e.g. "Deploy backend"
  },
  targetModel: {
    type: String,
    enum: ['Workspace', 'Project', 'Task', 'Comment'],
    required: true
  },
  workspace: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Workspace',
    required: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('ActivityLog', activityLogSchema);
