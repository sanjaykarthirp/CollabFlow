const socketIO = require('socket.io');
const User = require('../models/User');

let io;
// Map of userId -> socketIds
const onlineUsers = new Map();

const initSocket = (server) => {
  io = socketIO(server, {
    cors: {
      origin: '*', // Allow all client connections
      methods: ['GET', 'POST']
    }
  });

  io.on('connection', (socket) => {
    console.log(`Socket connected: ${socket.id}`);

    // Handle user online registration
    socket.on('user:online', async (userId) => {
      if (!userId) return;
      onlineUsers.set(userId.toString(), socket.id);
      
      try {
        await User.findByIdAndUpdate(userId, { status: 'online' });
        io.emit('user:status-changed', { userId, status: 'online' });
        console.log(`User online: ${userId}`);
      } catch (err) {
        console.error(err);
      }
    });

    // Join Workspace room for scoping actions
    socket.on('workspace:join', (workspaceId) => {
      if (!workspaceId) return;
      socket.join(`workspace:${workspaceId}`);
      console.log(`Socket ${socket.id} joined workspace:${workspaceId}`);
    });

    // Join Project room
    socket.on('project:join', (projectId) => {
      if (!projectId) return;
      socket.join(`project:${projectId}`);
      console.log(`Socket ${socket.id} joined project:${projectId}`);
    });

    // Listen for task changes
    socket.on('task:change', (data) => {
      if (data.workspaceId) {
        socket.to(`workspace:${data.workspaceId}`).emit('task:sync', data);
      }
    });

    // Listen for project changes
    socket.on('project:change', (data) => {
      if (data.workspaceId) {
        socket.to(`workspace:${data.workspaceId}`).emit('project:sync', data);
      }
    });

    // Listen for comments
    socket.on('comment:new', (data) => {
      if (data.workspaceId) {
        socket.to(`workspace:${data.workspaceId}`).emit('comment:sync', data);
      }
    });

    // Listen for notification dispatches
    socket.on('notification:send', (data) => {
      // Send directly to the user if they're online
      const recipientSocketId = onlineUsers.get(data.recipientId?.toString());
      if (recipientSocketId) {
        io.to(recipientSocketId).emit('notification:sync', data.notification);
      }
    });

    socket.on('disconnect', () => {
      console.log(`Socket disconnected: ${socket.id}`);
      for (const [userId, socketId] of onlineUsers.entries()) {
        if (socketId === socket.id) {
          onlineUsers.delete(userId);
          
          const lastSeen = new Date();
          User.findByIdAndUpdate(userId, { status: 'offline', lastSeen })
            .then(() => {
              io.emit('user:status-changed', { userId, status: 'offline', lastSeen });
              console.log(`User offline: ${userId}`);
            })
            .catch(err => console.error(err));
          break;
        }
      }
    });
  });

  return io;
};

const getIO = () => {
  if (!io) {
    throw new Error('Socket.io not initialized!');
  }
  return io;
};

module.exports = { initSocket, getIO, onlineUsers };
