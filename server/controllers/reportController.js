const PDFDocument = require('pdfkit');
const Task = require('../models/Task');
const Project = require('../models/Project');
const Workspace = require('../models/Workspace');

// @desc    Export workspace task list in CSV format
// @route   GET /api/reports/csv
// @access  Private
const exportCSV = async (req, res, next) => {
  try {
    const { workspaceId } = req.query;

    if (!workspaceId) {
      res.status(400);
      throw new Error('Workspace ID is required');
    }

    const workspace = await Workspace.findOne({
      _id: workspaceId,
      'members.user': req.user._id
    });

    if (!workspace) {
      res.status(404);
      throw new Error('Workspace not found or unauthorized');
    }

    const tasks = await Task.find({ workspace: workspaceId })
      .populate('assignee', 'name email')
      .populate('project', 'name')
      .populate('creator', 'name');

    // Create CSV content
    const headers = ['Task ID', 'Title', 'Description', 'Status', 'Priority', 'Project', 'Assignee', 'Creator', 'Due Date', 'Created At'];
    const rows = tasks.map(task => [
      task._id.toString(),
      `"${task.title.replace(/"/g, '""')}"`,
      `"${(task.description || '').replace(/"/g, '""')}"`,
      task.status,
      task.priority,
      task.project ? `"${task.project.name.replace(/"/g, '""')}"` : 'N/A',
      task.assignee ? `"${task.assignee.name.replace(/"/g, '""')}"` : 'Unassigned',
      task.creator ? `"${task.creator.name.replace(/"/g, '""')}"` : 'System',
      task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'No Deadline',
      new Date(task.createdAt).toLocaleDateString()
    ]);

    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=collabflow-tasks-report-${workspaceId}.csv`);
    res.status(200).send(csvContent);
  } catch (error) {
    next(error);
  }
};

// @desc    Export workspace report in PDF format
// @route   GET /api/reports/pdf
// @access  Private
const exportPDF = async (req, res, next) => {
  try {
    const { workspaceId } = req.query;

    if (!workspaceId) {
      res.status(400);
      throw new Error('Workspace ID is required');
    }

    const workspace = await Workspace.findOne({
      _id: workspaceId,
      'members.user': req.user._id
    }).populate('owner', 'name email');

    if (!workspace) {
      res.status(404);
      throw new Error('Workspace not found or unauthorized');
    }

    const projects = await Project.find({ workspace: workspaceId }).populate('manager', 'name');
    const tasks = await Task.find({ workspace: workspaceId }).populate('project assignee');

    // Counts
    const totalProjects = projects.length;
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter(t => t.status === 'Completed').length;
    const pendingTasks = totalTasks - completedTasks;

    const doc = new PDFDocument({ margin: 50 });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=collabflow-summary-${workspaceId}.pdf`);

    doc.pipe(res);

    // Title Section
    doc.fillColor('#4f46e5').fontSize(26).text('CollabFlow', { align: 'left' });
    doc.fillColor('#4b5563').fontSize(12).text('Enterprise Workspace Collaboration Report', { align: 'left' });
    doc.moveDown();

    doc.strokeColor('#e5e7eb').lineWidth(1).moveTo(50, doc.y).lineTo(550, doc.y).stroke();
    doc.moveDown(1.5);

    // Workspace details
    doc.fillColor('#111827').fontSize(16).text(`Workspace: ${workspace.name}`);
    doc.fillColor('#4b5563').fontSize(11).text(`Owner: ${workspace.owner.name} (${workspace.owner.email})`);
    doc.text(`Generated On: ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}`);
    doc.moveDown();

    // Summary Cards block
    doc.fillColor('#1f2937').fontSize(14).text('Key Metrics Summary', { underline: true });
    doc.moveDown(0.5);
    doc.fillColor('#111827').fontSize(11);
    doc.text(`Total Projects: ${totalProjects}`);
    doc.text(`Total Collaboration Tasks: ${totalTasks}`);
    doc.text(`Completed Tasks: ${completedTasks} (${totalTasks > 0 ? Math.round((completedTasks/totalTasks)*100) : 0}% completion)`);
    doc.text(`Pending Backlog Items: ${pendingTasks}`);
    doc.moveDown();

    doc.strokeColor('#e5e7eb').lineWidth(1).moveTo(50, doc.y).lineTo(550, doc.y).stroke();
    doc.moveDown(1.5);

    // Projects list
    doc.fillColor('#1f2937').fontSize(14).text('Active Projects', { underline: true });
    doc.moveDown(0.5);
    projects.forEach((proj, idx) => {
      doc.fillColor('#111827').fontSize(11).text(`${idx + 1}. ${proj.name} [Status: ${proj.status} | Priority: ${proj.priority}]`);
      doc.fillColor('#4b5563').fontSize(10).text(`   Manager: ${proj.manager ? proj.manager.name : 'Unassigned'}`);
      if (proj.description) {
        doc.text(`   Desc: ${proj.description}`);
      }
      doc.moveDown(0.5);
    });

    doc.end();
  } catch (error) {
    next(error);
  }
};

module.exports = {
  exportCSV,
  exportPDF
};
