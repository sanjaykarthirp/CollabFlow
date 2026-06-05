import React, { useState, useEffect } from 'react';
import DashboardLayout from '../components/layout/DashboardLayout';
import { useWorkspace } from '../context/WorkspaceContext';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import { useSocket } from '../context/SocketContext';
import { 
  Users, 
  UserPlus, 
  Trash2, 
  MessageSquare, 
  Send, 
  Briefcase, 
  Shield, 
  Activity 
} from 'lucide-react';

const Team = () => {
  const { user } = useAuth();
  const socket = useSocket();
  const { currentWorkspace, tasks, inviteMember, removeMember, onlineMembers } = useWorkspace();

  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('Team Member');
  const [inviteLoading, setInviteLoading] = useState(false);

  // Chat/discussion states
  const [chatMessages, setChatMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');

  // Generate workload stats for each member
  const getMemberStats = (memberUserId) => {
    const assignedTasks = tasks.filter(t => t.assignee?._id === memberUserId && t.status !== 'Completed');
    const taskCount = assignedTasks.length;
    
    let workloadStatus = 'Low';
    let workloadColor = 'bg-emerald-500';
    if (taskCount >= 5) {
      workloadStatus = 'High Capacity';
      workloadColor = 'bg-red-500';
    } else if (taskCount >= 3) {
      workloadStatus = 'Medium Capacity';
      workloadColor = 'bg-yellow-500';
    }

    return {
      taskCount,
      workloadStatus,
      workloadColor,
      workloadPercent: Math.min((taskCount / 6) * 100, 100)
    };
  };

  const handleInvite = async (e) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    setInviteLoading(true);
    try {
      await inviteMember(inviteEmail, inviteRole);
      setInviteEmail('');
      alert('Member successfully added to workspace');
    } catch (err) {
      alert(err.message);
    } finally {
      setInviteLoading(false);
    }
  };

  const handleRemove = async (memberUserId) => {
    if (confirm('Are you sure you want to remove this member from the workspace?')) {
      try {
        await removeMember(memberUserId);
        alert('Member removed');
      } catch (err) {
        alert(err.message);
      }
    }
  };

  // Mock workspace-wide team chat sync
  useEffect(() => {
    setChatMessages([
      { id: 1, name: 'Sarah Jenkins', role: 'Project Manager', text: 'Hey team, let\'s make sure we log all task deadlines before tomorrow\'s sync!', time: '10:15 AM' },
      { id: 2, name: 'Alex Rivera', role: 'Developer', text: 'Auth refresh system is completed and pushed to review column. Moving to the API integrations next.', time: '10:42 AM' }
    ]);
  }, [currentWorkspace]);

  // Sync real-time workspace discussions if sockets connected
  useEffect(() => {
    if (!socket || !currentWorkspace) return;

    socket.on('comment:sync', (data) => {
      // Direct comments or generic chat syncs
      const { comment } = data;
      setChatMessages((prev) => [
        ...prev,
        {
          id: Date.now(),
          name: comment.author?.name || 'Collaborator',
          role: comment.author?.role || 'Team Member',
          text: comment.content,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    });

    return () => {
      socket.off('comment:sync');
    };
  }, [socket, currentWorkspace]);

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    const messageData = {
      id: Date.now(),
      name: user.name,
      role: user.role,
      text: newMessage,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setChatMessages((prev) => [...prev, messageData]);

    // Emit chat update via socket
    if (socket && currentWorkspace) {
      socket.emit('comment:new', {
        workspaceId: currentWorkspace._id,
        comment: {
          content: newMessage,
          author: {
            name: user.name,
            role: user.role
          }
        }
      });
    }

    setNewMessage('');
  };

  return (
    <DashboardLayout title="Workspace Roster & Discussion">
      {!currentWorkspace ? (
        <div className="flex flex-col items-center justify-center h-96">
          <p className="text-slate-400 text-sm">Please select a workspace to view team statistics</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Columns - Roster List & Invite */}
          <div className="lg:col-span-2 space-y-6">
            {/* Invite Form */}
            {['Super Admin', 'Project Manager'].includes(user?.role) && (
              <div className="glass-panel p-5 rounded-xl">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-1.5">
                  <UserPlus size={15} className="text-brand-400" />
                  Invite Collaborator
                </h3>
                <form onSubmit={handleInvite} className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="email"
                    required
                    placeholder="collaborator@company.com"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    className="flex-1 px-3 py-2 bg-slate-950 border border-slate-800 text-slate-200 rounded-lg text-xs focus:outline-none focus:border-brand-500"
                  />
                  <select
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value)}
                    className="px-2.5 py-2 bg-slate-950 border border-slate-800 text-slate-300 rounded-lg text-xs focus:outline-none cursor-pointer"
                  >
                    <option value="Team Member">Team Member</option>
                    <option value="Project Manager">Project Manager</option>
                  </select>
                  <button
                    type="submit"
                    disabled={inviteLoading}
                    className="px-4 py-2 bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white rounded-lg text-xs font-bold shrink-0 transition-colors"
                  >
                    Invite
                  </button>
                </form>
              </div>
            )}

            {/* Members List Directory */}
            <div className="glass-panel rounded-xl overflow-hidden">
              <div className="p-4 border-b border-slate-850 bg-slate-900/20">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Workspace Roster</h3>
              </div>
              <div className="divide-y divide-slate-850">
                {currentWorkspace.members.map((m) => {
                  const stats = getMemberStats(m.user._id);
                  const presence = onlineMembers[m.user._id];
                  const isOnline = presence && typeof presence === 'object' ? presence.online : !!presence;
                  
                  return (
                    <div key={m.user._id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      {/* Name Card */}
                      <div className="flex items-center gap-3">
                        <div className="relative">
                          <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center font-bold text-xs text-white uppercase">
                            {m.user.name.substring(0, 2)}
                          </div>
                          {/* Online indicator dot */}
                          <span className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-slate-900 ${
                            isOnline ? 'bg-emerald-500' : 'bg-slate-600'
                          }`} />
                        </div>
                        <div>
                          <h4 className="text-xs font-semibold text-white flex items-center gap-1.5">
                            {m.user.name}
                            {isOnline && (
                              <span className="text-[9px] bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-1 rounded font-bold uppercase">Online</span>
                            )}
                          </h4>
                          <span className="text-[10px] text-slate-500">{m.user.email}</span>
                        </div>
                      </div>

                      {/* Workload Indicator Progress */}
                      <div className="flex-1 max-w-[200px] space-y-1">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="text-slate-400 font-semibold">{stats.workloadStatus}</span>
                          <span className="text-slate-500 font-bold">{stats.taskCount} active tasks</span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-950 border border-slate-850 rounded-full overflow-hidden">
                          <div 
                            className={`h-full rounded-full transition-all duration-300 ${stats.workloadColor}`}
                            style={{ width: `${stats.workloadPercent}%` }}
                          />
                        </div>
                      </div>

                      {/* Role & Actions */}
                      <div className="flex items-center gap-4 justify-between sm:justify-start">
                        <div className="flex items-center gap-1 text-[10px] bg-slate-900 border border-slate-850 px-2 py-0.5 rounded-full text-slate-350">
                          <Shield size={10} className="text-brand-400" />
                          <span>{m.role}</span>
                        </div>

                        {/* Remove Action */}
                        {['Super Admin', 'Project Manager'].includes(user?.role) && m.user._id !== currentWorkspace.owner && m.user._id !== user._id && (
                          <button
                            onClick={() => handleRemove(m.user._id)}
                            className="p-1 text-slate-500 hover:text-red-400 transition-colors"
                            title="Remove from Workspace"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Columns - Team Discussion Room */}
          <div className="glass-panel rounded-xl flex flex-col h-[600px]">
            <div className="p-4 border-b border-slate-850 bg-slate-900/20 flex items-center gap-2">
              <MessageSquare size={16} className="text-brand-400" />
              <h3 className="text-xs font-bold text-slate-200">Workspace Chat</h3>
            </div>

            {/* Chat Messages viewport */}
            <div className="flex-1 p-4 overflow-y-auto space-y-4">
              {chatMessages.map((msg, idx) => (
                <div key={idx} className="flex flex-col gap-1 text-xs">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-white">{msg.name}</span>
                      <span className="text-[9px] text-slate-500">{msg.role}</span>
                    </div>
                    <span className="text-[9px] text-slate-550">{msg.time}</span>
                  </div>
                  <p className="bg-slate-950/40 border border-slate-850/50 p-2.5 rounded-lg text-slate-300 leading-snug">
                    {msg.text}
                  </p>
                </div>
              ))}
            </div>

            {/* Message input footer */}
            <form onSubmit={handleSendMessage} className="p-3 border-t border-slate-850 flex gap-2">
              <input
                type="text"
                placeholder="Message team..."
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                className="flex-1 px-3 py-1.5 bg-slate-950 border border-slate-800 text-slate-200 rounded-lg text-xs focus:outline-none"
              />
              <button
                type="submit"
                className="p-1.5 bg-brand-600 hover:bg-brand-500 text-white rounded-lg transition-colors shrink-0 flex items-center justify-center"
              >
                <Send size={14} />
              </button>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default Team;
