const { GomokuGame } = require('./gomoku.js');

class RoomManager {
  constructor() {
    this.rooms = new Map();
  }

  createRoom(name, isPrivate = false, password) {
    const roomId = this.generateRoomId();
    const room = {
      id: roomId,
      name,
      players: [],
      maxPlayers: 2,
      gameState: null,
      isPrivate,
      password,
    };

    this.rooms.set(roomId, room);
    return room;
  }

  joinRoom(roomId, player, password) {
    const room = this.rooms.get(roomId);
    
    if (!room) {
      throw new Error('房间不存在');
    }

    if (room.isPrivate && room.password !== password) {
      throw new Error('房间密码错误');
    }

    if (room.players.length >= room.maxPlayers) {
      throw new Error('房间已满');
    }

    if (room.players.find(p => p.id === player.id)) {
      throw new Error('玩家已在房间中');
    }

    if (room.players.length === 0) {
      player.color = 'black';
    } else {
      player.color = 'white';
    }

    room.players.push(player);

    if (room.players.length === room.maxPlayers) {
      this.startGame(roomId);
    }

    return room;
  }

  leaveRoom(roomId, playerId) {
    const room = this.rooms.get(roomId);
    
    if (!room) {
      return null;
    }

    room.players = room.players.filter(p => p.id !== playerId);

    if (room.players.length === 0) {
      this.rooms.delete(roomId);
      return null;
    }

    if (room.gameState && room.gameState.gameStarted) {
      room.gameState.gameStarted = false;
      room.gameState.winner = room.players[0]?.color || null;
    }

    return room;
  }

  getRoom(roomId) {
    return this.rooms.get(roomId);
  }

  getAllRooms() {
    return Array.from(this.rooms.values()).filter(room => !room.isPrivate);
  }

  makeMove(roomId, playerId, position) {
    const room = this.rooms.get(roomId);
    
    if (!room || !room.gameState) {
      throw new Error('游戏不存在');
    }

    const gameState = room.gameState;
    const player = room.players.find(p => p.id === playerId);
    
    if (!player) {
      throw new Error('玩家不在房间中');
    }

    if (!gameState.gameStarted) {
      throw new Error('游戏未开始');
    }

    if (gameState.winner) {
      throw new Error('游戏已结束');
    }

    if (player.color !== gameState.currentPlayer) {
      throw new Error('不是你的回合');
    }

    gameState.board = GomokuGame.makeMove(gameState.board, position, player.color);

    const winner = GomokuGame.checkWin(gameState.board, position);
    if (winner) {
      gameState.winner = winner;
      gameState.gameStarted = false;
    } else if (GomokuGame.isBoardFull(gameState.board)) {
      gameState.gameStarted = false;
    } else {
      gameState.currentPlayer = GomokuGame.getNextPlayer(gameState.currentPlayer);
    }

    return gameState;
  }

  startGame(roomId) {
    const room = this.rooms.get(roomId);
    
    if (!room || room.players.length !== 2) {
      return;
    }

    room.gameState = {
      board: GomokuGame.createEmptyBoard(),
      currentPlayer: 'black',
      winner: null,
      players: [...room.players],
      gameStarted: true,
      gameId: this.generateGameId(),
    };
  }

  generateRoomId() {
    return Math.random().toString(36).substring(2, 15);
  }

  generateGameId() {
    return Math.random().toString(36).substring(2, 15);
  }
}

module.exports = { RoomManager };