import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DashboardLayout from '../components/layout/DashboardLayout';
import { useWorkspace } from '../context/WorkspaceContext';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import { 
  Sparkles, 
  User, 
  Calendar, 
  AlertTriangle, 
  Edit3, 
  Trash2, 
  Archive,
  Search,
  CheckCircle,
  Clock,
  Layers,
  ArrowLeft,
  Paperclip
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip,
  Legend
} from 'recharts';

const ProjectDetail = () => {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const { 
    currentWorkspace, 
    tasks, 
    projects, 
    updateProject, 
    deleteProject, 
    updateTask,
    deleteTask
  } = useWorkspace();

  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Editing Project Modal state
  const [showEditModal, setShowEditModal] = useState(false);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editPriority, setEditPriority] = useState('Medium');
  const [editStatus, setEditStatus] = useState('Planning');
  const [editEndDate, setEditEndDate] = useState('');
  const [editManager, setEditManager] = useState('');

  // Sorters/Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [sortField, setSortField] = useState('title');

  // Task Details Modal (embedded for direct task management from details page)
  const [activeTask, setActiveTask] = useState(null);
  const [commentContent, setCommentContent] = useState('');
  const [taskComments, setTaskComments] = useState([]);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  const [uploading, setUploading] = useState(false);

  // AI Summary states
  const [aiSummary, setAiSummary] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);

  useEffect(() => {
    const fetchProj = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await api.get(`/projects/${projectId}`);
        setProject(res.data);
        
        // Seed edit form values
        setEditName(res.data.name);
        setEditDesc(res.data.description || '');
        setEditPriority(res.data.priority);
        setEditStatus(res.data.status);
        setEditEndDate(res.data.endDate ? new Date(res.data.endDate).toISOString().split('T')[0] : '');
        setEditManager(res.data.manager?._id || '');
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to fetch project specifications');
      } finally {
        setLoading(false);
      }
    };
    fetchProj();
  }, [projectId, projects]);

  if (loading) {
    return (
      <DashboardLayout title="Loading Project Details...">
        <div className="flex flex-col items-center justify-center h-96 gap-3">
          <span className="w-8 h-8 border-4 border-brand-600/20 border-t-brand-600 rounded-full animate-spin" />
          <span className="text-xs text-slate-500">Retrieving project parameters...</span>
        </div>
      </DashboardLayout>
    );
  }

  if (error || !project) {
    return (
      <DashboardLayout title="Project Error">
        <div className="flex flex-col items-center justify-center h-96 gap-4 text-center">
          <AlertTriangle className="text-yellow-500" size={48} />
          <p className="text-sm text-slate-400 max-w-sm">{error || 'Project not found'}</p>
          <button 
            onClick={() => navigate('/')}
            className="px-4 py-2 bg-slate-900 border border-slate-800 text-slate-300 rounded-lg text-xs font-semibold flex items-center gap-1.5"
          >
            <ArrowLeft size={14} />
            Back to Dashboard
          </button>
        </div>
      </DashboardLayout>
    );
  }

  // Filter project-specific tasks
  const projectTasks = tasks.filter(t => t.project?._id === projectId || t.project === projectId);
  
  // Progress metrics calculation
  const totalTasks = projectTasks.length;
  const completedTasks = projectTasks.filter(t => t.status === 'Completed').length;
  const pendingTasks = totalTasks - completedTasks;
  const progressPercent = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  
  const today = new Date();
  const overdueTasks = projectTasks.filter(t => 
    t.status !== 'Completed' && t.dueDate && new Date(t.dueDate) < today
  ).length;

  // Inferred Team Members (manager + unique assignees)
  const taskAssignees = projectTasks
    .map(t => t.assignee)
    .filter(Boolean)
    // De-duplicate by ID
    .filter((v, i, a) => a.findIndex(t => t._id === v._id) === i);

  // Edit Project submit
  const handleEditProjectSubmit = async (e) => {
    e.preventDefault();
    if (!editName || !editManager) return;
    try {
      const updated = await updateProject(projectId, {
        name: editName,
        description: editDesc,
        priority: editPriority,
        status: editStatus,
        endDate: editEndDate || null,
        managerId: editManager
      });
      setProject(updated);
      setShowEditModal(false);
      alert('Project settings successfully updated');
    } catch (err) {
      alert(err.message);
    }
  };

  // Delete Project
  const handleDeleteProject = async () => {
    if (confirm('CAUTION: Deleting this project will remove all associated task boards. Proceed?')) {
      try {
        await deleteProject(projectId);
        navigate('/');
        alert('Project successfully removed');
      } catch (err) {
        alert(err.message);
      }
    }
  };

  // Archive Project
  const handleArchiveProject = async () => {
    try {
      const updated = await updateProject(projectId, { status: 'Archived' });
      setProject(updated);
      alert('Project status set to Archived');
    } catch (err) {
      alert(err.message);
    }
  };

  // Ask Gemini Summary
  const askGemini = async () => {
    setAiLoading(true);
    setAiSummary(null);
    try {
      const res = await api.post(`/ai/project-summary/${projectId}`);
      // Parse layout or output it directly
      setAiSummary(res.data.summary);
    } catch (err) {
      console.error(err);
      setAiSummary('Failed to process. Please check Gemini keys.');
    } finally {
      setAiLoading(false);
    }
  };

  // Sort & Filter task rows
  const sortedTasks = [...projectTasks]
    .filter(t => {
      const matchesSearch = t.title.toLowerCase().includes(search.toLowerCase()) ||
                            (t.description || '').toLowerCase().includes(search.toLowerCase());
      const matchesStatus = statusFilter ? t.status === statusFilter : true;
      const matchesPriority = priorityFilter ? t.priority === priorityFilter : true;
      return matchesSearch && matchesStatus && matchesPriority;
    })
    .sort((a, b) => {
      if (sortField === 'title') return a.title.localeCompare(b.title);
      if (sortField === 'priority') return a.priority.localeCompare(b.priority);
      if (sortField === 'status') return a.status.localeCompare(b.status);
      return 0;
    });

  // Recharts configurations
  const priorityChartData = [
    { name: 'Critical', value: projectTasks.filter(t => t.priority === 'Critical').length || 0 },
    { name: 'High', value: projectTasks.filter(t => t.priority === 'High').length || 0 },
    { name: 'Medium', value: projectTasks.filter(t => t.priority === 'Medium').length || 0 },
    { name: 'Low', value: projectTasks.filter(t => t.priority === 'Low').length || 0 }
  ].filter(p => p.value > 0);

  const PRIORITY_COLORS = ['#ef4444', '#f97316', '#eab308', '#3b82f6'];

  const statusChartData = [
    { name: 'Completed', count: completedTasks },
    { name: 'Pending', count: pendingTasks },
    { name: 'Overdue', count: overdueTasks }
  ];

  // Visual ProgressBar representation
  const renderVisualProgressBar = () => {
    const barsCount = 20;
    const completedBars = Math.round((progressPercent / 100) * barsCount);
    const barsString = '█'.repeat(completedBars) + '░'.repeat(barsCount - completedBars);
    return (
      <div className="font-mono text-brand-400 text-xs tracking-wider">
        {barsString} <span className="font-semibold text-white ml-2">{progressPercent}%</span>
      </div>
    );
  };

  return (
    <DashboardLayout title={`Project Detail: ${project.name}`}>
      <div className="space-y-6">
        
        {/* SECTION 1: PROJECT HEADER */}
        <div className="glass-panel p-6 rounded-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="space-y-1 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                project.priority === 'High' ? 'bg-red-500/10 text-red-400 border border-red-500/20' :
                project.priority === 'Medium' ? 'bg-yellow-500/10 text-yellow-500 border border-yellow-500/20' :
                'bg-blue-500/10 text-blue-400 border border-blue-500/20'
              }`}>
                {project.priority} Priority
              </span>
              <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                project.status === 'Active' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                project.status === 'Archived' ? 'bg-slate-800 text-slate-400' :
                'bg-slate-900 border border-slate-800 text-slate-300'
              }`}>
                {project.status}
              </span>
            </div>
            <h2 className="text-lg font-bold text-white tracking-wide mt-1.5">{project.name}</h2>
            <p className="text-xs text-slate-400 max-w-2xl">{project.description || 'No project description added.'}</p>
            
            <div className="flex flex-wrap gap-4 text-[10px] text-slate-500 font-semibold pt-1">
              <span className="flex items-center gap-1">
                <Calendar size={12} className="text-brand-400" />
                Start: {project.startDate ? new Date(project.startDate).toLocaleDateString() : 'N/A'}
              </span>
              <span className="flex items-center gap-1">
                <Calendar size={12} className="text-brand-400" />
                End: {project.endDate ? new Date(project.endDate).toLocaleDateString() : 'No deadline set'}
              </span>
            </div>
          </div>

          {/* Action Header controls */}
          {['Super Admin', 'Project Manager'].includes(currentUser?.role) && (
            <div className="flex gap-2 shrink-0">
              <button
                onClick={() => setShowEditModal(true)}
                className="p-2 border border-slate-800 hover:bg-slate-850 text-slate-300 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <Edit3 size={14} />
                Edit Settings
              </button>
              <button
                onClick={handleArchiveProject}
                disabled={project.status === 'Archived'}
                className="p-2 border border-slate-800 hover:bg-slate-850 text-slate-450 hover:text-slate-300 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-40"
              >
                <Archive size={14} />
                Archive
              </button>
              <button
                onClick={handleDeleteProject}
                className="p-2 border border-red-500/10 hover:bg-red-550/10 text-red-400 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <Trash2 size={14} />
                Delete Project
              </button>
            </div>
          )}
        </div>

        {/* LOWER SPLIT LAYOUT BLOCK */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* LEFT 2 COLS: Progress, Team, Task Table */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* SECTION 2: PROGRESS OVERVIEW */}
            <div className="glass-panel p-5 rounded-xl space-y-3">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Progress Overview</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
                <div className="bg-slate-950/40 p-3 rounded-lg border border-slate-850">
                  <span className="text-[10px] text-slate-500 font-bold uppercase">Total Tasks</span>
                  <p className="text-lg font-bold text-white mt-1">{totalTasks}</p>
                </div>
                <div className="bg-slate-950/40 p-3 rounded-lg border border-slate-850">
                  <span className="text-[10px] text-emerald-500 font-bold uppercase">Completed</span>
                  <p className="text-lg font-bold text-emerald-400 mt-1">{completedTasks}</p>
                </div>
                <div className="bg-slate-950/40 p-3 rounded-lg border border-slate-850">
                  <span className="text-[10px] text-yellow-500 font-bold uppercase">Pending</span>
                  <p className="text-lg font-bold text-yellow-500 mt-1">{pendingTasks}</p>
                </div>
                <div className="bg-slate-950/40 p-3 rounded-lg border border-slate-850">
                  <span className="text-[10px] text-red-400 font-bold uppercase">Overdue</span>
                  <p className="text-lg font-bold text-red-400 mt-1">{overdueTasks}</p>
                </div>
              </div>

              {/* Styled recruiter progress bar */}
              <div className="flex items-center justify-between pt-2">
                <span className="text-[10px] text-slate-450 font-bold">Workspace Sprint Completion</span>
                {renderVisualProgressBar()}
              </div>
            </div>

            {/* SECTION 4: TASK LIST TABLE */}
            <div className="glass-panel rounded-xl overflow-hidden">
              <div className="p-4 border-b border-slate-850 bg-slate-900/20 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Project Backlog Task List</h3>
                
                {/* Searching, sorting controls */}
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <div className="relative flex-1 sm:flex-none">
                    <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-550">
                      <Search size={12} />
                    </span>
                    <input
                      type="text"
                      placeholder="Find tasks..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className="pl-8 pr-2.5 py-1 bg-slate-950 border border-slate-800 text-slate-200 rounded-lg text-[11px] focus:outline-none w-full sm:w-36"
                    />
                  </div>
                  
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="px-2 py-1 bg-slate-950 border border-slate-800 text-slate-300 rounded text-[10px] focus:outline-none"
                  >
                    <option value="">All Status</option>
                    <option value="Backlog">Backlog</option>
                    <option value="To Do">To Do</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Review">Review</option>
                    <option value="Completed">Completed</option>
                  </select>

                  <select
                    value={sortField}
                    onChange={(e) => setSortField(e.target.value)}
                    className="px-2 py-1 bg-slate-950 border border-slate-800 text-slate-300 rounded text-[10px] focus:outline-none"
                  >
                    <option value="title">Sort: Title</option>
                    <option value="status">Sort: Status</option>
                    <option value="priority">Sort: Priority</option>
                  </select>
                </div>
              </div>

              {/* Table rendering */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-850 text-slate-550 font-bold uppercase text-[9px]">
                      <th className="p-3">Task Name</th>
                      <th className="p-3">Assignee</th>
                      <th className="p-3">Priority</th>
                      <th className="p-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-850/50">
                    {sortedTasks.map((t) => (
                      <tr 
                        key={t._id} 
                        onClick={() => navigate(`/tasks/${t._id}`)}
                        className="hover:bg-slate-900/10 cursor-pointer transition-colors"
                      >
                        <td className="p-3 font-medium text-slate-200">{t.title}</td>
                        <td className="p-3">
                          {t.assignee ? (
                            <div className="flex items-center gap-1.5">
                              <div className="w-5 h-5 rounded-full bg-indigo-600 flex items-center justify-center font-bold text-[9px] text-white uppercase">
                                {t.assignee.name.charAt(0)}
                              </div>
                              <span className="text-slate-350">{t.assignee.name}</span>
                            </div>
                          ) : (
                            <span className="text-slate-500 italic">Unassigned</span>
                          )}
                        </td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                            t.priority === 'Critical' ? 'bg-red-500/15 text-red-400 border border-red-500/20' :
                            t.priority === 'High' ? 'bg-orange-500/15 text-orange-400 border border-orange-500/20' :
                            t.priority === 'Medium' ? 'bg-yellow-500/15 text-yellow-500 border border-yellow-500/20' :
                            'bg-blue-500/15 text-blue-400 border border-blue-500/25'
                          }`}>
                            {t.priority}
                          </span>
                        </td>
                        <td className="p-3">
                          <span className="text-[10px] text-slate-300 font-semibold">{t.status}</span>
                        </td>
                      </tr>
                    ))}
                    {sortedTasks.length === 0 && (
                      <tr>
                        <td colSpan={4} className="p-8 text-center text-slate-500">No tasks match selected filter criteria.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

          </div>

          {/* RIGHT 1 COL: Manager/Team, Analytics, Gemini AI */}
          <div className="space-y-6">
            
            {/* SECTION 3: MANAGER & TEAM */}
            <div className="glass-panel p-5 rounded-xl space-y-4">
              {/* Manager Card */}
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-500 block mb-2">Project Manager</span>
                <div className="flex items-center gap-2.5 bg-slate-950/40 p-2.5 rounded-xl border border-slate-850">
                  <div className="w-8 h-8 rounded-full bg-brand-700 flex items-center justify-center font-bold text-white text-xs uppercase">
                    {project.manager?.name.substring(0, 2)}
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-slate-200">{project.manager?.name}</h4>
                    <span className="text-[9px] text-slate-500">{project.manager?.email}</span>
                  </div>
                </div>
              </div>

              {/* Team list */}
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-500 block mb-2">Team Members ({taskAssignees.length})</span>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {taskAssignees.map(member => (
                    <div key={member._id} className="flex items-center gap-2 py-1">
                      <div className="w-6 h-6 rounded-full bg-slate-850 border border-slate-800 flex items-center justify-center font-bold text-[9px] text-brand-400 uppercase">
                        {member.name.substring(0, 2)}
                      </div>
                      <span className="text-xs text-slate-300 font-medium">{member.name}</span>
                    </div>
                  ))}
                  {taskAssignees.length === 0 && (
                    <p className="text-[10px] text-slate-550 italic">Assign tasks to developers to add them to the team roster.</p>
                  )}
                </div>
              </div>
            </div>

            {/* SECTION 5: GEMINI AI */}
            <div className="glass-panel p-5 rounded-xl border-brand-500/20 bg-gradient-to-br from-slate-900 to-brand-950/10 space-y-4">
              <h3 className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                <Sparkles size={14} className="text-brand-400 animate-pulse" />
                Gemini AI Summary
              </h3>
              
              <button
                onClick={askGemini}
                disabled={aiLoading}
                className="w-full py-2 bg-brand-600 hover:bg-brand-500 disabled:opacity-40 text-white text-xs font-bold rounded-lg transition-all shadow-lg shadow-brand-500/10 flex items-center justify-center gap-1.5"
              >
                {aiLoading ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                    Consulting Gemini...
                  </>
                ) : (
                  <>
                    <Sparkles size={13} />
                    Ask Gemini
                  </>
                )}
              </button>

              {aiSummary && (
                <div className="bg-slate-950/80 border border-slate-850 p-4 rounded-xl text-xs text-slate-300 leading-relaxed whitespace-pre-line prose prose-invert">
                  {aiSummary}
                </div>
              )}
            </div>

            {/* SECTION 6: ANALYTICS CHARTS */}
            <div className="glass-panel p-5 rounded-xl space-y-4">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Priority Distribution</h3>
              
              {priorityChartData.length === 0 ? (
                <div className="text-center text-[10px] text-slate-600 py-6">No priority statistics available.</div>
              ) : (
                <div className="h-44 flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={priorityChartData}
                        cx="50%"
                        cy="50%"
                        outerRadius={55}
                        dataKey="value"
                      >
                        {priorityChartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={PRIORITY_COLORS[index % PRIORITY_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: 8, fontSize: 10 }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}

              {/* Legends */}
              <div className="flex justify-center gap-3 text-[9px] border-t border-slate-850 pt-3">
                {priorityChartData.map((item, idx) => (
                  <div key={item.name} className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: PRIORITY_COLORS[idx] }} />
                    <span className="text-slate-400 font-semibold uppercase">{item.name} ({item.value})</span>
                  </div>
                ))}
              </div>
            </div>

          </div>

        </div>

      </div>

      {/* EDIT PROJECT DETAILS MODAL */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-2xl">
            <h3 className="text-sm font-bold text-white mb-4">Modify Project settings</h3>
            <form onSubmit={handleEditProjectSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-400 block mb-1">Project Name</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 text-slate-200 rounded-lg text-xs focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-400 block mb-1">Description</label>
                <textarea
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 text-slate-200 rounded-lg text-xs h-16 focus:outline-none resize-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-400 block mb-1">Priority</label>
                  <select
                    value={editPriority}
                    onChange={(e) => setEditPriority(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 text-slate-300 rounded-lg text-xs focus:outline-none"
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-400 block mb-1">Status</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 text-slate-300 rounded-lg text-xs focus:outline-none"
                  >
                    <option value="Planning">Planning</option>
                    <option value="Active">Active</option>
                    <option value="Paused">Paused</option>
                    <option value="Completed">Completed</option>
                    <option value="Archived">Archived</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-400 block mb-1">Deadline Date</label>
                  <input
                    type="date"
                    value={editEndDate}
                    onChange={(e) => setEditEndDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 text-slate-300 rounded-lg text-xs focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-400 block mb-1">Project Manager</label>
                  <select
                    required
                    value={editManager}
                    onChange={(e) => setEditManager(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 text-slate-300 rounded-lg text-xs focus:outline-none"
                  >
                    {currentWorkspace.members.map((m) => (
                      <option key={m.user._id} value={m.user._id}>{m.user.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="px-4 py-2 border border-slate-800 text-slate-400 hover:bg-slate-850 rounded-lg text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-xs font-semibold"
                >
                  Update Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EMBEDDED TASK DETAIL MODAL */}
      {activeTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-4xl bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-2xl grid grid-cols-1 lg:grid-cols-3 gap-6 max-h-[90vh] overflow-y-auto">
            <div className="lg:col-span-2 space-y-6">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-500">Backlog item details</span>
                <h3 className="text-base font-bold text-white mt-1">{activeTask.title}</h3>
                <p className="text-xs text-slate-400 mt-2 bg-slate-950/40 p-3 rounded-lg border border-slate-850 leading-relaxed whitespace-pre-wrap">
                  {activeTask.description || 'No description provided.'}
                </p>
              </div>
              <div className="flex justify-end pt-4 border-t border-slate-850">
                <button
                  onClick={() => setActiveTask(null)}
                  className="px-4 py-2 bg-slate-900 border border-slate-800 text-slate-350 rounded-lg text-xs font-bold"
                >
                  Close Details
                </button>
              </div>
            </div>
            <div className="space-y-4 bg-slate-950/30 p-4 border border-slate-850 rounded-xl self-start">
              <div>
                <label className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 block mb-1">Status</label>
                <select
                  value={activeTask.status}
                  onChange={(e) => {
                    updateTask(activeTask._id, { status: e.target.value })
                      .then((updated) => {
                        setActiveTask(updated);
                        // Refresh state project tasks
                        projects.forEach(p => {
                          if (p._id === projectId) setProject(p);
                        });
                      });
                  }}
                  className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-800 text-slate-200 rounded-lg text-xs focus:outline-none cursor-pointer"
                >
                  <option value="Backlog">Backlog</option>
                  <option value="To Do">To Do</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Review">Review</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 block mb-1">Priority</label>
                <select
                  value={activeTask.priority}
                  onChange={(e) => {
                    updateTask(activeTask._id, { priority: e.target.value })
                      .then((updated) => setActiveTask(updated));
                  }}
                  className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-800 text-slate-200 rounded-lg text-xs focus:outline-none cursor-pointer"
                >
                  <option value="Critical">Critical</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      )}

    </DashboardLayout>
  );
};

export default ProjectDetail;
