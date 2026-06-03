import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../components/layout/DashboardLayout';
import { useWorkspace } from '../context/WorkspaceContext';
import { ArrowLeft, Sparkles } from 'lucide-react';

const TaskCreate = () => {
  const navigate = useNavigate();
  const { currentWorkspace, projects, createTask } = useWorkspace();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [projectId, setProjectId] = useState('');
  const [assigneeId, setAssigneeId] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [dueDate, setDueDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!title.trim()) {
      setError('Task title is required');
      return;
    }
    if (!projectId) {
      setError('Please select a project');
      return;
    }

    setLoading(true);
    try {
      const taskData = {
        title: title.trim(),
        description: description.trim(),
        projectId,
        assigneeId: assigneeId || null,
        priority,
        dueDate: dueDate || null
      };

      const newTask = await createTask(taskData);
      // Navigate to the newly created task's detail page
      if (newTask && newTask._id) {
        navigate(`/tasks/${newTask._id}`);
      } else {
        navigate('/tasks');
      }
    } catch (err) {
      console.error(err);
      setError(err.message || 'Failed to create task. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout title="Create New Task">
      {!currentWorkspace ? (
        <div className="flex flex-col items-center justify-center h-96">
          <p className="text-slate-400 text-sm">Please select or create a workspace to manage tasks</p>
        </div>
      ) : (
        <div className="max-w-2xl mx-auto space-y-4">
          {/* Back button */}
          <button
            onClick={() => navigate('/tasks')}
            className="flex items-center gap-1.5 text-xs text-slate-450 hover:text-slate-200 transition-colors font-medium"
          >
            <ArrowLeft size={14} />
            Back to list
          </button>

          <div className="glass-panel p-6 rounded-xl space-y-6">
            <div>
              <h2 className="text-base font-bold text-white">Create Task</h2>
              <p className="text-[11px] text-slate-450 mt-0.5">Register a new task card in your active workspace</p>
            </div>

            {error && (
              <div className="p-3.5 bg-red-500/10 border border-red-500/25 rounded-lg text-xs text-red-400 font-medium">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Task Title */}
              <div>
                <label className="text-xs font-bold text-slate-400 block mb-1">Task Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Implement refresh tokens flow"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 text-slate-200 rounded-lg text-xs focus:outline-none focus:border-brand-500 font-medium"
                />
              </div>

              {/* Description */}
              <div>
                <label className="text-xs font-bold text-slate-400 block mb-1">Description</label>
                <textarea
                  placeholder="Add detailed task specifications..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 text-slate-200 rounded-lg text-xs h-28 focus:outline-none focus:border-brand-500 resize-none font-medium"
                />
              </div>

              {/* Project & Assignee dropdowns */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-400 block mb-1">Project Target *</label>
                  <select
                    required
                    value={projectId}
                    onChange={(e) => setProjectId(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 text-slate-350 rounded-lg text-xs focus:outline-none focus:border-brand-500 font-semibold"
                  >
                    <option value="">-- Choose Project --</option>
                    {projects.map((p) => (
                      <option key={p._id} value={p._id}>{p.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-400 block mb-1">Assign User</label>
                  <select
                    value={assigneeId}
                    onChange={(e) => setAssigneeId(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 text-slate-350 rounded-lg text-xs focus:outline-none focus:border-brand-500 font-semibold"
                  >
                    <option value="">-- Unassigned --</option>
                    {currentWorkspace.members.map((m) => (
                      <option key={m.user._id} value={m.user._id}>{m.user.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Priority & Due Date */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-400 block mb-1">Priority</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 text-slate-350 rounded-lg text-xs focus:outline-none focus:border-brand-500 font-semibold"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Critical">Critical</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-400 block mb-1">Due Date</label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 text-slate-350 rounded-lg text-xs focus:outline-none focus:border-brand-500 font-semibold"
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-850">
                <button
                  type="button"
                  onClick={() => navigate('/tasks')}
                  className="px-4.5 py-2 border border-slate-800 text-slate-400 hover:bg-slate-900 rounded-lg text-xs font-semibold transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2 bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white rounded-lg text-xs font-semibold shadow-lg shadow-brand-500/10 transition-all flex items-center gap-1.5"
                >
                  {loading ? 'Creating...' : 'Create Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default TaskCreate;
