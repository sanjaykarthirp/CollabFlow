import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DashboardLayout from '../components/layout/DashboardLayout';
import { useWorkspace } from '../context/WorkspaceContext';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import api from '../utils/api';
import { 
  ArrowLeft, 
  Edit, 
  Trash2, 
  MessageSquare, 
  Calendar, 
  User as UserIcon,
  Folder,
  Activity,
  Send,
  RefreshCw,
  Clock,
  ShieldCheck
} from 'lucide-react';

const TaskDetail = () => {
  const { taskId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const socket = useSocket();
  const { currentWorkspace, projects, updateTask, deleteTask } = useWorkspace();

  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Comment state
  const [newComment, setNewComment] = useState('');
  const [commentLoading, setCommentLoading] = useState(false);

  // Edit modal state
  const [showEditModal, setShowEditModal] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editStatus, setEditStatus] = useState('');
  const [editPriority, setEditPriority] = useState('');
  const [editAssignee, setEditAssignee] = useState('');
  const [editDueDate, setEditDueDate] = useState('');
  const [editLoading, setEditLoading] = useState(false);

  const fetchTaskDetails = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/tasks/${taskId}`);
      setTask(res.data);
      setEditTitle(res.data.title);
      setEditDesc(res.data.description || '');
      setEditStatus(res.data.status);
      setEditPriority(res.data.priority);
      setEditAssignee(res.data.assignee?._id || '');
      setEditDueDate(res.data.dueDate ? res.data.dueDate.substring(0, 10) : '');
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Failed to load task details');
    } finally {
      setLoading(false);
    }
  };

  // Placed after fetchTaskDetails to avoid accessing const before declaration
  useEffect(() => {
    fetchTaskDetails();
  }, [taskId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Synchronize comment updates and task changes in real time
  useEffect(() => {
    if (!socket || !taskId) return;

    socket.on('comment:sync', (data) => {
      if (data.taskId === taskId) {
        fetchTaskDetails();
      }
    });

    socket.on('task:sync', (data) => {
      if (data.taskId === taskId || (data.task && data.task._id === taskId)) {
        if (data.action === 'delete') {
          alert('This task was deleted by another collaborator.');
          navigate('/tasks');
        } else {
          fetchTaskDetails();
        }
      }
    });

    return () => {
      socket.off('comment:sync');
      socket.off('task:sync');
    };
  }, [socket, taskId]); // eslint-disable-line react-hooks/exhaustive-deps

  const handlePostComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    setCommentLoading(true);
    try {
      const res = await api.post(`/tasks/${taskId}/comments`, { comment: newComment.trim() });
      
      setNewComment('');
      await fetchTaskDetails();

      if (socket && currentWorkspace) {
        socket.emit('comment:new', {
          workspaceId: currentWorkspace._id,
          taskId: taskId,
          comment: res.data
        });
      }
    } catch (err) {
      console.error(err);
      alert('Failed to post comment');
    } finally {
      setCommentLoading(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    if (!window.confirm('Are you sure you want to delete your comment?')) return;

    try {
      await api.delete(`/tasks/${taskId}/comments/${commentId}`);
      await fetchTaskDetails();
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || 'Failed to delete comment');
    }
  };

  const handleEditTask = async (e) => {
    e.preventDefault();
    if (!editTitle.trim()) {
      alert('Title is required');
      return;
    }

    setEditLoading(true);
    try {
      const updatedData = {
        title: editTitle.trim(),
        description: editDesc.trim(),
        status: editStatus,
        priority: editPriority,
        assigneeId: editAssignee || null,
        dueDate: editDueDate || null
      };

      await updateTask(task._id, updatedData);
      setShowEditModal(false);
      await fetchTaskDetails();
    } catch (err) {
      console.error(err);
      alert(err.message || 'Failed to update task');
    } finally {
      setEditLoading(false);
    }
  };

  const handleDeleteTask = async () => {
    if (!window.confirm('Are you sure you want to delete this task? (It will be soft-deleted)')) return;

    try {
      await deleteTask(task._id);
      navigate('/tasks');
    } catch (err) {
      console.error(err);
      alert(err.message || 'Failed to delete task');
    }
  };

  const handleRestoreTask = async () => {
    try {
      const res = await api.patch(`/tasks/${task._id}/restore`);
      setTask(res.data);
      alert('Task restored successfully');
    } catch (err) {
      console.error(err);
      alert('Failed to restore task');
    }
  };

  const getPriorityBadge = (p) => {
    switch (p) {
      case 'Critical':
        return <span className="px-2.5 py-1 text-[10px] font-bold rounded bg-red-500/10 text-red-400 border border-red-500/20">Critical</span>;
      case 'High':
        return <span className="px-2.5 py-1 text-[10px] font-bold rounded bg-orange-500/10 text-orange-400 border border-orange-500/20">High</span>;
      case 'Medium':
        return <span className="px-2.5 py-1 text-[10px] font-bold rounded bg-yellow-500/10 text-yellow-400 border border-yellow-500/20">Medium</span>;
      default:
        return <span className="px-2.5 py-1 text-[10px] font-bold rounded bg-slate-500/10 text-slate-400 border border-slate-700/20">Low</span>;
    }
  };

  const getStatusBadge = (s) => {
    switch (s) {
      case 'Completed':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">Completed</span>;
      case 'Review':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-purple-500/10 text-purple-400 border border-purple-500/20">Review</span>;
      case 'In Progress':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-yellow-500/10 text-yellow-400 border border-yellow-500/20">In Progress</span>;
      case 'To Do':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">To Do</span>;
      default:
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-slate-500/10 text-slate-400 border border-slate-500/20">Backlog</span>;
    }
  };

  const formatTimelineTime = (timestamp) => {
    const d = new Date(timestamp);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatTimelineDate = (timestamp) => {
    const d = new Date(timestamp);
    return d.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
  };

  if (loading) {
    return (
      <DashboardLayout title="Task Details">
        <div className="flex flex-col items-center justify-center h-96 space-y-3">
          <span className="w-8 h-8 border-4 border-brand-600/20 border-t-brand-600 rounded-full animate-spin" />
          <p className="text-xs text-slate-500">Loading task configurations...</p>
        </div>
      </DashboardLayout>
    );
  }

  if (error || !task) {
    return (
      <DashboardLayout title="Task Details">
        <div className="max-w-md mx-auto text-center p-8 bg-slate-900 border border-slate-800 rounded-xl space-y-4">
          <div className="text-red-500 font-bold text-sm">Error Loading Task</div>
          <p className="text-xs text-slate-400">{error || 'Task details could not be found'}</p>
          <button
            onClick={() => navigate('/tasks')}
            className="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-xs font-semibold"
          >
            Back to Tasks
          </button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title={`Task: ${task.title}`}>
      <div className="space-y-4">
        {/* Back and Status banner */}
        <div className="flex items-center justify-between">
          <button
            onClick={() => navigate('/tasks')}
            className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200 transition-colors font-medium"
          >
            <ArrowLeft size={14} />
            Back to list
          </button>
          
          <button
            onClick={fetchTaskDetails}
            className="p-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-lg text-slate-400 hover:text-slate-200 transition-colors"
            title="Refresh Details"
          >
            <RefreshCw size={14} />
          </button>
        </div>

        {task.deleted && (
          <div className="p-4 bg-red-500/10 border border-red-500/25 rounded-xl flex items-center justify-between">
            <div className="space-y-0.5">
              <span className="text-xs font-semibold text-red-400 block">Soft-deleted Task</span>
              <p className="text-[10px] text-slate-400">This task has been marked as deleted and will not show on Board layouts.</p>
            </div>
            <button
              onClick={handleRestoreTask}
              className="px-3.5 py-1.5 bg-red-600/25 hover:bg-red-600/40 text-red-300 border border-red-500/30 rounded-lg text-xs font-semibold transition-colors"
            >
              Restore Task
            </button>
          </div>
        )}

        {/* Main Details Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Left panel: Info, subtasks, comments */}
          <div className="lg:col-span-2 space-y-5">
            {/* Title / Description Card */}
            <div className="glass-panel p-6 rounded-xl space-y-4">
              <div>
                <h1 className="text-lg font-bold text-white tracking-tight">{task.title}</h1>
                <div className="flex flex-wrap items-center gap-3 mt-2 text-[10px] text-slate-500 font-semibold uppercase tracking-wider">
                  <span className="flex items-center gap-1">
                    <Folder size={12} className="text-brand-400" />
                    {task.project?.name || 'No Project'}
                  </span>
                  <span>•</span>
                  <span>ID: {task._id}</span>
                </div>
              </div>

              <div className="border-t border-slate-850 pt-4 space-y-2">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Description</h3>
                <div className="text-xs text-slate-300 leading-relaxed font-medium bg-slate-950/40 p-4 border border-slate-900 rounded-lg whitespace-pre-wrap">
                  {task.description || <span className="text-slate-500 italic">No description provided for this task.</span>}
                </div>
              </div>
            </div>

            {/* Comments System Card */}
            <div className="glass-panel p-6 rounded-xl space-y-5">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <MessageSquare size={14} className="text-brand-400" />
                Comments ({task.comments?.length || 0})
              </h3>

              {/* Comment Input */}
              <form onSubmit={handlePostComment} className="flex gap-2">
                <textarea
                  required
                  rows="2"
                  placeholder="Add a progress update comment..."
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  className="flex-1 px-3.5 py-2.5 bg-slate-950 border border-slate-800 text-slate-200 rounded-lg text-xs focus:outline-none focus:border-brand-500 font-medium resize-none"
                />
                <button
                  type="submit"
                  disabled={commentLoading || !newComment.trim()}
                  className="px-4 bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white rounded-lg flex items-center justify-center shrink-0 transition-colors"
                  title="Send Comment"
                >
                  <Send size={14} />
                </button>
              </form>

              {/* Comments Roster */}
              <div className="space-y-4 max-h-[400px] overflow-y-auto pr-1">
                {(!task.comments || task.comments.length === 0) ? (
                  <p className="text-[11px] text-slate-500 italic text-center py-4">No comments posted yet. Start the conversation!</p>
                ) : (
                  task.comments.map((c) => (
                    <div key={c._id} className="p-3 bg-slate-900/40 rounded-lg border border-slate-850/60 flex items-start gap-3">
                      <div className="w-8 h-8 rounded-full bg-brand-700/40 flex items-center justify-center text-xs font-bold text-white uppercase shrink-0 border border-brand-500/10">
                        {c.user?.name ? c.user.name.substring(0, 2) : 'CF'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-200">{c.user?.name || 'Deleted User'}</span>
                          <div className="flex items-center gap-2">
                            <span className="text-[9px] text-slate-500 font-medium">{new Date(c.timestamp).toLocaleString()}</span>
                            {c.user?._id === user?._id && (
                              <button
                                onClick={() => handleDeleteComment(c._id)}
                                className="text-slate-500 hover:text-red-400 transition-colors"
                                title="Delete comment"
                              >
                                <Trash2 size={12} />
                              </button>
                            )}
                          </div>
                        </div>
                        <p className="text-xs text-slate-300 font-medium mt-1 leading-relaxed whitespace-pre-wrap">{c.comment}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Right panel: Sidebar metadata, operations, activity logs */}
          <div className="space-y-5">
            {/* Metadata panel */}
            <div className="glass-panel p-5 rounded-xl space-y-4">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Task Attributes</h3>

              <div className="space-y-3.5 border-t border-slate-850 pt-3">
                {/* Status */}
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-450 font-medium">Status</span>
                  <div>{getStatusBadge(task.status)}</div>
                </div>

                {/* Priority */}
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-450 font-medium">Priority</span>
                  <div>{getPriorityBadge(task.priority)}</div>
                </div>

                {/* Assignee */}
                <div className="flex justify-between items-start text-xs">
                  <span className="text-slate-450 font-medium mt-1.5">Assignee</span>
                  <div className="flex items-center gap-2 bg-slate-900 border border-slate-850 px-2.5 py-1.5 rounded-lg max-w-[160px] truncate">
                    {task.assignee ? (
                      <>
                        <div className="w-5 h-5 rounded-full bg-indigo-600/30 flex items-center justify-center text-[9px] font-bold text-white shrink-0">
                          {task.assignee.name.substring(0, 2).toUpperCase()}
                        </div>
                        <span className="text-[11px] text-slate-200 font-medium truncate">{task.assignee.name}</span>
                      </>
                    ) : (
                      <span className="text-[11px] text-slate-500 italic">Unassigned</span>
                    )}
                  </div>
                </div>

                {/* Due Date */}
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-450 font-medium">Due Date</span>
                  <div className="flex items-center gap-1.5 text-slate-300 font-semibold">
                    <Calendar size={13} className="text-slate-500" />
                    <span>{task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'None'}</span>
                  </div>
                </div>

                {/* Creator */}
                <div className="flex justify-between items-center text-xs border-t border-slate-850/50 pt-3">
                  <span className="text-slate-450 font-medium">Reporter</span>
                  <div className="flex items-center gap-1.5 text-slate-400 font-semibold">
                    <UserIcon size={13} className="text-slate-500" />
                    <span>{task.creator?.name || 'System'}</span>
                  </div>
                </div>

                {/* Created / Updated info */}
                <div className="text-[10px] text-slate-500 space-y-1 pt-2 border-t border-slate-850/50">
                  <div className="flex justify-between">
                    <span>Created At</span>
                    <span>{new Date(task.createdAt).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Last Updated</span>
                    <span>{new Date(task.updatedAt).toLocaleString()}</span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-2 gap-2 pt-3 border-t border-slate-850">
                <button
                  onClick={() => setShowEditModal(true)}
                  className="px-3.5 py-2 bg-slate-900 border border-slate-800 hover:bg-slate-800 hover:border-slate-700 text-slate-200 rounded-lg text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <Edit size={12} />
                  Edit Task
                </button>
                <button
                  onClick={handleDeleteTask}
                  className="px-3.5 py-2 border border-slate-800 text-red-400 hover:bg-red-500/10 hover:border-red-500/20 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1.5"
                >
                  <Trash2 size={12} />
                  Delete
                </button>
              </div>
            </div>

            {/* Timeline Panel */}
            <div className="glass-panel p-5 rounded-xl space-y-4">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <Activity size={14} className="text-brand-400" />
                Activity Timeline
              </h3>

              <div className="flow-root relative pl-4 border-l border-slate-800/80 space-y-5 py-2 ml-2">
                {(!task.activityLogs || task.activityLogs.length === 0) ? (
                  <p className="text-[10px] text-slate-500 italic pl-1">No activities logged yet.</p>
                ) : (
                  [...task.activityLogs].reverse().map((log, idx) => (
                    <div key={log._id || idx} className="relative group">
                      {/* Timeline dot */}
                      <span className="absolute -left-[21px] top-1 mt-0.5 w-2 h-2 rounded-full bg-slate-800 group-hover:bg-brand-500 border border-slate-950 transition-colors" />
                      <div className="text-[11px] font-medium text-slate-300">
                        {log.action}
                      </div>
                      <div className="flex items-center gap-1.5 text-[9px] text-slate-500 font-semibold mt-1">
                        <Clock size={10} />
                        <span>{formatTimelineTime(log.timestamp)}</span>
                        <span>•</span>
                        <span>{formatTimelineDate(log.timestamp)}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Edit Task Modal */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div>
              <h3 className="text-base font-semibold text-white">Edit Task Parameters</h3>
              <p className="text-[10px] text-slate-450">Modify priority, assignee, status, or description logs</p>
            </div>

            <form onSubmit={handleEditTask} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-400 block mb-1">Task Title *</label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 text-slate-200 rounded-lg text-xs focus:outline-none focus:border-brand-500 font-semibold"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-400 block mb-1">Description</label>
                <textarea
                  rows="3"
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 text-slate-200 rounded-lg text-xs focus:outline-none focus:border-brand-500 font-semibold resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-400 block mb-1">Status</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 text-slate-350 rounded-lg text-xs focus:outline-none focus:border-brand-500 font-semibold"
                  >
                    <option value="Backlog">Backlog</option>
                    <option value="To Do">To Do</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Review">Review</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-400 block mb-1">Priority</label>
                  <select
                    value={editPriority}
                    onChange={(e) => setEditPriority(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 text-slate-350 rounded-lg text-xs focus:outline-none focus:border-brand-500 font-semibold"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Critical">Critical</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-400 block mb-1">Assignee</label>
                  <select
                    value={editAssignee}
                    onChange={(e) => setEditAssignee(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 text-slate-350 rounded-lg text-xs focus:outline-none focus:border-brand-500 font-semibold"
                  >
                    <option value="">-- Unassigned --</option>
                    {currentWorkspace?.members.map((m) => (
                      <option key={m.user._id} value={m.user._id}>{m.user.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-400 block mb-1">Due Date</label>
                  <input
                    type="date"
                    value={editDueDate}
                    onChange={(e) => setEditDueDate(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 text-slate-355 rounded-lg text-xs focus:outline-none focus:border-brand-500 font-semibold"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-850">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="px-4.5 py-2 border border-slate-800 text-slate-400 hover:bg-slate-850 rounded-lg text-xs font-semibold transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editLoading}
                  className="px-5 py-2 bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white rounded-lg text-xs font-semibold shadow-lg shadow-brand-500/10 transition-all"
                >
                  {editLoading ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default TaskDetail;
