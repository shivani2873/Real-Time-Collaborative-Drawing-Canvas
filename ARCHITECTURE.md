# Architecture Documentation

This document outlines the technical architecture of the Collaborative Canvas application, focusing on data flow, WebSocket protocols, and key design decisions.

## 1. Data Flow Diagram (Event-Based)

The system is server-authoritative. The server maintains the "single source of truth" for the canvas state.

**Client A (Draws)**
1.  `mousedown` -> `Client A` starts a local `currentPath`.
2.  `Client A` emits `start_draw` to Server.
3.  `Server` broadcasts `peer_start_draw` to `Client B`.
4.  `Client B` creates a "live" drawing path for `Client A`.

**Client A (Drags Mouse)**
1.  `mousemove` -> `Client A` adds point to `currentPath` and draws it on its local "temp" canvas.
2.  `Client A` (throttled) emits `drawing` to `Server`.
3.  `Server` broadcasts `peer_drawing` to `Client B`.
4.  `Client B` adds point to `Client A`'s "live" path and draws it on its "temp" canvas.

**Client A (Releases Mouse)**
1.  `mouseup` -> `Client A` stops drawing.
2.  `Client A` emits `end_draw` (with the *full path*) to `Server`.
3.  `Server` adds the full path operation to its global `historyStack`.
4.  `Server` broadcasts `peer_end_draw` to `Client B`.
5.  `Client B` deletes its "live" drawing for `Client A`.
6.  *(At this point, Client B's canvas is slightly out of sync. It won't see Client A's final line until the next global redraw. A more advanced implementation would have the server broadcast the full path from `end_draw` for peers to "bake" in immediately, but the global undo/redo makes this complex. The "full replay" model is simpler and more robust.)*

**Client B (Clicks Undo)**
1.  `click` -> `Client B` emits `request_undo` to `Server`.
2.  `Server` calls `state.undo()`, popping the last operation (e.g., Client A's path) from `historyStack` to `redoStack`.
3.  `Server` broadcasts `redraw_canvas` (with the *new, smaller* `historyStack`) to **ALL CLIENTS** (A and B).
4.  `Client A` and `Client B` *both* receive the event.
5.  `Client A` and `Client B` *both* clear their "main" canvas and replay the new history from scratch, resulting in a perfectly synchronized state.

## 2. WebSocket Protocol

### Client-to-Server
* `start_draw`: `{ x, y, color, width, tool }` - User pressed mouse down.
* `drawing`: `{ x, y }` - User is dragging mouse (throttled).
* `end_draw`: `{ path: [...], color, width, tool }` - User released mouse; sends the complete path.
* `move_cursor`: `{ x, y }` - User is moving cursor without drawing (throttled).
* `request_undo`: `{}` - User clicked the undo button.
* `request_redo`: `{}` - User clicked the redo button.

### Server-to-Client
* `user_info`: `{ id, name, color }` - Sent to a new client on connection.
* `update_users`: `[...users]` - Broadcast to all when user list changes.
* `drawing_history`: `[...history]` - Sent to a new client on connection to draw the current canvas.
* `redraw_canvas`: `[...history]` - Broadcast to all clients when an undo/redo occurs, forcing a full, synchronized redraw.
* `peer_start_draw`: `{ ...data, userId }` - Broadcast to others when a user starts drawing.
* `peer_drawing`: `{ ...data, userId }` - Broadcast to others when a user is drawing.
* `peer_end_draw`: `{ userId }` - Broadcast to others when a user finishes a path.
* `peer_move_cursor`: `{ ...data, userId, color }` - Broadcast to others to show a cursor.
* `peer_remove_cursor`: `{ userId }` - Broadcast to others when a user disconnects.

## 3. Undo/Redo Strategy

This is the most critical part of the architecture.
* **Global, Server-Side Stacks:** The server maintains a single `historyStack` (for undo) and `redoStack`. These stacks store *entire drawing operations* (a full path array + color/width).
* **Authoritative Replay:** When a user sends `request_undo`, the server pops the *globally last* operation from `historyStack` to `redoStack`, regardless of who drew it.
* **Forced Synchronization:** After an undo/redo, the server **does not** send a message like "undo this one path." Instead, it broadcasts a `redraw_canvas` event to **all** clients, containing the **entire new history stack**.
* **Client Action:** All clients, upon receiving `redraw_canvas`, **clear their main canvas entirely** and **replay the new history stack from scratch**.
* **Benefit:** This strategy is computationally heavier but guarantees that all clients are in a 100% consistent state, solving complex synchronization issues.

## 4. Performance Decisions
* **Dual-Canvas System (Client-Side):** This is our primary performance optimization.
    * `mainCanvas` (z-index: 1): Holds the "official" history. It is *only* redrawn when the server sends a new `drawing_history` or `redraw_canvas` event. This is an expensive operation but happens infrequently (only on join or undo/redo).
    * `tempCanvas` (z-index: 2, transparent): This is the "live" canvas. A `requestAnimationFrame` loop clears and redraws *only this canvas* every frame. It is responsible for rendering:
        1.  The user's *own* in-progress drawing (Client-Side Prediction).
        2.  All *peer* in-progress drawings.
        3.  All *peer* live cursors.
    * **Result:** This gives a perfectly smooth, lag-free drawing experience for the local user, while efficiently rendering live peer activity, all without touching the heavy "history" canvas.

* **Event Throttling:** `drawing` and `move_cursor` events are throttled on the client (using a simple `setTimeout` throttle) to prevent flooding the server and other clients with thousands of events per second.

## 5. Conflict Resolution
* **Drawing:** **Last Write Wins (Server-Time).** The system is server-authoritative. Drawing operations are processed in the order they are received by the server. If two users draw in the same spot, the operation that the server's event loop processes last will appear on top.
* **Undo/Redo:** **Global Stack.** There is no per-user undo. The system "last action in, first action out." If User A draws, then User B draws, a `request_undo` (from *any* user) will *always* undo User B's drawing first. This is a core requirement of the "global undo/redo" feature.