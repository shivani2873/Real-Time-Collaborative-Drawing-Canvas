document.addEventListener('DOMContentLoaded', () => {

  // --- Get DOM Elements ---
  const mainCanvasEl = document.getElementById('mainCanvas');
  const tempCanvasEl = document.getElementById('tempCanvas');
  const userListEl = document.getElementById('userList');
  
  const colorPicker = document.getElementById('colorPicker');
  const strokeWidthSlider = document.getElementById('strokeWidth');
  const strokeValue = document.getElementById('strokeValue');
  const brushBtn = document.getElementById('brushBtn');
  const eraserBtn = document.getElementById('eraserBtn');
  const undoBtn = document.getElementById('undoBtn');
  const redoBtn = document.getElementById('redoBtn');
  const themeToggle = document.getElementById('themeToggle'); // New

  // --- Initialization ---
  const canvas = new CanvasManager(mainCanvasEl, tempCanvasEl);
  const comms = new WebsocketClient(canvas);
  
  canvas.setCommunicationModule(comms);
  
  // --- NEW: Theme Setup ---
  // Check for saved theme in localStorage
  const currentTheme = localStorage.getItem('theme');
  if (currentTheme === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark');
    themeToggle.checked = true;
    canvas.updatePaperColor(); // Update eraser color
  }

  // Connect to the server
  comms.connect();

  // --- Toolbar Event Listeners ---
  colorPicker.addEventListener('change', (e) => {
    canvas.setColor(e.target.value);
  });

  strokeWidthSlider.addEventListener('input', (e) => {
    const width = e.target.value;
    canvas.setStrokeWidth(width);
    strokeValue.textContent = width;
  });

  brushBtn.addEventListener('click', () => {
    canvas.setTool('brush');
    brushBtn.classList.add('active');
    eraserBtn.classList.remove('active');
  });

  eraserBtn.addEventListener('click', () => {
    canvas.setTool('eraser');
    eraserBtn.classList.add('active');
    brushBtn.classList.remove('active');
  });

  undoBtn.addEventListener('click', () => {
    comms.emitUndo();
  });

  redoBtn.addEventListener('click', () => {
    comms.emitRedo();
  });

  // --- NEW: Theme Toggle Listener ---
  themeToggle.addEventListener('change', () => {
    if (themeToggle.checked) {
      document.documentElement.setAttribute('data-theme', 'dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
      localStorage.setItem('theme', 'light');
    }
    // IMPORTANT: Update the canvas paper color for the eraser
    // This will also trigger a history replay to fix old eraser marks
    canvas.updatePaperColor();
  });

  // --- Global UI Functions ---
  window.updateUserList = (users, myId) => {
    userListEl.innerHTML = '<h3>Online Users</h3>';
    
    users.forEach(user => {
      const userItem = document.createElement('div');
      userItem.className = 'user-item';
      
      const colorDot = document.createElement('div');
      colorDot.className = 'user-color-dot';
      colorDot.style.backgroundColor = user.color;
      
      const userName = document.createElement('span');
      userName.textContent = user.name;
      
      if (user.id === myId) {
        userName.textContent += ' (You)';
        userName.style.fontWeight = 'bold';
      }
      
      userItem.appendChild(colorDot);
      userItem.appendChild(userName);
      userListEl.appendChild(userItem);
    });
  };

});