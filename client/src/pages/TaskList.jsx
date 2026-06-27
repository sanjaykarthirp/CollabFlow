import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../components/layout/DashboardLayout';
import { useWorkspace } from '../context/WorkspaceContext';
import api from '../utils/api';
import { 
  Plus, 
  Search, 
  Filter, 
  ArrowUpDown, 
  ChevronLeft, 
  ChevronRight,
  Clock,
  User,
  AlertTriangle
} from 'lucide-react';

const TaskList = () => {
  const navigate = useNavigate();
  const { currentWorkspace } = useWorkspace();
  const [tasks, setTasks] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(false);

  // Filter states
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [assigneeId, setAssigneeId] = useState('');
  const [sortBy, setSortBy] = useState('createdAt:desc');
  const [limit] = useState(10);

  const fetchTasks = async () => {
    if (!currentWorkspace) return;
    setLoading(true);
    try {
      let url = `/tasks?workspaceId=${currentWorkspace._id}&page=${page}&limit=${limit}`;
      if (search.trim()) url += `&search=${encodeURIComponent(search)}`;
      if (status) url += `&status=${status}`;
      if (priority) url += `&priority=${priority}`;
      if (assigneeId) url += `&assigneeId=${assigneeId}`;
      if (sortBy) url += `&sortBy=${sortBy}`;

      const res = await api.get(url);
      if (res.data.tasks) {
        setTasks(res.data.tasks);
        setTotal(res.data.total);
        setPages(res.data.pages);
      } else {
        // Fallback in case of unpaginated array response
        setTasks(res.data);
        setTotal(res.data.length);
        setPages(1);
      }
    } catch (err) {
      console.error('Failed to load tasks', err);
    } finally {
      setLoading(false);
    }
  };

  // Placed after fetchTasks declaration to avoid accessing const before it is declared
  useEffect(() => {
    if (currentWorkspace) {
      fetchTasks();
    }
  }, [currentWorkspace, page, status, priority, assigneeId, sortBy]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchTasks();
  };

  const handleClearFilters = () => {
    setSearch('');
    setStatus('');
    setPriority('');
    setAssigneeId('');
    setSortBy('createdAt:desc');
    setPage(1);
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

  return (
    <DashboardLayout title="Tasks List">
      {!currentWorkspace ? (
        <div className="flex flex-col items-center justify-center h-96">
          <p className="text-slate-400 text-sm">Please select or create a workspace to view tasks</p>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Header Actions */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h2 className="text-base font-bold text-white">All Tasks ({total})</h2>
            <button
              onClick={() => navigate('/tasks/create')}
              className="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white font-semibold rounded-lg text-xs flex items-center gap-1.5 shadow-lg shadow-brand-500/10 transition-all self-start"
            >
              <Plus size={14} />
              Create Task
            </button>
          </div>

          {/* Filters Bar */}
          <div className="glass-panel p-4 rounded-xl space-y-3">
            <form onSubmit={handleSearchSubmit} className="flex flex-col lg:flex-row gap-3">
              {/* Search input */}
              <div className="relative flex-1">
                <Search className="absolute left-3 top-2.5 text-slate-500" size={14} />
                <input
                  type="text"
                  placeholder="Search task title, details..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-slate-950 border border-slate-800 text-slate-200 rounded-lg text-xs focus:outline-none focus:border-brand-500"
                />
              </div>

              {/* Action Filters */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 lg:w-2/3">
                <select
                  value={status}
                  onChange={(e) => { setStatus(e.target.value); setPage(1); }}
                  className="px-3 py-2 bg-slate-950 border border-slate-800 text-slate-300 rounded-lg text-xs focus:outline-none focus:border-brand-500"
                >
                  <option value="">Status (All)</option>
                  <option value="Backlog">Backlog</option>
                  <option value="To Do">To Do</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Review">Review</option>
                  <option value="Completed">Completed</option>
                </select>

                <select
                  value={priority}
                  onChange={(e) => { setPriority(e.target.value); setPage(1); }}
                  className="px-3 py-2 bg-slate-950 border border-slate-800 text-slate-300 rounded-lg text-xs focus:outline-none focus:border-brand-500"
                >
                  <option value="">Priority (All)</option>
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                  <option value="Critical">Critical</option>
                </select>

                <select
                  value={assigneeId}
                  onChange={(e) => { setAssigneeId(e.target.value); setPage(1); }}
                  className="px-3 py-2 bg-slate-950 border border-slate-800 text-slate-300 rounded-lg text-xs focus:outline-none focus:border-brand-500"
                >
                  <option value="">Assignee (All)</option>
                  {currentWorkspace.members.map((m) => (
                    <option key={m.user._id} value={m.user._id}>{m.user.name}</option>
                  ))}
                </select>

                <select
                  value={sortBy}
                  onChange={(e) => { setSortBy(e.target.value); setPage(1); }}
                  className="px-3 py-2 bg-slate-950 border border-slate-800 text-slate-300 rounded-lg text-xs focus:outline-none focus:border-brand-500"
                >
                  <option value="createdAt:desc">Created (Newest)</option>
                  <option value="createdAt:asc">Created (Oldest)</option>
                  <option value="dueDate:asc">Due Date (Soonest)</option>
                  <option value="dueDate:desc">Due Date (Furthest)</option>
                  <option value="priority:desc">Priority (High-Low)</option>
                </select>
              </div>

              <div className="flex gap-2">
                <button
                  type="submit"
                  className="px-4 py-2 bg-slate-900 border border-slate-850 hover:bg-slate-850 text-slate-200 rounded-lg text-xs font-semibold shrink-0 transition-colors"
                >
                  Search
                </button>
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="px-3 py-2 border border-slate-800 text-slate-400 hover:bg-slate-900 rounded-lg text-xs font-semibold shrink-0 transition-colors"
                >
                  Reset
                </button>
              </div>
            </form>
          </div>

          {/* Tasks Table */}
          <div className="glass-panel rounded-xl overflow-hidden">
            {loading ? (
              <div className="p-10 space-y-4">
                {[...Array(5)].map((_, idx) => (
                  <div key={idx} className="h-10 bg-slate-900/60 rounded animate-pulse" />
                ))}
              </div>
            ) : tasks.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-16 text-slate-400 space-y-3">
                <AlertTriangle size={32} className="text-slate-500" />
                <p className="text-xs">No tasks found matching current search filters</p>
                <button
                  onClick={handleClearFilters}
                  className="text-xs text-brand-400 hover:text-brand-300 font-semibold"
                >
                  Clear all filters
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-850 bg-slate-900/50">
                      <th className="px-5 py-3 text-slate-400 text-[10px] font-bold uppercase tracking-wider">Task Name</th>
                      <th className="px-5 py-3 text-slate-400 text-[10px] font-bold uppercase tracking-wider">Project</th>
                      <th className="px-5 py-3 text-slate-400 text-[10px] font-bold uppercase tracking-wider">Assignee</th>
                      <th className="px-5 py-3 text-slate-400 text-[10px] font-bold uppercase tracking-wider">Status</th>
                      <th className="px-5 py-3 text-slate-400 text-[10px] font-bold uppercase tracking-wider">Priority</th>
                      <th className="px-5 py-3 text-slate-400 text-[10px] font-bold uppercase tracking-wider">Due Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-850">
                    {tasks.map((task) => (
                      <tr
                        key={task._id}
                        onClick={() => navigate(`/tasks/${task._id}`)}
                        className="hover:bg-slate-900/40 cursor-pointer transition-colors"
                      >
                        <td className="px-5 py-4">
                          <div>
                            <span className="text-xs font-semibold text-white block hover:text-brand-400 transition-colors">
                              {task.title}
                            </span>
                            <span className="text-[10px] text-slate-500 block truncate max-w-xs mt-0.5">
                              {task.description || 'No description'}
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <span className="text-xs text-slate-300 font-medium">
                            {task.project?.name || 'N/A'}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            {task.assignee ? (
                              <>
                                <div className="w-6 h-6 rounded-full bg-indigo-600/35 flex items-center justify-center text-[10px] font-bold text-white border border-indigo-500/20">
                                  {task.assignee.name.substring(0, 2).toUpperCase()}
                                </div>
                                <span className="text-xs text-slate-300">{task.assignee.name}</span>
                              </>
                            ) : (
                              <div className="flex items-center gap-1 text-slate-500">
                                <User size={12} />
                                <span className="text-xs italic">Unassigned</span>
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          {getStatusBadge(task.status)}
                        </td>
                        <td className="px-5 py-4">
                          {getPriorityBadge(task.priority)}
                        </td>
                        <td className="px-5 py-4 text-xs text-slate-400">
                          {task.dueDate ? (
                            <div className="flex items-center gap-1">
                              <Clock size={12} className="text-slate-500" />
                              <span>{new Date(task.dueDate).toLocaleDateString()}</span>
                            </div>
                          ) : (
                            <span className="text-slate-600 italic">No limit</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination Controls */}
            {pages > 1 && (
              <div className="p-4 border-t border-slate-850 flex items-center justify-between bg-slate-900/10">
                <span className="text-[10px] text-slate-500 font-medium">
                  Showing page {page} of {pages} ({total} total tasks)
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => setPage((p) => Math.max(p - 1, 1))}
                    disabled={page === 1}
                    className="p-1.5 border border-slate-800 text-slate-400 disabled:opacity-30 disabled:hover:bg-transparent hover:bg-slate-900 rounded transition-colors"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    onClick={() => setPage((p) => Math.min(p + 1, pages))}
                    disabled={page === pages}
                    className="p-1.5 border border-slate-800 text-slate-400 disabled:opacity-30 disabled:hover:bg-transparent hover:bg-slate-900 rounded transition-colors"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default TaskList;
