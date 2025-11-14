class CanvasManager {
  constructor(mainCanvasEl, tempCanvasEl) {
    this.mainCanvas = mainCanvasEl;
    this.mainCtx = mainCanvasEl.getContext('2d');
    this.tempCanvas = tempCanvasEl;
    this.tempCtx = tempCanvasEl.getContext('2d');

    this.isDrawing = false;
    this.tool = 'brush';
    this.strokeWidth = 5;
    this.color = '#000000';
    this.myUser = null;
    this.comms = null;

    this.currentPath = [];
    this.peerDrawings = new Map();
    this.peerCursors = new Map();
    
    // --- UPDATE: Get paper color for eraser ---
    this.paperColor = '#FFFFFF'; // Default
    this.updatePaperColor(); // Get the real color on init

    this.resizeCanvases();
    this.addEventListeners();
    
    requestAnimationFrame(this.liveRedrawLoop.bind(this));
  }

  // --- Setup ---

  setCommunicationModule(comms) {
    this.comms = comms;
  }

  addEventListeners() {
    window.addEventListener('resize', () => {
        this.resizeCanvases();
        // After resize, must redraw history
        if (this.comms) {
            this.comms.requestFullHistory();
        }
    });
    this.tempCanvas.addEventListener('mousedown', this.onMouseDown.bind(this));
    this.tempCanvas.addEventListener('mousemove', this.onMouseMove.bind(this));
    this.tempCanvas.addEventListener('mouseup', this.onMouseUp.bind(this));
    this.tempCanvas.addEventListener('mouseleave', this.onMouseUp.bind(this));
  }

  resizeCanvases() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    
    this.mainCanvas.width = width;
    this.mainCanvas.height = height;
    this.tempCanvas.width = width;
    this.tempCanvas.height = height;
    
    this.updatePaperColor(); // Update paper color on resize
  }
  
  // --- NEW: Update paper color ---
  /**
   * Reads the canvas background color from CSS.
   * This ensures the eraser is always the correct color.
   */
  updatePaperColor() {
    const canvasStyle = window.getComputedStyle(this.mainCanvas);
    this.paperColor = canvasStyle.backgroundColor;
    
    // We must redraw history if the paper color changes,
    // so eraser strokes update to the new color.
    if (this.comms) {
      this.comms.requestFullHistory();
    }
  }

  // --- Toolbar Methods ---

  setColor(color) {
    this.color = color;
  }

  setStrokeWidth(width) {
    this.strokeWidth = width;
  }

  setTool(tool) {
    this.tool = tool;
  }

  // --- Mouse Event Handlers ---

  getMousePos(e) {
    return { x: e.clientX, y: e.clientY };
  }

  onMouseDown(e) {
    this.isDrawing = true;
    const pos = this.getMousePos(e);
    this.currentPath = [{ x: pos.x, y: pos.y }];

    const drawOptions = this.getCurrentDrawOptions();
    this.comms.emitStartDraw({ ...pos, ...drawOptions });
  }

  onMouseMove(e) {
    const pos = this.getMousePos(e);
    this.comms.emitCursorMove(pos);
    if (!this.isDrawing) return;
    this.currentPath.push(pos);
    this.comms.emitDrawing(pos);
  }

  onMouseUp(e) {
    if (!this.isDrawing) return;
    this.isDrawing = false;

    // --- UPDATE: Send the full operation ---
    // We get the options (tool, width, color)
    const operation = this.getCurrentDrawOptions();
    // We add the path to it
    operation.path = this.currentPath;
    
    this.comms.emitEndDraw(operation);
    // --- END OF UPDATE ---

    this.currentPath = [];
  }

  // --- UPDATE: Modified to be theme-aware ---
  getCurrentDrawOptions() {
    const isEraser = this.tool === 'eraser';
    return {
      // For eraser, send `null` color. Color is decided at render-time.
      color: isEraser ? null : this.color,
      width: this.strokeWidth,
      tool: this.tool,
    };
  }

  // --- Drawing Logic ---

  /**
   * NEW: Called by WebSocket to draw a *single* completed
   * operation onto the main (history) canvas.
   */
  bakeOperation(op) {
    // Determine the correct color *at render time*
    const drawColor = (op.tool === 'eraser') ? this.paperColor : op.color;
    this.drawPath(this.mainCtx, op.path, drawColor, op.width);
  }

  /**
   * UPDATE: Modified to be theme-aware
   * Clears and redraws the MAIN (history) canvas from scratch.
   */
  replayHistory(history) {
    this.mainCtx.clearRect(0, 0, this.mainCanvas.width, this.mainCanvas.height);
    history.forEach(op => {
      // Determine the correct color *at render time*
      const drawColor = (op.tool === 'eraser') ? this.paperColor : op.color;
      this.drawPath(this.mainCtx, op.path, drawColor, op.width);
    });
  }

  /**
   * UPDATE: Modified to be theme-aware
   * The high-frequency redraw loop for the TEMP (live) canvas.
   */
  liveRedrawLoop() {
    this.tempCtx.clearRect(0, 0, this.tempCanvas.width, this.tempCanvas.height);

    // 1. Draw our *own* current (unfinished) path
    if (this.currentPath.length > 1) {
      const options = this.getCurrentDrawOptions();
      const drawColor = (options.tool === 'eraser') ? this.paperColor : options.color;
      this.drawPath(this.tempCtx, this.currentPath, drawColor, options.width);
    }

    // 2. Draw all *peer* current (unfinished) paths
    for (const [userId, drawing] of this.peerDrawings.entries()) {
      if (drawing.path.length > 1) {
        const drawColor = (drawing.tool === 'eraser') ? this.paperColor : drawing.color;
        this.drawPath(this.tempCtx, drawing.path, drawColor, drawing.width);
      }
    }

    // 3. Draw all *peer* cursors
    for (const [userId, cursor] of this.peerCursors.entries()) {
      this.drawCursor(this.tempCtx, cursor.x, cursor.y, cursor.color);
    }
    requestAnimationFrame(this.liveRedrawLoop.bind(this));
  }

  drawPath(ctx, path, color, width) {
    if (path.length === 0) return;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(path[0].x, path[0].y);
    for (let i = 1; i < path.length; i++) {
      ctx.lineTo(path[i].x, path[i].y);
    }
    ctx.stroke();
    ctx.restore();
  }

  drawCursor(ctx, x, y, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, 2 * Math.PI);
    ctx.stroke();
    ctx.restore();
  }

  // --- Peer Drawing Handlers (called by websocket.js) ---

  updatePeerCursor(data) {
    this.peerCursors.set(data.userId, data);
  }
  removePeerCursor(data) {
    this.peerCursors.delete(data.userId);
  }

  // --- UPDATE: Now stores the tool ---
  startPeerDraw(data) {
    this.peerDrawings.set(data.userId, {
      path: [{ x: data.x, y: data.y }],
      color: data.color, // will be null for eraser
      width: data.width,
      tool: data.tool,
    });
  }

  updatePeerDraw(data) {
    const drawing = this.peerDrawings.get(data.userId);
    if (drawing) {
      drawing.path.push({ x: data.x, y: data.y });
    }
  }

  endPeerDraw(data) {
    // A peer finished. We remove it from the "live" map.
    // The `server_bake_operation` event will handle drawing it
    // on the main canvas for us.
    this.peerDrawings.delete(data.userId);
  }
}