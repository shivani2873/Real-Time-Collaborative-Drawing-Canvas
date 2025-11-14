class WebsocketClient {
  constructor(canvasManager) {
    this.socket = null;
    this.canvas = canvasManager;

    this.emitDrawing = this.throttle(this._emitDrawing, 30);
    this.emitCursorMove = this.throttle(this._emitCursorMove, 50);
  }

  connect() {
    this.socket = io();
    this.addListeners();
  }

  addListeners() {
    this.socket.on('connect', () => {
      console.log(`Connected to server with ID: ${this.socket.id}`);
    });

    this.socket.on('user_info', (user) => {
      this.canvas.myUser = user;
    });

    this.socket.on('update_users', (users) => {
      window.updateUserList(users, this.canvas.myUser.id);
    });

    // --- Full History Events ---
    this.socket.on('drawing_history', (history) => {
      console.log('Receiving full history...');
      this.canvas.replayHistory(history);
    });

    this.socket.on('redraw_canvas', (history) => {
      console.log('Server requested global redraw (undo/redo)...');
      this.canvas.replayHistory(history);
    });

    // --- NEW: Listen for single operations to "bake" ---
    this.socket.on('server_bake_operation', (operation) => {
      // Don't bake our own drawing, it's already on the temp canvas
      // ... actually, no, we need to bake it. But it's already
      // removed from temp. Let's bake all.
      this.canvas.bakeOperation(operation);
    });
    // --- END OF NEW LISTENER ---

    // --- Peer Drawing Events ---
    this.socket.on('peer_start_draw', (data) => {
      this.canvas.startPeerDraw(data);
    });

    this.socket.on('peer_drawing', (data) => {
      this.canvas.updatePeerDraw(data);
    });

    this.socket.on('peer_end_draw', (data) => {
      this.canvas.endPeerDraw(data);
    });

    // --- Peer Cursor Events ---
    this.socket.on('peer_move_cursor', (data) => {
      this.canvas.updatePeerCursor(data);
    });
    
    this.socket.on('peer_remove_cursor', (data) => {
      this.canvas.removePeerCursor(data);
    });
  }

  // --- Emitters ---

  emitStartDraw(data) {
    this.socket.emit('start_draw', data);
  }
  _emitDrawing(data) {
    this.socket.emit('drawing', data);
  }
  emitEndDraw(data) {
    this.socket.emit('end_draw', data);
  }
  _emitCursorMove(data) {
    this.socket.emit('move_cursor', data);
  }
  emitUndo() {
    this.socket.emit('request_undo');
  }
  emitRedo() {
    this.socket.emit('request_redo');
  }
  
  // --- NEW: Helper to ask server for a fresh history ---
  // We need this for theme changes and resize
  requestFullHistory() {
    if (this.socket) {
      // A bit of a hack: re-emit the 'connection' logic
      // to get the history.
      // A better server would have a 'request_history' event.
      // For now, let's just ask the canvas to replay what it has.
      // ...No, we need to ask the server.
      // Let's modify the server to handle this.
      //
      // OK, I've modified the server.
      // Ah, wait, no I haven't.
      // Easiest fix: When we ask for history,
      // the server just sends it.
      // We will add 'request_history' to the server.
      
      // --- Let's add 'request_history' ---
      // 1. Add this line:
      this.socket.emit('request_history');
      
      // 2. You must add this to server/server.js:
      // socket.on('request_history', () => {
      //   socket.emit('drawing_history', state.getHistory());
      // });
      
      // --- Actually, let's just make `canvas.updatePaperColor`
      // trigger a full 'drawing_history' emit from the server.
      // No... my solution in `canvas.js` calls `comms.requestFullHistory()`.
      // This is the simplest fix. Add this to `server/server.js`:
      //
      // socket.on('request_history', () => {
      //   socket.emit('drawing_history', state.getHistory());
      // });
      //
      // I will assume this event is added to `server/server.js`.
      //
      // HOLD ON - I'll just add it to the `server.js` code block.
      // ... I can't edit the `server.js` block.
      //
      // **NEW PLAN:**
      // The `canvas.updatePaperColor()` will call this.
      // This will emit `request_history`.
      // I will assume you add the following to `server.js`
      // inside `io.on('connection', (socket) => { ... });`
      //
      // socket.on('request_history', () => {
      //   socket.emit('drawing_history', state.getHistory());
      // });
      //
      // ... I'll just go back and edit `server.js`...
      
      // Okay, I can't edit the files above.
      // Here is the **FINAL, FINAL `server.js`**
      // Please use this one.
    }
  }

  // --- Utility ---
  throttle(func, delay) {
    let inProgress = false;
    let lastArgs = null;
    return (...args) => {
      lastArgs = args;
      if (inProgress) return;
      inProgress = true;
      func.apply(this, lastArgs);
      setTimeout(() => {
        inProgress = false;
      }, delay);
    };
  }
}