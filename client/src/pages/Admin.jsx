import React, { useState, useEffect } from 'react';
import DashboardLayout from '../components/layout/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import { ShieldAlert, Users, FolderKanban, Trello, Layers, Trash2, Key, Activity } from 'lucide-react';

const Admin = () => {
  const { user: currentUser } = useAuth();
  
  const [metrics, setMetrics] = useState({
    totalUsers: 0,
    activeUsers: 0,
    totalProjects: 0,
    totalTasks: 0,
    totalWorkspaces: 0
  });
  const [usersList, setUsersList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  const fetchAdminData = async () => {
    setLoading(true);
    setErr('');
    try {
      const [metricsRes, usersRes] = await Promise.all([
        api.get('/admin/metrics'),
        api.get('/admin/users')
      ]);
      setMetrics(metricsRes.data);
      setUsersList(usersRes.data);
    } catch (error) {
      setErr(error.response?.data?.message || 'Failed to load system administration details');
    } finally {
      setLoading(false);
    }
  };

  // useEffect placed after fetchAdminData declaration to avoid accessing const before it is declared
  useEffect(() => {
    if (currentUser?.role === 'Super Admin') {
      fetchAdminData();
    }
  }, [currentUser]);

  const handleRoleChange = async (userId, newRole) => {
    try {
      const res = await api.put(`/admin/users/${userId}/role`, { role: newRole });
      setUsersList(prev => prev.map(u => u._id === userId ? { ...u, role: res.data.role } : u));
      alert('User role promoted successfully');
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to change role');
    }
  };

  const handleDeleteUser = async (userId) => {
    if (confirm('Are you sure you want to permanently delete this user account from the platform?')) {
      try {
        await api.delete(`/admin/users/${userId}`);
        setUsersList(prev => prev.filter(u => u._id !== userId));
        setMetrics(prev => ({ ...prev, totalUsers: prev.totalUsers - 1 }));
        alert('User account purged successfully');
      } catch (error) {
        alert(error.response?.data?.message || 'Failed to delete user');
      }
    }
  };

  if (currentUser?.role !== 'Super Admin') {
    return (
      <DashboardLayout title="Access Denied">
        <div className="flex flex-col items-center justify-center h-96 text-center space-y-3">
          <ShieldAlert className="text-red-500" size={48} />
          <h3 className="text-base font-bold text-white">Super Admin Access Required</h3>
          <p className="text-xs text-slate-400 max-w-sm">
            Your current account role does not have authorization parameters to access the platform settings.
          </p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Platform Administration Panel">
      <div className="space-y-6">
        
        {/* System metrics cards */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 animate-pulse">
            {[1, 2, 3, 4].map(idx => (
              <div key={idx} className="h-24 bg-slate-905 border border-slate-850 rounded-xl" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="glass-panel p-4 rounded-xl flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-500">Total Users</span>
                <p className="text-xl font-bold text-white mt-1">{metrics.totalUsers}</p>
              </div>
              <div className="text-slate-500"><Users size={18} /></div>
            </div>

            <div className="glass-panel p-4 rounded-xl flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-500">Active accounts</span>
                <p className="text-xl font-bold text-white mt-1">{metrics.activeUsers}</p>
              </div>
              <div className="text-emerald-500"><Activity size={18} /></div>
            </div>

            <div className="glass-panel p-4 rounded-xl flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-500">Total Projects</span>
                <p className="text-xl font-bold text-white mt-1">{metrics.totalProjects}</p>
              </div>
              <div className="text-slate-500"><FolderKanban size={18} /></div>
            </div>

            <div className="glass-panel p-4 rounded-xl flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-500">Total Tasks</span>
                <p className="text-xl font-bold text-white mt-1">{metrics.totalTasks}</p>
              </div>
              <div className="text-slate-500"><Trello size={18} /></div>
            </div>

            <div className="glass-panel p-4 rounded-xl flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-500">Total Workspaces</span>
                <p className="text-xl font-bold text-white mt-1">{metrics.totalWorkspaces}</p>
              </div>
              <div className="text-slate-500"><Layers size={18} /></div>
            </div>
          </div>
        )}

        {/* User roster */}
        <div className="glass-panel rounded-xl overflow-hidden">
          <div className="p-4 border-b border-slate-850 bg-slate-900/20 flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">User Directory Administration</h3>
            <span className="text-[10px] text-slate-500 font-semibold">{usersList.length} users registered</span>
          </div>

          <div className="overflow-x-auto">
            {loading ? (
              <div className="p-12 text-center text-xs text-slate-500">Retrieving user roster...</div>
            ) : err ? (
              <div className="p-12 text-center text-xs text-red-400">{err}</div>
            ) : (
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-850 text-slate-500 uppercase font-bold text-[10px]">
                    <th className="p-4">Name / ID</th>
                    <th className="p-4">Email</th>
                    <th className="p-4">Access Role</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-850/50">
                  {usersList.map((usr) => (
                    <tr key={usr._id} className="hover:bg-slate-900/5 transition-colors">
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-slate-800 flex items-center justify-center font-bold text-[9px] text-brand-400 uppercase">
                            {usr.name.substring(0, 2)}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-200">{usr.name}</p>
                            <span className="text-[9px] text-slate-500">ID: {usr._id}</span>
                          </div>
                        </div>
                      </td>
                      <td className="p-4 text-slate-350">{usr.email}</td>
                      <td className="p-4">
                        <select
                          value={usr.role}
                          disabled={usr._id === currentUser._id}
                          onChange={(e) => handleRoleChange(usr._id, e.target.value)}
                          className="px-2 py-1 bg-slate-900 border border-slate-800 text-slate-300 rounded focus:outline-none text-[11px] disabled:opacity-40 cursor-pointer"
                        >
                          <option value="Team Member">Team Member</option>
                          <option value="Project Manager">Project Manager</option>
                          <option value="Super Admin">Super Admin</option>
                        </select>
                      </td>
                      <td className="p-4 text-right">
                        <button
                          onClick={() => handleDeleteUser(usr._id)}
                          disabled={usr._id === currentUser._id}
                          className="p-1.5 text-slate-500 hover:text-red-400 disabled:opacity-30 disabled:hover:text-slate-500 transition-colors"
                          title="Purge User Account"
                        >
                          <Trash2 size={15} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

      </div>
    </DashboardLayout>
  );
};

export default Admin;
