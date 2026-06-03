import React, { useState } from 'react';
import DashboardLayout from '../components/layout/DashboardLayout';
import { useWorkspace } from '../context/WorkspaceContext';
import { CalendarRange, Calendar, Clock, AlertCircle } from 'lucide-react';

const Timeline = () => {
  const { currentWorkspace, tasks, projects } = useWorkspace();
  const [selectedProjectId, setSelectedProjectId] = useState('');

  // Get active tasks for timeline
  const activeTasks = tasks.filter(t => {
    const matchesProj = selectedProjectId ? t.project?._id === selectedProjectId : true;
    return matchesProj && t.dueDate; // Only show tasks with a due date
  });

  // Calculate timeline ranges (we will render a list of items with their start-due ranges)
  const getTimelineStats = (task) => {
    const today = new Date();
    const due = new Date(task.dueDate);
    const diffTime = due - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    return {
      daysLeft: diffDays,
      isOverdue: diffDays < 0,
      formattedDate: due.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    };
  };

  return (
    <DashboardLayout title="Gantt Sprint Timeline">
      {!currentWorkspace ? (
        <div className="flex flex-col items-center justify-center h-96">
          <p className="text-slate-400 text-sm">Please select a workspace to view timelines</p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Filters header */}
          <div className="flex justify-between items-center bg-slate-900/40 p-4 border border-slate-850 rounded-xl">
            <div className="flex items-center gap-2">
              <CalendarRange size={16} className="text-brand-400" />
              <span className="text-xs font-bold text-slate-300">Filter Project Timeline</span>
            </div>
            <select
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="px-3 py-1.5 bg-slate-950 border border-slate-800 text-slate-300 rounded-lg text-xs focus:outline-none cursor-pointer"
            >
              <option value="">All Projects</option>
              {projects.map((p) => (
                <option key={p._id} value={p._id}>{p.name}</option>
              ))}
            </select>
          </div>

          {/* Timeline Table Grid */}
          <div className="glass-panel rounded-xl overflow-hidden">
            <div className="p-4 border-b border-slate-850 bg-slate-900/20 flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Scheduled Tasks Timeline</h3>
              <span className="text-[10px] text-slate-500 font-semibold">{activeTasks.length} tasks scheduled</span>
            </div>

            <div className="divide-y divide-slate-850">
              {activeTasks.length === 0 ? (
                <div className="p-12 text-center text-xs text-slate-500">
                  No tasks with due dates in this project. Assign a due date in the Kanban board.
                </div>
              ) : (
                activeTasks.map((task) => {
                  const { daysLeft, isOverdue, formattedDate } = getTimelineStats(task);
                  
                  return (
                    <div key={task._id} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-900/10 transition-colors">
                      {/* Title & Info */}
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                            task.status === 'Completed' ? 'bg-emerald-500' :
                            task.status === 'In Progress' ? 'bg-yellow-500' :
                            'bg-blue-500'
                          }`} />
                          <h4 className="text-xs font-semibold text-white">{task.title}</h4>
                        </div>
                        <p className="text-[10px] text-slate-500">
                          Project: <span className="font-medium text-slate-400">{task.project?.name}</span> | Assignee: <span className="font-medium text-slate-400">{task.assignee ? task.assignee.name : 'Unassigned'}</span>
                        </p>
                      </div>

                      {/* Visual Progress Bar Mapping */}
                      <div className="flex-1 max-w-md hidden lg:block px-4">
                        <div className="relative w-full h-2 bg-slate-950 border border-slate-850 rounded-full overflow-hidden">
                          {/* We mock a start point based on status progress */}
                          <div 
                            className={`h-full rounded-full transition-all duration-300 ${
                              isOverdue ? 'bg-red-500' :
                              task.status === 'Completed' ? 'bg-emerald-500' : 'bg-brand-500'
                            }`}
                            style={{ 
                              width: task.status === 'Completed' ? '100%' :
                                     task.status === 'Review' ? '85%' :
                                     task.status === 'In Progress' ? '50%' : '15%',
                              marginLeft: '0%' 
                            }}
                          />
                        </div>
                      </div>

                      {/* Timeline Stats tag */}
                      <div className="flex items-center gap-4 shrink-0">
                        {/* Due date tag */}
                        <div className="flex items-center gap-1.5 text-slate-400 text-xs bg-slate-950 border border-slate-850 px-2.5 py-1 rounded-lg">
                          <Calendar size={12} className="text-brand-400" />
                          <span>Due {formattedDate}</span>
                        </div>

                        {/* Overdue/Remains banner */}
                        {task.status === 'Completed' ? (
                          <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 rounded-full min-w-[70px] text-center">
                            Completed
                          </div>
                        ) : isOverdue ? (
                          <div className="text-[10px] font-bold uppercase tracking-wider text-red-400 bg-red-500/10 border border-red-500/25 px-2 py-0.5 rounded-full flex items-center gap-0.5 shrink-0">
                            <AlertCircle size={10} />
                            Overdue
                          </div>
                        ) : (
                          <div className="text-[10px] font-bold uppercase tracking-wider text-yellow-500 bg-yellow-500/10 border border-yellow-500/25 px-2 py-0.5 rounded-full flex items-center gap-0.5 shrink-0">
                            <Clock size={10} />
                            {daysLeft} days left
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default Timeline;
