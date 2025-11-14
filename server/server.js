const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const DrawingState = require('./drawing-state.js');
const RoomManager = require('./rooms.js');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const port = process.env.PORT || 3000;

const state = new DrawingState();
const rooms = new RoomManager();

const clientPath = path.join(__dirname, '..', 'client');
app.use(express.static(clientPath));

// This is the main connection block
io.on('connection', (socket) => {
  console.log(`User connected: ${socket.id}`);

  // --- User & Room Management ---
  const user = rooms.addUser(socket.id);
  const defaultRoom = 'main_room';
  socket.join(defaultRoom);

  socket.emit('user_info', user);
  socket.emit('drawing_history', state.getHistory());
  io.in(defaultRoom).emit('update_users', rooms.getUsers(defaultRoom));

  // --- Drawing Events ---
  socket.on('start_draw', (data) => {
    socket.to(defaultRoom).emit('peer_start_draw', { ...data, userId: socket.id });
  });

  socket.on('drawing', (data) => {
    socket.to(defaultRoom).emit('peer_drawing', { ...data, userId: socket.id });
  });

  socket.on('end_draw', (operation) => {
    state.addOperation(operation);
    io.in(defaultRoom).emit('server_bake_operation', operation);
  });

  // --- Cursor Events ---
  socket.on('move_cursor', (data) => {
    socket.to(defaultRoom).emit('peer_move_cursor', {
      ...data,
      userId: socket.id,
      color: user.color,
    });
  });

  // --- Global State Events (Undo/Redo) ---
  socket.on('request_undo', () => {
    if (state.undo()) {
      io.in(defaultRoom).emit('redraw_canvas', state.getHistory());
    }
  });

  socket.on('request_redo', () => {
    if (state.redo()) {
      io.in(defaultRoom).emit('redraw_canvas', state.getHistory());
    }
  });

  // ************************************************
  // ** THIS IS THE LINE YOU NEED TO MOVE/ADD INSIDE **
  // ************************************************
  socket.on('request_history', () => {
    socket.emit('drawing_history', state.getHistory());
  });

  // --- Disconnect ---
  socket.on('disconnect', () => {
    console.log(`User disconnected: ${socket.id}`);
    rooms.removeUser(socket.id);
    io.in(defaultRoom).emit('update_users', rooms.getUsers(defaultRoom));
    io.in(defaultRoom).emit('peer_remove_cursor', { userId: socket.id });
  });

}); // <-- ALL `socket.on` events MUST be BEFORE this closing brace

server.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});