Collaborative Canvas – Real-Time Drawing Application

This project is a multi-user, real-time collaborative drawing application that allows multiple users to draw simultaneously on a shared canvas. It is built using Node.js, Express, Socket.io, and Vanilla JavaScript, leveraging the HTML5 Canvas API for rendering.

Project Overview

The application enables users to connect to a single shared canvas where all drawing actions are synchronized in real time. Any user’s drawing updates are instantly visible to all connected participants, creating a smooth collaborative experience similar to online whiteboarding tools.

Key Features

Real-Time Synchronization
All drawing actions are broadcast instantly using WebSockets, ensuring minimal latency between users.

Multi-User Collaboration
Multiple users can draw on the same canvas at the same time without conflicts.

Drawing Tools
Includes a brush tool, eraser, color selection, and adjustable stroke width for flexible drawing.

Live Cursor Tracking
Users can see the real-time cursor positions of other participants, improving collaboration awareness.

Global Undo & Redo
Undo and redo operations work globally. Any user can undo or redo the most recent drawing action performed by any participant.

Active User List
Displays a list of currently connected users along with their assigned colors for easy identification.

How It Works (High-Level)

Server Side:
The server maintains the drawing state and broadcasts drawing events using Socket.io.

Client Side:
The canvas captures user interactions and emits drawing events to the server, which are then synchronized across all connected clients.

State Management:
Drawing history is stored in server memory to support features like global undo/redo and canvas re-synchronization.

Known Limitations

No Persistent Storage
The drawing state exists only in server memory and resets if the server restarts.

Basic Eraser Implementation
The eraser works by drawing over strokes with a background color rather than performing true pixel removal.

Canvas Resize Handling
Resizing the browser clears the canvas and requires reloading the drawing history from the server.

Single Global Canvas
The application does not currently support multiple rooms or separate canvases.

Time Investment

Estimated Development Time: 6–8 hours

Backend setup and WebSocket state handling

Canvas rendering and drawing logic

Real-time event synchronization

UI styling and documentation
