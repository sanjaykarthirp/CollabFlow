import React, { useState } from 'react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { useAuth } from '../../context/AuthContext';
import { Bell, Check, User, Calendar, ExternalLink } from 'lucide-react';

const Navbar = ({ title }) => {
  const { user } = useAuth();
  const { 
    notifications, 
    markNotificationRead, 
    markAllNotificationsRead 
  } = useWorkspace();

  const [showNotifications, setShowNotifications] = useState(false);
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <header className="h-16 border-b border-slate-800 bg-slate-950/60 backdrop-blur-md flex items-center justify-between px-6 sticky top-0 z-30">
      {/* Title / Section Name */}
      <div>
        <h2 className="text-base font-semibold text-white tracking-wide">{title}</h2>
      </div>

      {/* Action center */}
      <div className="flex items-center gap-4">
        {/* Notification center */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="w-9 h-9 rounded-lg border border-slate-800 hover:border-slate-700 bg-slate-900/50 flex items-center justify-center text-slate-400 hover:text-slate-200 transition-colors relative"
          >
            <Bell size={18} />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-brand-600 text-[9px] font-bold text-white flex items-center justify-center border border-slate-950">
                {unreadCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl z-30 py-2">
              <div className="flex items-center justify-between px-4 py-2 border-b border-slate-850">
                <span className="text-xs font-semibold text-slate-200">Notifications</span>
                {unreadCount > 0 && (
                  <button
                    onClick={markAllNotificationsRead}
                    className="text-[10px] font-semibold text-brand-400 hover:text-brand-300 flex items-center gap-0.5"
                  >
                    <Check size={10} />
                    Mark all read
                  </button>
                )}
              </div>
              
              <div className="max-h-64 overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="px-4 py-6 text-center text-xs text-slate-500">
                    No notifications yet
                  </div>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n._id}
                      onClick={() => markNotificationRead(n._id)}
                      className={`px-4 py-3 border-b border-slate-850/50 flex flex-col gap-1 transition-colors cursor-pointer ${
                        !n.read ? 'bg-brand-500/5 hover:bg-brand-500/10' : 'hover:bg-slate-850'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-[10px] font-semibold uppercase tracking-wider ${
                          n.type === 'Assignment' ? 'text-blue-400' :
                          n.type === 'Deadline' ? 'text-red-400' : 'text-slate-400'
                        }`}>
                          {n.type}
                        </span>
                        <span className="text-[9px] text-slate-500">
                          {new Date(n.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 leading-snug">{n.message}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Card */}
        <div className="h-9 border border-slate-800 bg-slate-900/50 rounded-lg px-3 flex items-center gap-2">
          <div className="w-5 h-5 rounded-full bg-indigo-600 flex items-center justify-center font-bold text-[10px] text-white uppercase">
            {user?.name?.charAt(0)}
          </div>
          <span className="text-xs font-medium text-slate-300">{user?.name}</span>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
