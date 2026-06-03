import React from 'react';
import DashboardLayout from '../components/layout/DashboardLayout';
import { useWorkspace } from '../context/WorkspaceContext';
import { BarChart3, Users, Clock, AlertTriangle } from 'lucide-react';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  Cell,
  PieChart,
  Pie,
  Legend
} from 'recharts';

const Analytics = () => {
  const { currentWorkspace, tasks, projects } = useWorkspace();

  // Tasks status counts
  const backlog = tasks.filter(t => t.status === 'Backlog').length;
  const todo = tasks.filter(t => t.status === 'To Do').length;
  const inProgress = tasks.filter(t => t.status === 'In Progress').length;
  const review = tasks.filter(t => t.status === 'Review').length;
  const completed = tasks.filter(t => t.status === 'Completed').length;

  const statusData = [
    { name: 'Backlog', value: backlog },
    { name: 'To Do', value: todo },
    { name: 'In Progress', value: inProgress },
    { name: 'Review', value: review },
    { name: 'Completed', value: completed }
  ];

  const STATUS_COLORS = ['#475569', '#3b82f6', '#eab308', '#a855f7', '#10b981'];

  // Priority ratios
  const highPriority = tasks.filter(t => t.priority === 'High').length;
  const mediumPriority = tasks.filter(t => t.priority === 'Medium').length;
  const lowPriority = tasks.filter(t => t.priority === 'Low').length;

  const priorityData = [
    { name: 'High', value: highPriority || 1 },
    { name: 'Medium', value: mediumPriority || 1 },
    { name: 'Low', value: lowPriority || 1 }
  ];

  const PRIORITY_COLORS = ['#ef4444', '#f59e0b', '#3b82f6'];

  // Member task allocation workload
  const memberWorkloadData = currentWorkspace?.members.map(m => {
    const totalAssigned = tasks.filter(t => t.assignee?._id === m.user._id).length;
    const completedAssigned = tasks.filter(t => t.assignee?._id === m.user._id && t.status === 'Completed').length;
    
    return {
      name: m.user.name,
      'Pending Tasks': totalAssigned - completedAssigned,
      'Completed Tasks': completedAssigned
    };
  }) || [];

  return (
    <DashboardLayout title="Performance & Workload Analytics">
      {!currentWorkspace ? (
        <div className="flex flex-col items-center justify-center h-96">
          <p className="text-slate-400 text-sm">Please select a workspace to view analytics</p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Main Visuals Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Task Status Distribution Doughnut */}
            <div className="glass-panel p-5 rounded-xl flex flex-col justify-between">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">Task Status Breakdown</h3>
              <div className="h-60 flex items-center justify-center relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusData}
                      cx="50%"
                      cy="50%"
                      innerRadius={65}
                      outerRadius={85}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {statusData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={STATUS_COLORS[index]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: 8, fontSize: 11 }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute text-center">
                  <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Workspace</span>
                  <p className="text-xl font-extrabold text-white leading-none mt-1">{tasks.length} Tasks</p>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-2 mt-2 border-t border-slate-850 pt-3">
                {statusData.map((item, idx) => (
                  <div key={item.name} className="flex items-center gap-1.5 text-[10px]">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: STATUS_COLORS[idx] }} />
                    <span className="text-slate-400 font-medium truncate">{item.name} ({item.value})</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Team Task Workload Bars */}
            <div className="glass-panel p-5 rounded-xl lg:col-span-2">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-1.5">
                <Users size={14} className="text-brand-400" />
                Collaborator Capacity Allocation
              </h3>
              <div className="h-64">
                {memberWorkloadData.length === 0 ? (
                  <div className="flex items-center justify-center h-full text-xs text-slate-500">No members registered.</div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={memberWorkloadData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <XAxis dataKey="name" stroke="#64748b" fontSize={10} tickLine={false} />
                      <YAxis stroke="#64748b" fontSize={10} tickLine={false} />
                      <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: 8, fontSize: 11 }} />
                      <Legend wrapperStyle={{ fontSize: 10, paddingTop: 10 }} />
                      <Bar dataKey="Completed Tasks" stackId="a" fill="#10b981" barSize={25} />
                      <Bar dataKey="Pending Tasks" stackId="a" fill="#3b82f6" barSize={25} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Task Priority Ratios Pie */}
            <div className="glass-panel p-5 rounded-xl">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-1.5">
                <AlertTriangle size={14} className="text-brand-400" />
                Task Priority Ratios
              </h3>
              <div className="h-56 flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={priorityData}
                      cx="50%"
                      cy="50%"
                      outerRadius={70}
                      labelLine={false}
                      dataKey="value"
                    >
                      {priorityData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={PRIORITY_COLORS[index]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: 8, fontSize: 11 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex justify-center gap-4 mt-2 border-t border-slate-850 pt-3">
                {priorityData.map((item, idx) => (
                  <div key={item.name} className="flex items-center gap-1.5 text-[10px]">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: PRIORITY_COLORS[idx] }} />
                    <span className="text-slate-400 font-semibold uppercase">{item.name} ({item.value})</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Performance Stats Cards */}
            <div className="glass-panel p-5 rounded-xl lg:col-span-2 space-y-4">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Workspace Health Indicators
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-slate-950/40 border border-slate-850 p-4 rounded-xl">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Task Completion Rate</span>
                  <div className="flex items-baseline gap-2 mt-1">
                    <p className="text-2xl font-bold text-white">
                      {tasks.length > 0 ? Math.round((completed / tasks.length) * 100) : 0}%
                    </p>
                    <span className="text-xs text-slate-400">({completed} of {tasks.length} tasks)</span>
                  </div>
                </div>

                <div className="bg-slate-950/40 border border-slate-850 p-4 rounded-xl">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Active Projects velocity</span>
                  <div className="flex items-baseline gap-2 mt-1">
                    <p className="text-2xl font-bold text-white">{projects.length}</p>
                    <span className="text-xs text-slate-400">active project boards</span>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default Analytics;
