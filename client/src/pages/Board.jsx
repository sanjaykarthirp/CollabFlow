import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../components/layout/DashboardLayout';
import { useWorkspace } from '../context/WorkspaceContext';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import api from '../utils/api';
import { 
  Trello, 
  Plus, 
  Search, 
  Filter, 
  Trash2, 
  CheckSquare, 
  Paperclip, 
  MessageSquare,
  Sparkles,
  Calendar,
  AlertTriangle,
  User,
  ExternalLink,
  ChevronDown
} from 'lucide-react';

const Board = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const socket = useSocket();
  const { 
    currentWorkspace, 
    projects, 
    tasks, 
    createProject, 
    updateProject,
    deleteProject,
    createTask, 
    updateTask, 
    deleteTask 
  } = useWorkspace();

  // Search & Filter state
  const [search, setSearch] = useState('');
  const [selectedProjectFilter, setSelectedProjectFilter] = useState('');
  const [selectedPriorityFilter, setSelectedPriorityFilter] = useState('');
  const [selectedAssigneeFilter, setSelectedAssigneeFilter] = useState('');

  // Modals state
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [activeTask, setActiveTask] = useState(null); // Selected task for details modal

  // Create Project state
  const [projName, setProjName] = useState('');
  const [projDesc, setProjDesc] = useState('');
  const [projPriority, setProjPriority] = useState('Medium');
  const [projEndDate, setProjEndDate] = useState('');
  const [projManager, setProjManager] = useState('');

  // Create Task state
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskPriority, setTaskPriority] = useState('Medium');
  const [taskDueDate, setTaskDueDate] = useState('');
  const [taskAssignee, setTaskAssignee] = useState('');
  const [taskProject, setTaskProject] = useState('');

  // Task Details Modal state (comments, subtasks)
  const [commentContent, setCommentContent] = useState('');
  const [taskComments, setTaskComments] = useState([]);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  const [uploading, setUploading] = useState(false);
  const [aiGenerating, setAiGenerating] = useState(false);

  // Columns specification
  const columns = ['Backlog', 'To Do', 'In Progress', 'Review', 'Completed'];

  // Handle Drag Start
  const handleDragStart = (e, taskId) => {
    e.dataTransfer.setData('text/plain', taskId);
  };

  // Handle Drag Over
  const handleDragOver = (e) => {
    e.preventDefault();
  };

  // Handle Drop
  const handleDrop = async (e, columnStatus) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('text/plain');
    if (!taskId) return;

    try {
      await updateTask(taskId, { status: columnStatus });
    } catch (err) {
      alert(err.message);
    }
  };

  // Create Project
  const handleCreateProject = async (e) => {
    e.preventDefault();
    if (!projName || !projManager) {
      alert('Project Name and Manager are required');
      return;
    }
    try {
      await createProject({
        name: projName,
        description: projDesc,
        priority: projPriority,
        endDate: projEndDate || null,
        managerId: projManager
      });
      setProjName('');
      setProjDesc('');
      setProjPriority('Medium');
      setProjEndDate('');
      setProjManager('');
      setShowProjectModal(false);
    } catch (err) {
      alert(err.message);
    }
  };

  // Create Task
  const handleCreateTask = async (e) => {
    e.preventDefault();
    if (!taskTitle || !taskProject) {
      alert('Task Title and Project selection are required');
      return;
    }
    try {
      await createTask({
        title: taskTitle,
        description: taskDesc,
        priority: taskPriority,
        dueDate: taskDueDate || null,
        assigneeId: taskAssignee || null,
        projectId: taskProject
      });
      setTaskTitle('');
      setTaskDesc('');
      setTaskPriority('Medium');
      setTaskDueDate('');
      setTaskAssignee('');
      setTaskProject('');
      setShowTaskModal(false);
    } catch (err) {
      alert(err.message);
    }
  };

  const fetchTaskComments = async (taskId) => {
    try {
      const res = await api.get(`/tasks/${taskId}/comments`);
      setTaskComments(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  // Fetch comments when task is clicked/opened (placed after fetchTaskComments declaration)
  useEffect(() => {
    if (activeTask) {
      fetchTaskComments(activeTask._id);
    }
  }, [activeTask]);

  // Sync task comments in real time
  useEffect(() => {
    if (!socket || !activeTask) return;

    socket.on('comment:sync', (data) => {
      if (data.taskId === activeTask._id) {
        setTaskComments((prev) => {
          if (prev.some((c) => c._id === data.comment._id)) return prev;
          return [...prev, data.comment];
        });
      }
    });

    return () => {
      socket.off('comment:sync');
    };
  }, [socket, activeTask]);

  // Post comment
  const handlePostComment = async (e) => {
    e.preventDefault();
    if (!commentContent.trim()) return;
    try {
      const res = await api.post(`/tasks/${activeTask._id}/comments`, { content: commentContent });
      setTaskComments((prev) => [...prev, res.data]);
      setCommentContent('');

      if (socket && currentWorkspace) {
        socket.emit('comment:new', {
          workspaceId: currentWorkspace._id,
          taskId: activeTask._id,
          comment: res.data
        });
      }
    } catch (err) {
      alert(err.message);
    }
  };

  // Add subtask
  const handleAddSubtask = async (e) => {
    e.preventDefault();
    if (!newSubtaskTitle.trim()) return;
    const updatedSubtasks = [...(activeTask.subtasks || []), { title: newSubtaskTitle, completed: false }];
    try {
      const updated = await updateTask(activeTask._id, { subtasks: updatedSubtasks });
      setActiveTask(updated);
      setNewSubtaskTitle('');
    } catch (err) {
      alert(err.message);
    }
  };

  // Toggle subtask checkbox
  const handleToggleSubtask = async (subtaskIndex) => {
    const updatedSubtasks = activeTask.subtasks.map((st, idx) => 
      idx === subtaskIndex ? { ...st, completed: !st.completed } : st
    );
    try {
      const updated = await updateTask(activeTask._id, { subtasks: updatedSubtasks });
      setActiveTask(updated);
    } catch (err) {
      alert(err.message);
    }
  };

  // AI Task Breakdown via Gemini API
  const handleAiBreakdown = async () => {
    setAiGenerating(true);
    try {
      const res = await api.post('/ai/task-breakdown', { 
        title: activeTask.title, 
        description: activeTask.description 
      });
      const generatedSubtasks = res.data.subtasks.map(title => ({ title, completed: false }));
      const updatedSubtasks = [...(activeTask.subtasks || []), ...generatedSubtasks];
      const updated = await updateTask(activeTask._id, { subtasks: updatedSubtasks });
      setActiveTask(updated);
    } catch (err) {
      alert(err.message);
    } finally {
      setAiGenerating(false);
    }
  };

  // File upload to Cloudinary (or local server upload)
  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const uploadRes = await api.post('/files/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      const newAttachments = [...(activeTask.attachments || []), uploadRes.data];
      const updated = await updateTask(activeTask._id, { attachments: newAttachments });
      setActiveTask(updated);
    } catch (err) {
      alert('Upload failed: ' + (err.response?.data?.message || err.message));
    } finally {
      setUploading(false);
    }
  };

  // Filter Tasks
  const filteredTasks = tasks.filter((t) => {
    const matchesSearch = t.title.toLowerCase().includes(search.toLowerCase()) || 
                          (t.description || '').toLowerCase().includes(search.toLowerCase());
    const matchesProject = selectedProjectFilter ? t.project?._id === selectedProjectFilter : true;
    const matchesPriority = selectedPriorityFilter ? t.priority === selectedPriorityFilter : true;
    const matchesAssignee = selectedAssigneeFilter ? t.assignee?._id === selectedAssigneeFilter : true;
    return matchesSearch && matchesProject && matchesPriority && matchesAssignee;
  });

  // Calculate Metrics from filtered tasks
  const totalTasksCount = filteredTasks.length;
  const completedTasksCount = filteredTasks.filter(t => t.status === 'Completed').length;
  const todayDate = new Date();
  const overdueTasksCount = filteredTasks.filter(t => t.status !== 'Completed' && t.dueDate && new Date(t.dueDate) < todayDate).length;
  const criticalTasksCount = filteredTasks.filter(t => t.priority === 'Critical').length;

  return (
    <DashboardLayout title="Project Kanban Board">
      {!currentWorkspace ? (
        <div className="flex flex-col items-center justify-center h-96">
          <p className="text-slate-400 text-sm">Please select a workspace to view project boards</p>
        </div>
      ) : (
        <div className="flex flex-col h-[calc(100vh-8rem)] space-y-4">
          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 shrink-0">
            <div className="bg-slate-900/60 border border-slate-850 p-3 rounded-xl flex justify-between items-center">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-500">Total Tasks</span>
                <p className="text-sm font-bold text-white mt-0.5">{totalTasksCount}</p>
              </div>
              <span className="w-1.5 h-6 rounded bg-indigo-500" />
            </div>
            <div className="bg-slate-900/60 border border-slate-850 p-3 rounded-xl flex justify-between items-center">
              <div>
                <span className="text-[10px] uppercase font-bold text-emerald-500">Completed</span>
                <p className="text-sm font-bold text-emerald-400 mt-0.5">{completedTasksCount}</p>
              </div>
              <span className="w-1.5 h-6 rounded bg-emerald-500" />
            </div>
            <div className="bg-slate-900/60 border border-slate-850 p-3 rounded-xl flex justify-between items-center">
              <div>
                <span className="text-[10px] uppercase font-bold text-red-500">Overdue</span>
                <p className={`text-sm font-bold mt-0.5 ${overdueTasksCount > 0 ? 'text-red-400' : 'text-slate-400'}`}>{overdueTasksCount}</p>
              </div>
              <span className={`w-1.5 h-6 rounded ${overdueTasksCount > 0 ? 'bg-red-500 animate-pulse' : 'bg-slate-800'}`} />
            </div>
            <div className="bg-slate-900/60 border border-slate-850 p-3 rounded-xl flex justify-between items-center">
              <div>
                <span className="text-[10px] uppercase font-bold text-rose-500">Critical</span>
                <p className={`text-sm font-bold mt-0.5 ${criticalTasksCount > 0 ? 'text-rose-400' : 'text-slate-400'}`}>{criticalTasksCount}</p>
              </div>
              <span className={`w-1.5 h-6 rounded ${criticalTasksCount > 0 ? 'bg-rose-500' : 'bg-slate-800'}`} />
            </div>
          </div>

          {/* Action and filter headers */}
          <div className="flex flex-col lg:flex-row justify-between gap-4 shrink-0">
            {/* Filter controls */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500">
                  <Search size={14} />
                </span>
                <input
                  type="text"
                  placeholder="Search tasks..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-8 pr-3 py-1.5 bg-slate-900 border border-slate-800 text-slate-200 rounded-lg text-xs w-48 focus:outline-none focus:border-brand-500"
                />
              </div>

              <select
                value={selectedProjectFilter}
                onChange={(e) => setSelectedProjectFilter(e.target.value)}
                className="px-2.5 py-1.5 bg-slate-900 border border-slate-800 text-slate-300 rounded-lg text-xs focus:outline-none cursor-pointer"
              >
                <option value="">All Projects</option>
                {projects.map((p) => (
                  <option key={p._id} value={p._id}>{p.name}</option>
                ))}
              </select>

              <select
                value={selectedPriorityFilter}
                onChange={(e) => setSelectedPriorityFilter(e.target.value)}
                className="px-2.5 py-1.5 bg-slate-900 border border-slate-800 text-slate-300 rounded-lg text-xs focus:outline-none cursor-pointer"
              >
                <option value="">All Priorities</option>
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>

              <select
                value={selectedAssigneeFilter}
                onChange={(e) => setSelectedAssigneeFilter(e.target.value)}
                className="px-2.5 py-1.5 bg-slate-900 border border-slate-800 text-slate-300 rounded-lg text-xs focus:outline-none cursor-pointer"
              >
                <option value="">All Assignees</option>
                {currentWorkspace.members.map((m) => (
                  <option key={m.user._id} value={m.user._id}>{m.user.name}</option>
                ))}
              </select>
            </div>

            {/* Creation Buttons */}
            <div className="flex gap-2">
              <button
                onClick={() => setShowProjectModal(true)}
                className="px-3.5 py-1.5 border border-slate-850 hover:bg-slate-850 text-slate-300 font-semibold rounded-lg text-xs flex items-center gap-1.5 transition-colors"
              >
                <Plus size={13} />
                New Project
              </button>
              <button
                onClick={() => {
                  if (projects.length === 0) {
                    alert('Please create at least one project first');
                    return;
                  }
                  setShowTaskModal(true);
                }}
                className="px-3.5 py-1.5 bg-brand-600 hover:bg-brand-500 text-white font-semibold rounded-lg text-xs flex items-center gap-1.5 shadow-lg shadow-brand-500/10 transition-colors"
              >
                <Plus size={13} />
                Create Task
              </button>
            </div>
          </div>

          {/* Kanban Columns Grid viewport */}
          <div className="flex-1 overflow-x-auto overflow-y-hidden flex gap-5 pb-4">
            {columns.map((colStatus) => {
              const colTasks = filteredTasks.filter((t) => t.status === colStatus);
              
              return (
                <div
                  key={colStatus}
                  onDragOver={handleDragOver}
                  onDrop={(e) => handleDrop(e, colStatus)}
                  className="w-72 bg-slate-900/35 border border-slate-850 rounded-xl p-4 flex flex-col h-full shrink-0"
                >
                  {/* Column Header */}
                  <div className="flex items-center justify-between mb-4 shrink-0">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">{colStatus}</span>
                    <span className="px-2 py-0.5 rounded-full bg-slate-800 text-[10px] font-bold text-slate-400">
                      {colTasks.length}
                    </span>
                  </div>

                  {/* Task Card lists */}
                  <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                    {colTasks.map((task) => (
                      <div
                        key={task._id}
                        draggable
                        onDragStart={(e) => handleDragStart(e, task._id)}
                        onClick={() => setActiveTask(task)}
                        className="glass-panel p-4 rounded-xl border-slate-850/50 hover:border-slate-750 transition-all cursor-pointer select-none space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                            task.priority === 'Critical' ? 'bg-red-500/15 text-red-400 border border-red-500/20' :
                            task.priority === 'High' ? 'bg-orange-500/15 text-orange-400 border border-orange-500/20' :
                            task.priority === 'Medium' ? 'bg-yellow-500/15 text-yellow-500 border border-yellow-500/20' :
                            'bg-blue-500/15 text-blue-400 border border-slate-800'
                          }`}>
                            {task.priority} Priority
                          </span>
                          <span className="text-[9px] text-slate-500 truncate max-w-[100px]">
                            {task.project?.name}
                          </span>
                        </div>

                        <h4 className="text-xs font-semibold text-slate-100 leading-snug">{task.title}</h4>
                        
                        <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-850/30 text-[10px] text-slate-400">
                          <div className="flex items-center gap-2">
                            {task.subtasks?.length > 0 && (
                              <span className="flex items-center gap-0.5" title="Checklist progress">
                                <CheckSquare size={10} />
                                {task.subtasks.filter(s => s.completed).length}/{task.subtasks.length}
                              </span>
                            )}
                            {task.attachments?.length > 0 && (
                              <span className="flex items-center gap-0.5" title="Attachments">
                                <Paperclip size={10} />
                                {task.attachments.length}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5">
                            {task.assignee ? (
                              <div className="w-5 h-5 rounded-full bg-indigo-600 flex items-center justify-center font-bold text-[9px] text-white uppercase" title={task.assignee.name}>
                                {task.assignee.name.charAt(0)}
                              </div>
                            ) : (
                              <div className="w-5 h-5 rounded-full border border-dashed border-slate-805 flex items-center justify-center text-slate-500" title="Unassigned">
                                <User size={9} />
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                    {colTasks.length === 0 && (
                      <div className="h-24 border border-dashed border-slate-855 rounded-xl flex items-center justify-center text-[10px] text-slate-600">
                        Drag tasks here
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* CREATE PROJECT MODAL */}
          {showProjectModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
              <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-2xl">
                <h3 className="text-sm font-bold text-white mb-4">Register Workspace Project</h3>
                <form onSubmit={handleCreateProject} className="space-y-4">
                  <div>
                    <label className="text-xs font-bold text-slate-400 block mb-1">Project Name</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Website Redesign v3"
                      value={projName}
                      onChange={(e) => setProjName(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 text-slate-200 rounded-lg text-xs focus:outline-none focus:border-brand-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-400 block mb-1">Description (Optional)</label>
                    <textarea
                      placeholder="Goal description..."
                      value={projDesc}
                      onChange={(e) => setProjDesc(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 text-slate-200 rounded-lg text-xs h-16 focus:outline-none focus:border-brand-500 resize-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-bold text-slate-400 block mb-1">Priority</label>
                      <select
                        value={projPriority}
                        onChange={(e) => setProjPriority(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-800 text-slate-300 rounded-lg text-xs focus:outline-none"
                      >
                        <option value="High">High</option>
                        <option value="Medium">Medium</option>
                        <option value="Low">Low</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-400 block mb-1">Deadline Date</label>
                      <input
                        type="date"
                        value={projEndDate}
                        onChange={(e) => setProjEndDate(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-800 text-slate-300 rounded-lg text-xs focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-400 block mb-1">Project Manager</label>
                    <select
                      required
                      value={projManager}
                      onChange={(e) => setProjManager(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 text-slate-300 rounded-lg text-xs focus:outline-none"
                    >
                      <option value="">-- Assign Manager --</option>
                      {currentWorkspace.members.map((m) => (
                        <option key={m.user._id} value={m.user._id}>{m.user.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowProjectModal(false)}
                      className="px-4 py-2 border border-slate-800 text-slate-400 hover:bg-slate-850 rounded-lg text-xs font-semibold"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-xs font-semibold"
                    >
                      Initialize Project
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* CREATE TASK MODAL */}
          {showTaskModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
              <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-2xl">
                <h3 className="text-sm font-bold text-white mb-4">Create Sprint Task</h3>
                <form onSubmit={handleCreateTask} className="space-y-4">
                  <div>
                    <label className="text-xs font-bold text-slate-400 block mb-1">Task Title</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Integrate Auth Token Refresh"
                      value={taskTitle}
                      onChange={(e) => setTaskTitle(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 text-slate-200 rounded-lg text-xs focus:outline-none focus:border-brand-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-400 block mb-1">Task Description</label>
                    <textarea
                      placeholder="Brief parameters..."
                      value={taskDesc}
                      onChange={(e) => setTaskDesc(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 text-slate-200 rounded-lg text-xs h-16 focus:outline-none focus:border-brand-500 resize-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-bold text-slate-400 block mb-1">Project</label>
                      <select
                        required
                        value={taskProject}
                        onChange={(e) => setTaskProject(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-800 text-slate-300 rounded-lg text-xs focus:outline-none"
                      >
                        <option value="">-- Choose Project --</option>
                        {projects.map((p) => (
                          <option key={p._id} value={p._id}>{p.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-400 block mb-1">Priority</label>
                      <select
                        value={taskPriority}
                        onChange={(e) => setTaskPriority(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-800 text-slate-300 rounded-lg text-xs focus:outline-none"
                      >
                        <option value="Critical">Critical</option>
                        <option value="High">High</option>
                        <option value="Medium">Medium</option>
                        <option value="Low">Low</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-bold text-slate-400 block mb-1">Due Date</label>
                      <input
                        type="date"
                        value={taskDueDate}
                        onChange={(e) => setTaskDueDate(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-800 text-slate-300 rounded-lg text-xs focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-400 block mb-1">Assignee</label>
                      <select
                        value={taskAssignee}
                        onChange={(e) => setTaskAssignee(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-800 text-slate-300 rounded-lg text-xs focus:outline-none"
                      >
                        <option value="">Unassigned</option>
                        {currentWorkspace.members.map((m) => (
                          <option key={m.user._id} value={m.user._id}>{m.user.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="flex justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowTaskModal(false)}
                      className="px-4 py-2 border border-slate-800 text-slate-400 hover:bg-slate-850 rounded-lg text-xs font-semibold"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-xs font-semibold"
                    >
                      Create Task
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* TASK DETAILS MODAL */}
          {activeTask && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
              <div className="w-full max-w-4xl bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-2xl grid grid-cols-1 lg:grid-cols-3 gap-6 max-h-[90vh] overflow-y-auto">
                
                {/* Left side details (Title, desc, subtasks, attachments) */}
                <div className="lg:col-span-2 space-y-6">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-500">Task details</span>
                    <h3 className="text-base font-bold text-white mt-1">{activeTask.title}</h3>
                    <p className="text-xs text-slate-400 mt-2 bg-slate-950/40 p-3 rounded-lg border border-slate-850 leading-relaxed whitespace-pre-wrap">
                      {activeTask.description || 'No description provided.'}
                    </p>
                  </div>

                  {/* Checklist Subtasks */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold text-slate-350 uppercase tracking-wider flex items-center gap-1">
                        <CheckSquare size={14} className="text-brand-400" />
                        Checklist Subtasks
                      </h4>
                      <button
                        onClick={handleAiBreakdown}
                        disabled={aiGenerating}
                        className="text-[10px] font-bold text-brand-400 hover:text-brand-300 flex items-center gap-1.5"
                      >
                        {aiGenerating ? (
                          <>
                            <span className="w-3 h-3 border border-brand-400/30 border-t-brand-400 rounded-full animate-spin" />
                            Analyzing title...
                          </>
                        ) : (
                          <>
                            <Sparkles size={12} />
                            Gemini AI Breakdown
                          </>
                        )}
                      </button>
                    </div>

                    <div className="space-y-2">
                      {activeTask.subtasks?.map((st, idx) => (
                        <div key={idx} className="flex items-center gap-2.5 p-2 rounded-lg bg-slate-950/20 border border-slate-850/50">
                          <input
                            type="checkbox"
                            checked={st.completed}
                            onChange={() => handleToggleSubtask(idx)}
                            className="rounded border-slate-800 text-brand-600 bg-slate-950"
                          />
                          <span className={`text-xs ${st.completed ? 'line-through text-slate-500' : 'text-slate-200'}`}>
                            {st.title}
                          </span>
                        </div>
                      ))}
                    </div>

                    <form onSubmit={handleAddSubtask} className="flex gap-2 mt-2">
                      <input
                        type="text"
                        placeholder="Add subtask..."
                        value={newSubtaskTitle}
                        onChange={(e) => setNewSubtaskTitle(e.target.value)}
                        className="flex-1 px-3 py-1.5 bg-slate-950 border border-slate-800 text-slate-200 rounded-lg text-xs focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="px-3 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-xs font-bold shrink-0"
                      >
                        Add
                      </button>
                    </form>
                  </div>

                  {/* Task Comments Section */}
                  <div className="space-y-4 pt-4 border-t border-slate-850">
                    <h4 className="text-xs font-bold text-slate-350 uppercase tracking-wider flex items-center gap-1">
                      <MessageSquare size={14} className="text-brand-400" />
                      Collaborative Discussion
                    </h4>

                    {/* Comment input form */}
                    <form onSubmit={handlePostComment} className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Share update or comment..."
                        value={commentContent}
                        onChange={(e) => setCommentContent(e.target.value)}
                        className="flex-1 px-3 py-2 bg-slate-950 border border-slate-800 text-slate-255 rounded-lg text-xs focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="px-4 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-xs font-bold shrink-0"
                      >
                        Post
                      </button>
                    </form>

                    {/* Feed list */}
                    <div className="space-y-3 max-h-48 overflow-y-auto pr-1">
                      {taskComments.map((c) => (
                        <div key={c._id} className="flex gap-2.5 text-xs bg-slate-950/20 p-2.5 rounded-lg border border-slate-850/40">
                          <div className="w-6 h-6 rounded-full bg-slate-800 flex items-center justify-center font-bold text-[9px] text-white uppercase shrink-0">
                            {c.author?.name.charAt(0)}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-slate-200">{c.author?.name}</span>
                              <span className="text-[9px] text-slate-500">
                                {new Date(c.createdAt).toLocaleDateString()}
                              </span>
                            </div>
                            <p className="text-slate-300 mt-1 leading-snug">{c.content}</p>
                          </div>
                        </div>
                      ))}
                      {taskComments.length === 0 && (
                        <div className="text-center text-[10px] text-slate-600 py-3">No comment logs. Share progress update above!</div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right side parameters panels */}
                <div className="space-y-5 bg-slate-950/30 p-4 border border-slate-850 rounded-xl self-start">
                  <div>
                    <label className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 block mb-1">Status</label>
                    <select
                      value={activeTask.status}
                      onChange={(e) => {
                        updateTask(activeTask._id, { status: e.target.value })
                          .then((updated) => setActiveTask(updated));
                      }}
                      className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-800 text-slate-200 rounded-lg text-xs focus:outline-none cursor-pointer"
                    >
                      {columns.map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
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

                  <div>
                    <label className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 block mb-1">Assignee</label>
                    <select
                      value={activeTask.assignee?._id || ''}
                      onChange={(e) => {
                        updateTask(activeTask._id, { assigneeId: e.target.value })
                          .then((updated) => setActiveTask(updated));
                      }}
                      className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-800 text-slate-250 rounded-lg text-xs focus:outline-none cursor-pointer"
                    >
                      <option value="">Unassigned</option>
                      {currentWorkspace.members.map((m) => (
                        <option key={m.user._id} value={m.user._id}>{m.user.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 block mb-1">Due Date</label>
                    <input
                      type="date"
                      value={activeTask.dueDate ? new Date(activeTask.dueDate).toISOString().split('T')[0] : ''}
                      onChange={(e) => {
                        updateTask(activeTask._id, { dueDate: e.target.value || null })
                          .then((updated) => setActiveTask(updated));
                      }}
                      className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-800 text-slate-300 rounded-lg text-xs focus:outline-none"
                    />
                  </div>

                  {/* Task Attachments Section */}
                  <div className="pt-3 border-t border-slate-850">
                    <label className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 block mb-1">Attachments</label>
                    
                    <div className="space-y-1.5 max-h-32 overflow-y-auto mb-2 pr-1">
                      {activeTask.attachments?.map((att, idx) => (
                        <div key={idx} className="flex items-center justify-between text-[11px] bg-slate-900 border border-slate-850 p-2 rounded-lg truncate">
                          <span className="truncate flex-1 pr-2 text-slate-300" title={att.name}>{att.name}</span>
                          <a 
                            href={att.url.startsWith('/') ? `http://localhost:5000${att.url}` : att.url}
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-brand-400 hover:underline shrink-0 flex items-center"
                          >
                            Open
                          </a>
                        </div>
                      ))}
                    </div>

                    <div className="relative">
                      <input
                        type="file"
                        onChange={handleFileUpload}
                        disabled={uploading}
                        className="hidden"
                        id="task-file-input"
                      />
                      <label
                        htmlFor="task-file-input"
                        className="w-full py-1.5 border border-dashed border-slate-805 hover:bg-slate-900 rounded-lg text-xs flex items-center justify-center gap-1.5 text-slate-400 font-semibold cursor-pointer select-none transition-colors"
                      >
                        {uploading ? (
                          <>
                            <span className="w-3 h-3 border border-slate-400/20 border-t-slate-400 rounded-full animate-spin" />
                            Uploading...
                          </>
                        ) : (
                          <>
                            <Paperclip size={12} />
                            Attach Resource
                          </>
                        )}
                      </label>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-850 flex flex-col gap-2">
                    <button
                      onClick={() => {
                        if (confirm('Are you sure you want to delete this task?')) {
                          deleteTask(activeTask._id)
                            .then(() => setActiveTask(null));
                        }
                      }}
                      className="w-full py-1.5 border border-red-500/20 hover:bg-red-500/10 text-red-400 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 transition-colors"
                    >
                      <Trash2 size={12} />
                      Delete Task
                    </button>
                    <button
                      onClick={() => {
                        setActiveTask(null);
                        navigate(`/tasks/${activeTask._id}`);
                      }}
                      className="w-full py-1.5 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <ExternalLink size={12} />
                      Open Full Page Details
                    </button>
                    <button
                      onClick={() => setActiveTask(null)}
                      className="w-full py-1.5 bg-slate-900 border border-slate-800 text-slate-300 rounded-lg text-xs font-bold"
                    >
                      Close Details
                    </button>
                  </div>
                </div>

              </div>
            </div>
          )}

        </div>
      )}
    </DashboardLayout>
  );
};

export default Board;
