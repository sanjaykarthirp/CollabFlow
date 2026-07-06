import React, { useState, useEffect } from 'react';
import DashboardLayout from '../components/layout/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { User, Layers, Check } from 'lucide-react';

const SettingsView = () => {
  const { user, updateProfile } = useAuth();
  const { currentWorkspace, updateWorkspace } = useWorkspace();

  // Profile forms
  const [profileName, setProfileName] = useState(user?.name || '');
  const [profileEmail, setProfileEmail] = useState(user?.email || '');
  const [profilePassword, setProfilePassword] = useState('');
  const [profileLoading, setProfileLoading] = useState(false);

  // Workspace forms
  const [wsName, setWsName] = useState(currentWorkspace?.name || '');
  const [wsDesc, setWsDesc] = useState(currentWorkspace?.description || '');
  const [wsLoading, setWsLoading] = useState(false);

  // Sync state with loaded context data
  useEffect(() => {
    if (user) {
      setProfileName(user.name || '');
      setProfileEmail(user.email || '');
    }
  }, [user]);

  useEffect(() => {
    if (currentWorkspace) {
      setWsName(currentWorkspace.name || '');
      setWsDesc(currentWorkspace.description || '');
    }
  }, [currentWorkspace]);


  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setProfileLoading(true);
    try {
      const data = { name: profileName, email: profileEmail };
      if (profilePassword.trim()) {
        data.password = profilePassword;
      }
      await updateProfile(data);
      setProfilePassword('');
      alert('Profile updated successfully');
    } catch (err) {
      alert(err.message);
    } finally {
      setProfileLoading(false);
    }
  };

  const handleUpdateWorkspace = async (e) => {
    e.preventDefault();
    if (!currentWorkspace) return;
    setWsLoading(true);
    try {
      await updateWorkspace(currentWorkspace._id, { name: wsName, description: wsDesc });
      alert('Workspace updated successfully');
    } catch (err) {
      alert(err.message);
    } finally {
      setWsLoading(false);
    }
  };

  return (
    <DashboardLayout title="Account & Workspace Settings">
      <div className="max-w-3xl space-y-6">
        
        {/* Profile Settings */}
        <div className="glass-panel p-6 rounded-xl space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2 border-b border-slate-850 pb-3">
            <User size={16} className="text-brand-400" />
            User Profile Configuration
          </h3>

          <form onSubmit={handleUpdateProfile} className="space-y-4 max-w-lg">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-400 block mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="Your Name"
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 text-slate-200 rounded-lg text-xs focus:outline-none focus:border-brand-500"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-400 block mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="email@company.com"
                  value={profileEmail}
                  onChange={(e) => setProfileEmail(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 text-slate-200 rounded-lg text-xs focus:outline-none focus:border-brand-500"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-400 block mb-1">
                New Password (leave blank to keep current)
              </label>
              <input
                type="password"
                placeholder="At least 6 characters"
                value={profilePassword}
                onChange={(e) => setProfilePassword(e.target.value)}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 text-slate-200 rounded-lg text-xs focus:outline-none focus:border-brand-500"
              />
            </div>

            <button
              type="submit"
              disabled={profileLoading}
              className="px-4 py-2 bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white rounded-lg text-xs font-bold transition-all shadow-lg shadow-brand-500/10 flex items-center gap-1.5"
            >
              {profileLoading ? (
                <span className="w-3.5 h-3.5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <Check size={14} />
                  Save Changes
                </>
              )}
            </button>
          </form>
        </div>

        {/* Workspace Configuration Settings */}
        {currentWorkspace && (
          <div className="glass-panel p-6 rounded-xl space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2 border-b border-slate-850 pb-3">
              <Layers size={16} className="text-brand-400" />
              Workspace Specifications
            </h3>

            {currentWorkspace.owner !== user?._id && user?.role !== 'Super Admin' ? (
              <p className="text-xs text-slate-500 italic">
                Only the workspace owner or a Super Admin can alter these parameters.
              </p>
            ) : (
              <form onSubmit={handleUpdateWorkspace} className="space-y-4 max-w-lg">
                <div>
                  <label className="text-xs font-bold text-slate-400 block mb-1">Workspace Name</label>
                  <input
                    type="text"
                    required
                    placeholder="Workspace Name"
                    value={wsName}
                    onChange={(e) => setWsName(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 text-slate-200 rounded-lg text-xs focus:outline-none focus:border-brand-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-400 block mb-1">Description</label>
                  <textarea
                    placeholder="Provide details..."
                    value={wsDesc}
                    onChange={(e) => setWsDesc(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 text-slate-200 rounded-lg text-xs h-20 focus:outline-none focus:border-brand-500 resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={wsLoading}
                  className="px-4 py-2 bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white rounded-lg text-xs font-bold transition-all shadow-lg shadow-brand-500/10 flex items-center gap-1.5"
                >
                  {wsLoading ? (
                    <span className="w-3.5 h-3.5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                  ) : (
                    <>
                      <Check size={14} />
                      Update Workspace
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        )}

      </div>
    </DashboardLayout>
  );
};

export default SettingsView;
