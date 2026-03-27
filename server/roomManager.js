class RoomManager {
  constructor() {
    this.rooms = new Map();
    this.playerRooms = new Map();
  }

  generateRoomId() {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    let id;
    do {
      id = "";
      for (let i = 0; i < 4; i++) {
        id += chars.charAt(Math.floor(Math.random() * chars.length));
      }
    } while (this.rooms.has(id));
    return id;
  }

  createRoom(playerId) {
    const roomId = this.generateRoomId();
    this.rooms.set(roomId, {
      players: [playerId],
      gameState: null,
    });
    this.playerRooms.set(playerId, roomId);
    return roomId;
  }

  addPlayer(roomId, playerId) {
    const room = this.rooms.get(roomId);
    if (room) {
      room.players.push(playerId);
      this.playerRooms.set(playerId, roomId);
    }
  }

  getRoom(roomId) {
    return this.rooms.get(roomId);
  }

  getPlayerRoom(playerId) {
    return this.playerRooms.get(playerId);
  }

  removeRoom(roomId) {
    const room = this.rooms.get(roomId);
    if (room) {
      room.players.forEach((p) => this.playerRooms.delete(p));
      this.rooms.delete(roomId);
    }
  }
}

module.exports = { RoomManager };
