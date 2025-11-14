class DrawingState {
  constructor() {
    this.historyStack = [];
    this.redoStack = [];
  }

  /**
   * Adds a new drawing operation (e.g., a complete path) to the history.
   * This clears the redo stack.
   * @param {object} operation - The drawing operation to add.
   */
  addOperation(operation) {
    this.historyStack.push(operation);
    this.redoStack = []; // Any new action clears the redo stack
    console.log(`Added operation. History size: ${this.historyStack.length}`);
  }

  /**
   * @returns {Array} The complete drawing history.
   */
  getHistory() {
    return this.historyStack;
  }

  /**
   * Performs a global undo.
   * Moves the last operation from the history stack to the redo stack.
   * @returns {boolean} - True if an undo was possible, false otherwise.
   */
  undo() {
    if (this.historyStack.length === 0) {
      return false;
    }
    const lastOperation = this.historyStack.pop();
    this.redoStack.push(lastOperation);
    console.log(`Undo. History size: ${this.historyStack.length}`);
    return true;
  }

  /**
   * Performs a global redo.
   * Moves the last operation from the redo stack back to the history stack.
   * @returns {boolean} - True if a redo was possible, false otherwise.
   */
  redo() {
    if (this.redoStack.length === 0) {
      return false;
    }
    const nextOperation = this.redoStack.pop();
    this.historyStack.push(nextOperation);
    console.log(`Redo. History size: ${this.historyStack.length}`);
    return true;
  }
}

module.exports = DrawingState;
