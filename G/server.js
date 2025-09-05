const { createServer } = require('http');
const { parse } = require('url');
const next = require('next');
const { Server } = require('socket.io');
const { RoomManager } = require('./src/lib/roomManager.js');

const dev = process.env.NODE_ENV !== 'production';
const hostname = 'localhost';
const port = process.env.PORT || 3000;

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

const roomManager = new RoomManager();

app.prepare().then(() => {
  const server = createServer(async (req, res) => {
    try {
      const parsedUrl = parse(req.url, true);
      await handle(req, res, parsedUrl);
    } catch (err) {
      console.error('Error occurred handling', req.url, err);
      res.statusCode = 500;
      res.end('internal server error');
    }
  });

  const io = new Server(server, {
    cors: {
      origin: dev ? ['http://localhost:3000'] : [process.env.NEXT_PUBLIC_APP_URL || 'https://your-app.zeabur.app'],
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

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

  server.listen(port, (err) => {
    if (err) throw err;
    console.log(`> Ready on http://${hostname}:${port}`);
  });
});