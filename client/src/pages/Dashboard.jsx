import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../components/layout/DashboardLayout';
import { useWorkspace } from '../context/WorkspaceContext';
import api from '../utils/api';
import { 
  Briefcase, 
  Users, 
  CheckCircle2, 
  Clock, 
  Sparkles, 
  FileText, 
  ChevronRight,
  TrendingUp,
  AlertTriangle,
  ShieldAlert,
  CheckSquare
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  BarChart, 
  Bar, 
  Cell,
  PieChart,
  Pie
} from 'recharts';

const Dashboard = () => {
  const navigate = useNavigate();
  const { currentWorkspace, projects, tasks, onlineMembers } = useWorkspace();
  const [metrics, setMetrics] = useState({
    totalProjects: 0,
    activeMembers: 0,
    totalTasks: 0,
    completedTasks: 0,
    pendingTasks: 0,
    overdueTasks: 0,
    criticalTasks: 0
  });
  const [activities, setActivities] = useState([]);
  const [aiSummary, setAiSummary] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [selectedProjectForSummary, setSelectedProjectForSummary] = useState('');

  const fetchActivities = async () => {
    if (!currentWorkspace) return;
    try {
      const res = await api.get(`/workspaces/${currentWorkspace._id}/activities`);
      setActivities(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  // Placed after fetchActivities declaration to avoid accessing const before it is declared
  useEffect(() => {
    if (currentWorkspace) {
      const totalProjects = projects.length;
      const activeMembers = currentWorkspace.members.length;
      const totalTasks = tasks.length;
      const completedTasks = tasks.filter(t => t.status === 'Completed').length;
      const pendingTasks = totalTasks - completedTasks;
      const today = new Date();
      const overdueTasks = tasks.filter(t => t.status !== 'Completed' && t.dueDate && new Date(t.dueDate) < today).length;
      const criticalTasks = tasks.filter(t => t.priority === 'Critical').length;

      setMetrics({ totalProjects, activeMembers, totalTasks, completedTasks, pendingTasks, overdueTasks, criticalTasks });
      fetchActivities();
    }
  }, [currentWorkspace, projects, tasks]); // eslint-disable-line react-hooks/exhaustive-deps

  const generateAiSummary = async () => {
    if (!selectedProjectForSummary) return;
    setAiLoading(true);
    setAiSummary('');
    try {
      const res = await api.post(`/ai/project-summary/${selectedProjectForSummary}`);
      setAiSummary(res.data.summary);
    } catch (err) {
      console.error(err);
      setAiSummary('Failed to call Gemini AI model. Please verify your internet connection or backend credentials.');
    } finally {
      setAiLoading(false);
    }
  };

  // Recharts Chart configurations
  const activityTrendData = [
    { name: 'Mon', completed: 4, created: 6 },
    { name: 'Tue', completed: 7, created: 5 },
    { name: 'Wed', completed: 5, created: 8 },
    { name: 'Thu', completed: 9, created: 4 },
    { name: 'Fri', completed: 12, created: 7 },
    { name: 'Sat', completed: 3, created: 2 },
    { name: 'Sun', completed: 6, created: 3 }
  ];

  // Group status distribution
  const statusDistribution = [
    { name: 'Backlog', value: tasks.filter(t => t.status === 'Backlog').length || 1 },
    { name: 'To Do', value: tasks.filter(t => t.status === 'To Do').length || 2 },
    { name: 'In Progress', value: tasks.filter(t => t.status === 'In Progress').length || 4 },
    { name: 'Review', value: tasks.filter(t => t.status === 'Review').length || 1 },
    { name: 'Completed', value: tasks.filter(t => t.status === 'Completed').length || 3 }
  ];

  const STATUS_COLORS = ['#475569', '#3b82f6', '#eab308', '#a855f7', '#10b981'];

  return (
    <DashboardLayout title="Overview Dashboard">
      {!currentWorkspace ? (
        <div className="flex flex-col items-center justify-center h-96">
          <p className="text-slate-400 text-sm">Please select or create a workspace to view dashboard</p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Metrics Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            <div className="glass-panel p-4.5 rounded-xl flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Total Tasks</span>
                <h3 className="text-xl font-bold text-white mt-1">{metrics.totalTasks}</h3>
              </div>
              <div className="w-9 h-9 rounded-lg bg-indigo-650/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                <CheckSquare size={18} />
              </div>
            </div>

            <div className="glass-panel p-4.5 rounded-xl flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Completed</span>
                <h3 className="text-xl font-bold text-emerald-400 mt-1">{metrics.completedTasks}</h3>
              </div>
              <div className="w-9 h-9 rounded-lg bg-emerald-650/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                <CheckCircle2 size={18} />
              </div>
            </div>

            <div className="glass-panel p-4.5 rounded-xl flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Pending</span>
                <h3 className="text-xl font-bold text-yellow-500 mt-1">{metrics.pendingTasks}</h3>
              </div>
              <div className="w-9 h-9 rounded-lg bg-yellow-650/10 border border-yellow-500/20 flex items-center justify-center text-yellow-500">
                <Clock size={18} />
              </div>
            </div>

            <div className="glass-panel p-4.5 rounded-xl flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Overdue Tasks</span>
                <h3 className={`text-xl font-bold mt-1 ${metrics.overdueTasks > 0 ? 'text-red-400' : 'text-slate-400'}`}>{metrics.overdueTasks}</h3>
              </div>
              <div className={`w-9 h-9 rounded-lg border flex items-center justify-center ${metrics.overdueTasks > 0 ? 'bg-red-950/15 border-red-500/20 text-red-400' : 'bg-slate-900 border-slate-800 text-slate-500'}`}>
                <AlertTriangle size={18} />
              </div>
            </div>

            <div className="glass-panel p-4.5 rounded-xl flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Critical Tasks</span>
                <h3 className={`text-xl font-bold mt-1 ${metrics.criticalTasks > 0 ? 'text-rose-400' : 'text-slate-400'}`}>{metrics.criticalTasks}</h3>
              </div>
              <div className={`w-9 h-9 rounded-lg border flex items-center justify-center ${metrics.criticalTasks > 0 ? 'bg-rose-950/15 border-rose-500/20 text-rose-400' : 'bg-slate-900 border-slate-800 text-slate-500'}`}>
                <ShieldAlert size={18} />
              </div>
            </div>
          </div>

          {/* AI Project Assistant Section */}
          <div className="glass-panel p-6 rounded-xl border-brand-500/20 relative overflow-hidden bg-gradient-to-br from-slate-900/90 to-brand-950/20">
            <div className="absolute top-0 right-0 p-6 opacity-[0.03] pointer-events-none">
              <Sparkles size={120} />
            </div>
            
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                  <Sparkles size={16} className="text-brand-400 animate-pulse" />
                  Gemini AI Project Assistant
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">Select an active project to generate an AI sprint status report</p>
              </div>

              <div className="flex gap-2 shrink-0">
                <select
                  value={selectedProjectForSummary}
                  onChange={(e) => setSelectedProjectForSummary(e.target.value)}
                  className="px-3 py-1.5 bg-slate-950 border border-slate-800 text-slate-300 rounded-lg text-xs focus:outline-none focus:border-brand-500"
                >
                  <option value="">-- Choose Project --</option>
                  {projects.map((p) => (
                    <option key={p._id} value={p._id}>{p.name}</option>
                  ))}
                </select>
                <button
                  onClick={generateAiSummary}
                  disabled={aiLoading || !selectedProjectForSummary}
                  className="px-3.5 py-1.5 bg-brand-600 hover:bg-brand-500 disabled:opacity-40 text-white font-semibold rounded-lg text-xs flex items-center gap-1.5 shadow-lg shadow-brand-500/15 transition-all"
                >
                  {aiLoading ? (
                    <>
                      <span className="w-3.5 h-3.5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                      Analyzing...
                    </>
                  ) : (
                    <>
                      <Sparkles size={13} />
                      Generate Summary
                    </>
                  )}
                </button>
              </div>
            </div>

            {aiSummary && (
              <div className="bg-slate-950/80 border border-slate-850 rounded-xl p-4 mt-3 prose prose-invert max-w-none text-xs text-slate-300 leading-relaxed whitespace-pre-line">
                {aiSummary}
              </div>
            )}
          </div>

          {/* Charts Visual Block */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Completion Trend */}
            <div className="glass-panel p-5 rounded-xl lg:col-span-2">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-1.5">
                <TrendingUp size={14} className="text-brand-400" />
                Team Sprint Velocity (Completion Trend)
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={activityTrendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="completedGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="createdGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="name" stroke="#64748b" fontSize={10} tickLine={false} />
                    <YAxis stroke="#64748b" fontSize={10} tickLine={false} />
                    <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: 8, fontSize: 11 }} />
                    <Area type="monotone" dataKey="completed" name="Completed Tasks" stroke="#10b981" fillOpacity={1} fill="url(#completedGrad)" strokeWidth={2} />
                    <Area type="monotone" dataKey="created" name="Created Tasks" stroke="#3b82f6" fillOpacity={1} fill="url(#createdGrad)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Task Status Distribution */}
            <div className="glass-panel p-5 rounded-xl">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">
                Workspace Task Statuses
              </h3>
              <div className="h-60 flex items-center justify-center relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusDistribution}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {statusDistribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={STATUS_COLORS[index % STATUS_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: 8, fontSize: 11 }} />
                  </PieChart>
                </ResponsiveContainer>
                {/* Custom absolute center metrics text */}
                <div className="absolute text-center">
                  <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Total Tasks</span>
                  <p className="text-2xl font-extrabold text-white leading-none mt-1">{tasks.length}</p>
                </div>
              </div>

              {/* Legends list */}
              <div className="grid grid-cols-2 gap-2 mt-2">
                {statusDistribution.map((item, idx) => (
                  <div key={item.name} className="flex items-center gap-1.5 text-[10px]">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: STATUS_COLORS[idx] }} />
                    <span className="text-slate-400 font-medium truncate">{item.name} ({item.value})</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Lower layout block: Recent Activities Timeline, Project Progress, Active Users Presence */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Recent activity timeline */}
            <div className="glass-panel p-5 rounded-xl flex flex-col h-[400px]">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4 shrink-0">Recent Activity Feed</h3>
              <div className="space-y-4 overflow-y-auto pr-1 flex-1">
                {activities.map((act) => (
                  <div key={act._id} className="flex gap-3 text-xs leading-relaxed border-b border-slate-900/50 pb-2.5 last:border-0">
                    <div className="w-7 h-7 rounded-full bg-indigo-650/15 border border-indigo-500/20 flex items-center justify-center font-bold text-[10px] text-indigo-400 uppercase shrink-0">
                      {act.user?.name ? act.user.name.substring(0, 2) : 'CF'}
                    </div>
                    <div>
                      <p className="text-slate-350">
                        <span className="font-semibold text-white">{act.user?.name || 'System'}</span> {act.action}{' '}
                        <span className="font-semibold text-slate-200">"{act.target}"</span>
                      </p>
                      <span className="text-[9px] text-slate-500 mt-0.5 block">
                        {new Date(act.createdAt).toLocaleString()}
                      </span>
                    </div>
                  </div>
                ))}
                {activities.length === 0 && (
                  <div className="text-center text-xs text-slate-500 py-6">No recent workspace activities.</div>
                )}
              </div>
            </div>

            {/* Target Projects List progress */}
            <div className="glass-panel p-5 rounded-xl flex flex-col h-[400px]">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4 shrink-0">Project Statuses Overview</h3>
              <div className="space-y-4 overflow-y-auto pr-1 flex-1">
                {projects.length === 0 ? (
                  <div className="text-center text-xs text-slate-500 py-6">No projects initialized. Create one in Kanban view.</div>
                ) : (
                  projects.map((proj) => {
                    const projTasks = tasks.filter(t => t.project?._id === proj._id);
                    const completed = projTasks.filter(t => t.status === 'Completed').length;
                    const progressPercent = projTasks.length > 0 ? Math.round((completed / projTasks.length) * 100) : 0;
                    
                    return (
                      <div 
                        key={proj._id} 
                        onClick={() => navigate(`/projects/${proj._id}`)}
                        className="flex flex-col gap-2 cursor-pointer hover:bg-slate-900/40 p-2 rounded-lg transition-all border border-transparent hover:border-slate-850"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-white truncate max-w-[150px]">{proj.name}</span>
                          <span className="text-[10px] text-slate-400 font-bold">{progressPercent}% ({completed}/{projTasks.length} tasks)</span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-900 border border-slate-850 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-brand-500 rounded-full transition-all duration-300"
                            style={{ width: `${progressPercent}%` }}
                          />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Active Users & Collaborator Presence */}
            <div className="glass-panel p-5 rounded-xl flex flex-col h-[400px]">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4 shrink-0">Workspace Presence</h3>
              <div className="space-y-4 overflow-y-auto pr-1 flex-1">
                {currentWorkspace.members.map((member) => {
                  const mId = member.user._id;
                  const presence = onlineMembers[mId];
                  const isOnline = presence?.online;
                  
                  // Format last seen output
                  let presenceText = 'Offline';
                  if (isOnline) {
                    presenceText = 'Active Now';
                  } else if (presence?.lastSeen) {
                    presenceText = `Last seen: ${new Date(presence.lastSeen).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
                  } else if (member.user.lastSeen) {
                    presenceText = `Last seen: ${new Date(member.user.lastSeen).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
                  }

                  return (
                    <div key={mId} className="flex items-center justify-between text-xs p-2.5 bg-slate-950/20 border border-slate-900 rounded-lg">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="relative shrink-0">
                          <div className="w-7 h-7 rounded-full bg-slate-850 border border-slate-800 flex items-center justify-center font-bold text-[10px] text-brand-400 uppercase">
                            {member.user.name.substring(0, 2)}
                          </div>
                          <span className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-slate-950 ${isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-slate-500'}`} />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-200 truncate">{member.user.name}</p>
                          <span className="text-[10px] text-slate-500 font-medium block truncate">{member.role}</span>
                        </div>
                      </div>
                      <span className={`text-[10px] font-medium shrink-0 ${isOnline ? 'text-emerald-400' : 'text-slate-500'}`}>
                        {presenceText}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default Dashboard;
