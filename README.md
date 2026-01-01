# Collaborative Canvas Project

This is a multi-user, real-time drawing application built with Node.js, Express, Socket.io, and pure Vanilla JavaScript with HTML5 Canvas.

## Features

* **Real-time Drawing:** See other users draw in real-time.
* **Multi-user Support:** Multiple users can draw on the same canvas.
* **Drawing Tools:** Brush, Eraser, Color Picker, and Stroke Width adjuster.
* **Live Cursors:** See where other users' cursors are on the canvas.
* **Global Undo/Redo:** Any user can undo or redo the *globally* last drawing operation.
* **User List:** See a list of all currently connected users and their assigned colors.

## Setup & Running

1.  **Clone the repository:**
    ```bash
    git clone <your-repo-url>
    cd collaborative-canvas
    ```

2.  **Install dependencies:**
    ```bash
    npm install
    ```

3.  **Start the server:**
    ```bash
    npm start
    ```

4.  **Open the application:**
    Open `http://localhost:3000` in your browser.

## How to Test

To test the multi-user functionality, open `http://localhost:3000` in two or more separate browser windows (or tabs). Draw in one window and observe the changes instantly appear in the others.

Test the global undo/redo by having User A draw, then User B draw. If User A clicks "Undo," it will undo User B's drawing (the last global operation).

## Known Limitations

* **No Persistence:** The drawing history is stored in server memory. If the server restarts, all drawings are lost.
* **Basic Eraser:** The "eraser" is simply a white-colored brush. It does not "erase" in the traditional sense but rather paints over existing lines.
* **Resize Handling:** On window resize, the canvas clears and must be repopulated by the server. This implementation is basic and relies on the server sending the full history again (which we simulate by re-connecting, but a dedicated `request_history` event would be more robust).
* **No Rooms:** All users connect to a single, global canvas.

## Time Spent

*(This is a placeholder. You should fill in the actual time you spent.)*

**Estimated Time:** Approximately 6-8 hours.
* **Server Setup (Node, Socket.io, State):** 2 hours
* **Client Canvas Logic (Dual Canvas, Drawing):** 3 hours
* **Client WebSocket Logic (Events, Throttling):** 1.5 hours
* **UI/Styling & Documentation:** 1.5 hours
