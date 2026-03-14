
require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const jwt = require('jsonwebtoken');

const app = express();
const server = http.createServer(app);

const PORT = process.env.PORT || 4000;
const JWT_SECRET = process.env.JWT_SECRET || 'YourSuperSecretKeyForJwtAuthenticationWhichShouldBeLongEnough!!';
const SHARED_API_SECRET = process.env.SHARED_API_SECRET || 'NodeNetSharedSecret2026';
const SOCKET_PATH = process.env.SOCKET_PATH || '/socket.io';

app.use(cors());
app.use(express.json());

const io = new Server(server, {
  path: SOCKET_PATH,
  cors: {
    origin: '*', // Allow all for dev, restrict in prod
    methods: ['GET', 'POST']
  }
});

// Authentication Middleware for Sockets
io.use((socket, next) => {
  const token = socket.handshake.auth.token || socket.handshake.query.token;
  if (!token) {
    return next(new Error('Authentication error: No token provided'));
  }

  try {
    // Decode JWT to get user claims
    const decoded = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });
    socket.user = decoded;
    // The subject claim ('sub') or 'id' usually contains the userId
    socket.userId = decoded.sub || decoded.id || decoded.nameid; 
    next();
  } catch (err) {
    return next(new Error('Authentication error: Invalid token'));
  }
});

io.on('connection', (socket) => {
  console.log(`User connected: ${socket.userId} (Socket ID: ${socket.id})`);

  // Join a personal room automatically based on UserId
  if (socket.userId) {
    socket.join(`user_${socket.userId}`);
    console.log(`User ${socket.userId} joined room: user_${socket.userId}`);
    // Presence: broadcast UserOnline (exclude self; others need to know this user is online)
    socket.broadcast.emit('UserOnline', socket.userId);
  }

  // Join global rooms based on frontend client logic (feed, calendar, chat)
  socket.on('joinRoom', (roomName) => {
    socket.join(roomName);
    console.log(`User ${socket.userId} joined room: ${roomName}`);
  });

  socket.on('leaveRoom', (roomName) => {
    socket.leave(roomName);
    console.log(`User ${socket.userId} left room: ${roomName}`);
  });

  socket.on('disconnect', () => {
    if (socket.userId) {
      socket.broadcast.emit('UserOffline', socket.userId);
    }
    console.log(`User disconnected: ${socket.userId} (Socket ID: ${socket.id})`);
  });
});

// API Endpoint for .NET to publish events
app.post('/api/events', (req, res) => {
  const { secret, type, payload, targetUserIds, room } = req.body;

  // Simple security check to ensure only .NET can call this endpoint
  if (secret !== SHARED_API_SECRET) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  if (!type || !payload) {
    return res.status(400).json({ error: 'Missing type or payload' });
  }

  try {
    if (targetUserIds && targetUserIds.length > 0) {
      // Send to specific users (e.g. direct notifications, chat messages)
      targetUserIds.forEach(userId => {
        io.to(`user_${userId}`).emit(type, payload);
      });
      console.log(`Emitted '${type}' to specific users: ${targetUserIds.join(', ')}`);
    } else if (room) {
      // Send to a specific room (e.g. 'feed', 'calendar')
      io.to(room).emit(type, payload);
      console.log(`Emitted '${type}' to room: ${room}`);
    } else {
      // Broadcast to everyone (fallback)
      io.emit(type, payload);
      console.log(`Broadcasted '${type}' globally`);
    }

    res.status(200).json({ success: true, message: 'Event dispatched successfully' });
  } catch (error) {
    console.error('Error dispatching event:', error);
    res.status(500).json({ error: 'Internal server error while dispatching event' });
  }
});

app.get('/health', (req, res) => {
  res.status(200).send('Real-time server is running');
});

server.listen(PORT, () => {
  console.log(`Real-Time Server running on port ${PORT} with path ${SOCKET_PATH}`);
});
