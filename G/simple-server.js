const express = require('express');
const { createServer } = require('http');
const { Server } = require('socket.io');
const path = require('path');

// 游戏逻辑类
class GomokuGame {
  static BOARD_SIZE = 15;
  static WIN_COUNT = 5;

  static createEmptyBoard() {
    return Array(this.BOARD_SIZE).fill(null).map(() => Array(this.BOARD_SIZE).fill(null));
  }

  static isValidMove(board, position) {
    const { row, col } = position;
    return (
      row >= 0 &&
      row < this.BOARD_SIZE &&
      col >= 0 &&
      col < this.BOARD_SIZE &&
      board[row][col] === null
    );
  }

  static makeMove(board, position, player) {
    if (!this.isValidMove(board, position)) {
      throw new Error('Invalid move');
    }

    const newBoard = board.map(row => [...row]);
    newBoard[position.row][position.col] = player;
    return newBoard;
  }

  static checkWin(board, lastMove) {
    const { row, col } = lastMove;
    const player = board[row][col];
    
    if (!player) return null;

    const directions = [
      [0, 1], [1, 0], [1, 1], [1, -1],
    ];

    for (const [dr, dc] of directions) {
      let count = 1;

      for (let i = 1; i < this.WIN_COUNT; i++) {
        const newRow = row + dr * i;
        const newCol = col + dc * i;
        
        if (
          newRow < 0 || newRow >= this.BOARD_SIZE ||
          newCol < 0 || newCol >= this.BOARD_SIZE ||
          board[newRow][newCol] !== player
        ) {
          break;
        }
        count++;
      }

      for (let i = 1; i < this.WIN_COUNT; i++) {
        const newRow = row - dr * i;
        const newCol = col - dc * i;
        
        if (
          newRow < 0 || newRow >= this.BOARD_SIZE ||
          newCol < 0 || newCol >= this.BOARD_SIZE ||
          board[newRow][newCol] !== player
        ) {
          break;
        }
        count++;
      }

      if (count >= this.WIN_COUNT) {
        return player;
      }
    }

    return null;
  }

  static isBoardFull(board) {
    return board.every(row => row.every(cell => cell !== null));
  }

  static getNextPlayer(currentPlayer) {
    return currentPlayer === 'black' ? 'white' : 'black';
  }
}

// 房间管理类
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

// 创建应用
const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

const roomManager = new RoomManager();

// 静态文件服务
app.use(express.static(path.join(__dirname, 'public')));

// Socket.IO 连接处理
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.data = {};

  // 设置玩家名称
  socket.on('setPlayerName', (name) => {
    if (!socket.data.player) {
      socket.data.player = {
        id: socket.id,
        name: name || `玩家${socket.id.slice(0, 4)}`,
        color: 'black',
        socketId: socket.id,
      };
    } else {
      socket.data.player.name = name;
    }
  });

  // 获取房间列表
  socket.on('getRooms', () => {
    const rooms = roomManager.getAllRooms();
    socket.emit('roomList', rooms);
  });

  // 创建房间
  socket.on('createRoom', (roomName, isPrivate, password) => {
    try {
      if (!socket.data.player) {
        socket.data.player = {
          id: socket.id,
          name: `玩家${socket.id.slice(0, 4)}`,
          color: 'black',
          socketId: socket.id,
        };
      }

      const room = roomManager.createRoom(roomName, isPrivate, password);
      const updatedRoom = roomManager.joinRoom(room.id, socket.data.player, password);
      
      socket.data.roomId = room.id;
      socket.join(room.id);
      
      socket.emit('joinedRoom', updatedRoom);
      io.emit('roomList', roomManager.getAllRooms());
      
      console.log(`Player ${socket.data.player.name} created and joined room ${room.id}`);
    } catch (error) {
      socket.emit('error', error.message || '创建房间失败');
    }
  });

  // 加入房间
  socket.on('joinRoom', (roomId, password) => {
    try {
      if (!socket.data.player) {
        socket.data.player = {
          id: socket.id,
          name: `玩家${socket.id.slice(0, 4)}`,
          color: 'black',
          socketId: socket.id,
        };
      }

      const room = roomManager.joinRoom(roomId, socket.data.player, password);
      
      socket.data.roomId = roomId;
      socket.join(roomId);
      
      socket.emit('joinedRoom', room);
      socket.to(roomId).emit('playerJoined', socket.data.player);
      
      if (room.gameState) {
        io.to(roomId).emit('gameUpdate', room.gameState);
      }
      
      io.emit('roomList', roomManager.getAllRooms());
      
      console.log(`Player ${socket.data.player.name} joined room ${roomId}`);
    } catch (error) {
      socket.emit('error', error.message || '加入房间失败');
    }
  });

  // 离开房间
  socket.on('leaveRoom', () => {
    if (socket.data.roomId && socket.data.player) {
      roomManager.leaveRoom(socket.data.roomId, socket.data.player.id);
      
      socket.to(socket.data.roomId).emit('playerLeft', socket.data.player.id);
      socket.leave(socket.data.roomId);
      
      socket.data.roomId = undefined;
      io.emit('roomList', roomManager.getAllRooms());
      
      console.log(`Player ${socket.data.player.name} left room`);
    }
  });

  // 下棋
  socket.on('makeMove', (position) => {
    try {
      if (!socket.data.roomId || !socket.data.player) {
        socket.emit('error', '请先加入房间');
        return;
      }

      const gameState = roomManager.makeMove(
        socket.data.roomId,
        socket.data.player.id,
        position
      );

      io.to(socket.data.roomId).emit('gameUpdate', gameState);

      if (gameState.winner) {
        io.to(socket.data.roomId).emit('gameWon', gameState.winner);
      } else if (!gameState.gameStarted && !gameState.winner) {
        io.to(socket.data.roomId).emit('gameDraw');
      }

      console.log(`Player ${socket.data.player.name} made move at (${position.row}, ${position.col})`);
    } catch (error) {
      socket.emit('error', error.message || '下棋失败');
    }
  });

  // 断开连接
  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
    
    if (socket.data.roomId && socket.data.player) {
      roomManager.leaveRoom(socket.data.roomId, socket.data.player.id);
      socket.to(socket.data.roomId).emit('playerLeft', socket.data.player.id);
      io.emit('roomList', roomManager.getAllRooms());
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Open http://localhost:${PORT} to play the game`);
});