import { NextRequest } from 'next/server';
import { Server as NetServer } from 'http';
import { Server as ServerIO } from 'socket.io';
import { RoomManager } from '@/lib/roomManager';
import { 
  ServerToClientEvents, 
  ClientToServerEvents, 
  Player,
  Position 
} from '@/types/game';

export const config = {
  api: {
    bodyParser: false,
  },
};

interface SocketServer extends NetServer {
  io?: ServerIO<ClientToServerEvents, ServerToClientEvents>;
}

interface SocketWithData extends any {
  data: {
    player?: Player;
    roomId?: string;
  };
}

const roomManager = new RoomManager();

export async function GET(req: NextRequest) {
  // 在生产环境中，这个路由主要是为了初始化 Socket.IO 服务器
  return new Response('Socket.IO server initialized', { status: 200 });
}

// 这个函数会在服务器启动时被调用来设置 Socket.IO
export function initializeSocket(server: SocketServer) {
  if (server.io) {
    return server.io;
  }

  const io = new ServerIO<ClientToServerEvents, ServerToClientEvents>(server, {
    path: '/api/socket',
    addTrailingSlash: false,
    cors: {
      origin: process.env.NODE_ENV === 'production' 
        ? [process.env.NEXT_PUBLIC_APP_URL || 'https://your-app.zeabur.app']
        : ['http://localhost:3000'],
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  server.io = io;

  io.on('connection', (socket: SocketWithData) => {
    console.log('User connected:', socket.id);

    socket.data = {};

    // 设置玩家名称
    socket.on('setPlayerName', (name: string) => {
      if (!socket.data.player) {
        socket.data.player = {
          id: socket.id,
          name: name || `玩家${socket.id.slice(0, 4)}`,
          color: 'black', // 默认值，会在加入房间时重新分配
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
    socket.on('createRoom', (roomName: string, isPrivate: boolean, password?: string) => {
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
        
        // 广播房间列表更新
        io.emit('roomList', roomManager.getAllRooms());
        
        console.log(`Player ${socket.data.player.name} created and joined room ${room.id}`);
      } catch (error) {
        socket.emit('error', error instanceof Error ? error.message : '创建房间失败');
      }
    });

    // 加入房间
    socket.on('joinRoom', (roomId: string, password?: string) => {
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
        
        // 如果游戏开始，发送游戏状态
        if (room.gameState) {
          io.to(roomId).emit('gameUpdate', room.gameState);
        }
        
        // 广播房间列表更新
        io.emit('roomList', roomManager.getAllRooms());
        
        console.log(`Player ${socket.data.player.name} joined room ${roomId}`);
      } catch (error) {
        socket.emit('error', error instanceof Error ? error.message : '加入房间失败');
      }
    });

    // 离开房间
    socket.on('leaveRoom', () => {
      if (socket.data.roomId && socket.data.player) {
        const room = roomManager.leaveRoom(socket.data.roomId, socket.data.player.id);
        
        socket.to(socket.data.roomId).emit('playerLeft', socket.data.player.id);
        socket.leave(socket.data.roomId);
        
        socket.data.roomId = undefined;
        
        // 广播房间列表更新
        io.emit('roomList', roomManager.getAllRooms());
        
        console.log(`Player ${socket.data.player.name} left room`);
      }
    });

    // 下棋
    socket.on('makeMove', (position: Position) => {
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

        // 向房间内所有玩家广播游戏状态更新
        io.to(socket.data.roomId).emit('gameUpdate', gameState);

        // 如果游戏结束，发送胜利消息
        if (gameState.winner) {
          io.to(socket.data.roomId).emit('gameWon', gameState.winner);
        } else if (!gameState.gameStarted && !gameState.winner) {
          // 平局
          io.to(socket.data.roomId).emit('gameDraw');
        }

        console.log(`Player ${socket.data.player.name} made move at (${position.row}, ${position.col})`);
      } catch (error) {
        socket.emit('error', error instanceof Error ? error.message : '下棋失败');
      }
    });

    // 断开连接
    socket.on('disconnect', () => {
      console.log('User disconnected:', socket.id);
      
      if (socket.data.roomId && socket.data.player) {
        const room = roomManager.leaveRoom(socket.data.roomId, socket.data.player.id);
        socket.to(socket.data.roomId).emit('playerLeft', socket.data.player.id);
        
        // 广播房间列表更新
        io.emit('roomList', roomManager.getAllRooms());
      }
    });
  });

  return io;
}