const ActivityLog = require('../models/ActivityLog');

/**
 * Log a user action to the global ActivityLog collection.
 * @param {string} userId - ID of the user performing the action
 * @param {string} action - Description of the action (e.g. "created task", "added comment")
 * @param {string} target - Name/Title of the target entity (e.g. task title, project name)
 * @param {string} targetModel - Model type ('Workspace', 'Project', 'Task', 'Comment')
 * @param {string} workspaceId - ID of the workspace in which the action occurred
 */
const logActivity = async (userId, action, target, targetModel, workspaceId) => {
  try {
    if (!userId || !action || !target || !targetModel || !workspaceId) {
      console.warn('Missing parameters for activity logging:', { userId, action, target, targetModel, workspaceId });
      return null;
    }
    
    const log = await ActivityLog.create({
      user: userId,
      action,
      target,
      targetModel,
      workspace: workspaceId
    });
    
    return log;
  } catch (error) {
    console.error('Error logging activity:', error.message);
    return null;
  }
};

module.exports = { logActivity };
