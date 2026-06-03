import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { 
  LayoutDashboard, 
  Trello, 
  CalendarRange, 
  Users, 
  BarChart3, 
  FileText, 
  Settings, 
  ShieldAlert, 
  LogOut, 
  Plus,
  Briefcase,
  ChevronDown,
  CheckSquare
} from 'lucide-react';

const Sidebar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const { workspaces, currentWorkspace, selectWorkspace, createWorkspace } = useWorkspace();

  const [showWorkspaceModal, setShowWorkspaceModal] = useState(false);
  const [newWorkspaceName, setNewWorkspaceName] = useState('');
  const [newWorkspaceDesc, setNewWorkspaceDesc] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);

  const navItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard, roles: ['Super Admin', 'Project Manager', 'Team Member'] },
    { name: 'Tasks', path: '/tasks', icon: CheckSquare, roles: ['Super Admin', 'Project Manager', 'Team Member'] },
    { name: 'Kanban Board', path: '/board', icon: Trello, roles: ['Super Admin', 'Project Manager', 'Team Member'] },
    { name: 'Gantt Timeline', path: '/timeline', icon: CalendarRange, roles: ['Super Admin', 'Project Manager', 'Team Member'] },
    { name: 'Team Workload', path: '/team', icon: Users, roles: ['Super Admin', 'Project Manager', 'Team Member'] },
    { name: 'Analytics', path: '/analytics', icon: BarChart3, roles: ['Super Admin', 'Project Manager', 'Team Member'] },
    { name: 'Reports', path: '/reports', icon: FileText, roles: ['Super Admin', 'Project Manager', 'Team Member'] },
    { name: 'Platform Admin', path: '/admin', icon: ShieldAlert, roles: ['Super Admin'] },
    { name: 'Settings', path: '/settings', icon: Settings, roles: ['Super Admin', 'Project Manager', 'Team Member'] }
  ];

  const handleCreateWorkspace = async (e) => {
    e.preventDefault();
    if (!newWorkspaceName.trim()) return;
    try {
      await createWorkspace(newWorkspaceName, newWorkspaceDesc);
      setNewWorkspaceName('');
      setNewWorkspaceDesc('');
      setShowWorkspaceModal(false);
    } catch (err) {
      alert(err.message);
    }
  };

  const activeClass = (path) => {
    const isCurrent = location.pathname === path;
    return `flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${
      isCurrent 
        ? 'bg-brand-600 text-white shadow-lg shadow-brand-600/20' 
        : 'text-slate-400 hover:bg-slate-900 hover:text-slate-100'
    }`;
  };

  return (
    <aside className="w-64 border-r border-slate-800 bg-slate-950 flex flex-col h-screen overflow-y-auto">
      {/* Brand Logo */}
      <div className="p-6 border-b border-slate-800 flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-brand-600 to-indigo-400 flex items-center justify-center font-bold text-white shadow-md shadow-brand-500/20">
          C
        </div>
        <div>
          <h1 className="font-semibold text-white tracking-wide text-sm leading-none">CollabFlow</h1>
          <span className="text-[10px] text-slate-550 font-medium">Streamline Teams</span>
        </div>
      </div>

      {/* Workspace Selector */}
      <div className="p-4 border-b border-slate-850 relative">
        <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block mb-1.5 px-2">
          Current Workspace
        </label>
        <button
          onClick={() => setShowDropdown(!showDropdown)}
          className="w-full flex items-center justify-between gap-2 px-3 py-2 bg-slate-900 border border-slate-800 hover:border-slate-750 text-slate-200 rounded-lg text-xs font-semibold text-left transition-colors"
        >
          <div className="flex items-center gap-2 truncate">
            <Briefcase size={14} className="text-brand-400 shrink-0" />
            <span className="truncate">{currentWorkspace ? currentWorkspace.name : 'No Workspace'}</span>
          </div>
          <ChevronDown size={14} className="text-slate-400 shrink-0" />
        </button>

        {showDropdown && (
          <div className="absolute left-4 right-4 mt-1 bg-slate-900 border border-slate-800 rounded-lg shadow-xl z-20 max-h-48 overflow-y-auto">
            {workspaces.map((w) => (
              <button
                key={w._id}
                onClick={() => {
                  selectWorkspace(w);
                  setShowDropdown(false);
                }}
                className={`w-full text-left px-3 py-2 text-xs transition-colors block truncate ${
                  currentWorkspace?._id === w._id 
                    ? 'bg-brand-600/10 text-brand-300 font-medium' 
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                {w.name}
              </button>
            ))}
            <button
              onClick={() => {
                setShowDropdown(false);
                setShowWorkspaceModal(true);
              }}
              className="w-full text-left px-3 py-2.5 text-xs text-brand-400 hover:bg-slate-850 border-t border-slate-850 flex items-center gap-1.5 font-semibold transition-colors"
            >
              <Plus size={12} />
              Create Workspace
            </button>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 py-6 space-y-1.5">
        {navItems
          .filter(item => item.roles.includes(user?.role))
          .map((item) => (
            <button
              key={item.name}
              onClick={() => navigate(item.path)}
              className={activeClass(item.path)}
            >
              <item.icon size={18} />
              {item.name}
            </button>
          ))}
      </nav>

      {/* User Session Section */}
      <div className="p-4 border-t border-slate-850 flex flex-col gap-2">
        <div className="flex items-center gap-2.5 px-2 py-1">
          <div className="w-9 h-9 rounded-full bg-brand-700 flex items-center justify-center font-bold text-white text-sm uppercase">
            {user?.name?.substring(0, 2)}
          </div>
          <div className="truncate">
            <h4 className="text-xs font-semibold text-slate-200 truncate">{user?.name}</h4>
            <span className="text-[10px] text-slate-500 capitalize">{user?.role}</span>
          </div>
        </div>
        <button
          onClick={logout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 border border-slate-850 hover:bg-red-500/10 hover:border-red-500/20 hover:text-red-400 rounded-lg text-xs font-medium text-slate-400 transition-colors mt-2"
        >
          <LogOut size={14} />
          Sign Out
        </button>
      </div>

      {/* Create Workspace Modal */}
      {showWorkspaceModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-2xl">
            <h3 className="text-base font-semibold text-white mb-4">Create New Workspace</h3>
            <form onSubmit={handleCreateWorkspace} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-400 block mb-1">Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Acme Marketing, Dev Team"
                  value={newWorkspaceName}
                  onChange={(e) => setNewWorkspaceName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 text-slate-200 rounded-lg text-xs focus:outline-none focus:border-brand-500"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-400 block mb-1">Description (Optional)</label>
                <textarea
                  placeholder="Describe this workspace..."
                  value={newWorkspaceDesc}
                  onChange={(e) => setNewWorkspaceDesc(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 text-slate-200 rounded-lg text-xs h-20 focus:outline-none focus:border-brand-500 resize-none"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowWorkspaceModal(false)}
                  className="px-4 py-2 border border-slate-800 text-slate-400 hover:bg-slate-850 rounded-lg text-xs font-semibold transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-xs font-semibold shadow-lg shadow-brand-500/10 transition-all"
                >
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </aside>
  );
};

export default Sidebar;
