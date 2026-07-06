import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../utils/api';
import { useAuth } from './AuthContext';
import { useSocket } from './SocketContext';

const WorkspaceContext = createContext();

export const WorkspaceProvider = ({ children }) => {
  const { user } = useAuth();
  const socket = useSocket();

  const [workspaces, setWorkspaces] = useState([]);
  const [currentWorkspace, setCurrentWorkspace] = useState(null);
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [onlineMembers, setOnlineMembers] = useState({});
  const [loading, setLoading] = useState(false);

  // Set up socket listeners for real-time syncing
  useEffect(() => {
    if (!socket || !currentWorkspace) return;

    // Join current workspace room
    socket.emit('workspace:join', currentWorkspace._id);

    // Sync task events
    socket.on('task:sync', (data) => {
      const { action, task, taskId } = data;
      if (action === 'create') {
        setTasks((prev) => [task, ...prev]);
      } else if (action === 'update') {
        setTasks((prev) => prev.map((t) => (t._id === task._id ? task : t)));
      } else if (action === 'delete') {
        setTasks((prev) => prev.filter((t) => t._id !== taskId));
      }
    });

    // Sync project events
    socket.on('project:sync', (data) => {
      const { action, project, projectId } = data;
      if (action === 'create') {
        setProjects((prev) => [...prev, project]);
      } else if (action === 'update') {
        setProjects((prev) => prev.map((p) => (p._id === project._id ? project : p)));
      } else if (action === 'delete') {
        setProjects((prev) => prev.filter((p) => p._id !== projectId));
        setTasks((prev) => prev.filter((t) => t.project !== projectId));
      }
    });

    // Sync notification events
    socket.on('notification:sync', (notif) => {
      setNotifications((prev) => [notif, ...prev]);
    });

    // Sync online statuses of team members
    socket.on('user:status-changed', (data) => {
      const { userId, status, lastSeen } = data;
      setOnlineMembers((prev) => ({
        ...prev,
        [userId]: {
          online: status === 'online',
          lastSeen
        },
      }));
    });

    return () => {
      socket.off('task:sync');
      socket.off('project:sync');
      socket.off('notification:sync');
      socket.off('user:status-changed');
    };
  }, [socket, currentWorkspace]);

  const selectWorkspace = async (workspace) => {
    setCurrentWorkspace(workspace);
    if (!workspace) return;

    setLoading(true);
    try {
      // Fetch projects and tasks
      const [projRes, taskRes] = await Promise.all([
        api.get(`/projects?workspaceId=${workspace._id}`),
        api.get(`/tasks?workspaceId=${workspace._id}`),
      ]);
      setProjects(projRes.data);
      setTasks(taskRes.data);

      // Set initial online members status from populated list
      const initialOnline = {};
      workspace.members.forEach((m) => {
        initialOnline[m.user._id] = {
          online: m.user.status === 'online',
          lastSeen: m.user.lastSeen
        };
      });
      setOnlineMembers(initialOnline);
    } catch (err) {
      console.error('Error loading workspace resources', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchWorkspaces = async () => {
    try {
      const res = await api.get('/workspaces');
      setWorkspaces(res.data);
      if (res.data.length > 0 && !currentWorkspace) {
        // Default to first workspace
        selectWorkspace(res.data[0]);
      }
    } catch (err) {
      console.error('Error fetching workspaces', err);
    }
  };

  const fetchNotifications = async () => {
    try {
      const res = await api.get('/notifications');
      setNotifications(res.data);
    } catch (err) {
      console.error('Error fetching notifications', err);
    }
  };

  // Placed after all function declarations to avoid accessing const before declaration
  useEffect(() => {
    if (user) {
      fetchWorkspaces();
      fetchNotifications();
    } else {
      setWorkspaces([]);
      setCurrentWorkspace(null);
      setProjects([]);
      setTasks([]);
      setNotifications([]);
      setOnlineMembers({});
    }
  }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  const createWorkspace = async (name, description) => {
    try {
      const res = await api.post('/workspaces', { name, description });
      setWorkspaces((prev) => [...prev, res.data]);
      selectWorkspace(res.data);
      return res.data;
    } catch (err) {
      throw new Error(err.response?.data?.message || 'Failed to create workspace', { cause: err });
    }
  };

  const updateWorkspace = async (id, workspaceData) => {
    try {
      const res = await api.put(`/workspaces/${id}`, workspaceData);
      setCurrentWorkspace(res.data);
      setWorkspaces((prev) => prev.map((w) => (w._id === id ? res.data : w)));
      return res.data;
    } catch (err) {
      throw new Error(err.response?.data?.message || 'Failed to update workspace', { cause: err });
    }
  };

  const inviteMember = async (email, role) => {
    if (!currentWorkspace) return;
    try {
      const res = await api.post(`/workspaces/${currentWorkspace._id}/members`, { email, role });
      setCurrentWorkspace(res.data);
      setWorkspaces((prev) => prev.map((w) => (w._id === res.data._id ? res.data : w)));
      return res.data;
    } catch (err) {
      throw new Error(err.response?.data?.message || 'Failed to invite member', { cause: err });
    }
  };

  const removeMember = async (memberUserId) => {
    if (!currentWorkspace) return;
    try {
      const res = await api.delete(`/workspaces/${currentWorkspace._id}/members/${memberUserId}`);
      setCurrentWorkspace(res.data);
      setWorkspaces((prev) => prev.map((w) => (w._id === res.data._id ? res.data : w)));
      return res.data;
    } catch (err) {
      throw new Error(err.response?.data?.message || 'Failed to remove member', { cause: err });
    }
  };

  const createProject = async (projectData) => {
    if (!currentWorkspace) return;
    try {
      const res = await api.post('/projects', {
        ...projectData,
        workspaceId: currentWorkspace._id,
      });
      setProjects((prev) => [...prev, res.data]);

      if (socket) {
        socket.emit('project:change', {
          workspaceId: currentWorkspace._id,
          action: 'create',
          project: res.data
        });
      }
      return res.data;
    } catch (err) {
      throw new Error(err.response?.data?.message || 'Failed to create project', { cause: err });
    }
  };

  const updateProject = async (projectId, projectData) => {
    try {
      const res = await api.put(`/projects/${projectId}`, projectData);
      setProjects((prev) => prev.map((p) => (p._id === projectId ? res.data : p)));

      if (socket) {
        socket.emit('project:change', {
          workspaceId: currentWorkspace._id,
          action: 'update',
          project: res.data
        });
      }
      return res.data;
    } catch (err) {
      throw new Error(err.response?.data?.message || 'Failed to update project', { cause: err });
    }
  };

  const deleteProject = async (projectId) => {
    try {
      await api.delete(`/projects/${projectId}`);
      setProjects((prev) => prev.filter((p) => p._id !== projectId));
      setTasks((prev) => prev.filter((t) => t.project !== projectId));

      if (socket) {
        socket.emit('project:change', {
          workspaceId: currentWorkspace._id,
          action: 'delete',
          projectId
        });
      }
    } catch (err) {
      throw new Error(err.response?.data?.message || 'Failed to delete project', { cause: err });
    }
  };

  const createTask = async (taskData) => {
    if (!currentWorkspace) return;
    try {
      const res = await api.post('/tasks', {
        ...taskData,
        workspaceId: currentWorkspace._id,
      });
      setTasks((prev) => [res.data, ...prev]);

      // Emit socket event
      if (socket) {
        socket.emit('task:change', {
          workspaceId: currentWorkspace._id,
          action: 'create',
          task: res.data,
        });
      }
      return res.data;
    } catch (err) {
      throw new Error(err.response?.data?.message || 'Failed to create task', { cause: err });
    }
  };

  const updateTask = async (taskId, taskData) => {
    try {
      const res = await api.put(`/tasks/${taskId}`, taskData);
      setTasks((prev) => prev.map((t) => (t._id === taskId ? res.data : t)));

      // Emit socket event
      if (socket) {
        socket.emit('task:change', {
          workspaceId: currentWorkspace._id,
          action: 'update',
          task: res.data,
        });
      }
      return res.data;
    } catch (err) {
      throw new Error(err.response?.data?.message || 'Failed to update task', { cause: err });
    }
  };

  const deleteTask = async (taskId) => {
    try {
      await api.delete(`/tasks/${taskId}`);
      setTasks((prev) => prev.filter((t) => t._id !== taskId));

      // Emit socket event
      if (socket) {
        socket.emit('task:change', {
          workspaceId: currentWorkspace._id,
          action: 'delete',
          taskId,
        });
      }
    } catch (err) {
      throw new Error(err.response?.data?.message || 'Failed to delete task', { cause: err });
    }
  };


  const markNotificationRead = async (notifId) => {
    try {
      await api.put(`/notifications/${notifId}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n._id === notifId ? { ...n, read: true } : n))
      );
    } catch (err) {
      console.error('Error reading notification', err);
    }
  };

  const markAllNotificationsRead = async () => {
    try {
      await api.put('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch (err) {
      console.error('Error reading all notifications', err);
    }
  };

  return (
    <WorkspaceContext.Provider
      value={{
        workspaces,
        currentWorkspace,
        projects,
        tasks,
        notifications,
        onlineMembers,
        loading,
        fetchWorkspaces,
        selectWorkspace,
        createWorkspace,
        updateWorkspace,
        inviteMember,
        removeMember,
        createProject,
        updateProject,
        deleteProject,
        createTask,
        updateTask,
        deleteTask,
        fetchNotifications,
        markNotificationRead,
        markAllNotificationsRead,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
};

export const useWorkspace = () => useContext(WorkspaceContext);
