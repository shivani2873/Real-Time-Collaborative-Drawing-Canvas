class RoomManager {
  constructor() {
    this.users = new Map(); // Stores user data by socket.id
    // A pool of distinct colors for users
    this.userColors = [
      '#FF6B6B', '#4ECDC4', '#45B7D1', '#FED766', '#F49F0A',
      '#00A8E8', '#007EA7', '#9B5DE5', '#F15BB5', '#FFC300'
    ];
    this.colorIndex = 0;
  }

  /**
   * Adds a new user and assigns them a color.
   * @param {string} socketId - The user's socket ID.
   * @returns {object} The new user object.
   */
  addUser(socketId) {
    const color = this.userColors[this.colorIndex % this.userColors.length];
    this.colorIndex++;
    
    const user = {
      id: socketId,
      name: `User ${Math.floor(Math.random() * 1000)}`,
      color: color,
    };
    
    this.users.set(socketId, user);
    return user;
  }

  /**
   * Removes a user by their socket ID.
   * @param {string} socketId 
   */
  removeUser(socketId) {
    this.users.delete(socketId);
  }

  /**
   * Gets a user's data by their socket ID.
   * @param {string} socketId 
   * @returns {object} The user object.
   */
  getUser(socketId) {
    return this.users.get(socketId);
  }

  /**
   * Gets a list of all users in a "room".
   * (Simplified to just return all users for this project).
   * @param {string} roomId - The ID of the room (unused for now).
   * @returns {Array} A list of all user objects.
   */
  getUsers(roomId) {
    return Array.from(this.users.values());
  }
}

module.exports = RoomManager;
