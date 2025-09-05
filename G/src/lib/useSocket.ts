'use client';

import { useEffect, useState, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import { 
  ServerToClientEvents, 
  ClientToServerEvents, 
  Room, 
  GameState, 
  Player, 
  Position,
  PlayerColor 
} from '@/types/game';

type ClientSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

export const useSocket = () => {
  const [socket, setSocket] = useState<ClientSocket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [currentRoom, setCurrentRoom] = useState<Room | null>(null);
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [currentPlayer, setCurrentPlayer] = useState<Player | null>(null);
  const [error, setError] = useState<string | null>(null);

  // 初始化Socket连接
  useEffect(() => {
    const socketIo = io(process.env.NODE_ENV === 'production' 
      ? process.env.NEXT_PUBLIC_APP_URL || window.location.origin
      : 'http://localhost:3000', {
      path: '/api/socket',
      addTrailingSlash: false,
    });

    socketIo.on('connect', () => {
      console.log('Connected to socket server');
      setIsConnected(true);
      setSocket(socketIo);
    });

    socketIo.on('disconnect', () => {
      console.log('Disconnected from socket server');
      setIsConnected(false);
    });

    socketIo.on('roomList', (roomList: Room[]) => {
      setRooms(roomList);
    });

    socketIo.on('joinedRoom', (room: Room) => {
      setCurrentRoom(room);
      setGameState(room.gameState);
      
      // 设置当前玩家
      const player = room.players.find(p => p.socketId === socketIo.id);
      setCurrentPlayer(player || null);
    });

    socketIo.on('gameUpdate', (newGameState: GameState) => {
      setGameState(newGameState);
    });

    socketIo.on('playerJoined', (player: Player) => {
      setCurrentRoom(prev => {
        if (!prev) return null;
        return {
          ...prev,
          players: [...prev.players, player]
        };
      });
    });

    socketIo.on('playerLeft', (playerId: string) => {
      setCurrentRoom(prev => {
        if (!prev) return null;
        return {
          ...prev,
          players: prev.players.filter(p => p.id !== playerId)
        };
      });
    });

    socketIo.on('error', (errorMessage: string) => {
      setError(errorMessage);
      setTimeout(() => setError(null), 5000); // 5秒后清除错误
    });

    socketIo.on('gameWon', (winner: PlayerColor) => {
      console.log(`Game won by ${winner}`);
    });

    socketIo.on('gameDraw', () => {
      console.log('Game ended in a draw');
    });

    return () => {
      socketIo.disconnect();
    };
  }, []);

  // Socket方法
  const setPlayerName = useCallback((name: string) => {
    if (socket) {
      socket.emit('setPlayerName', name);
    }
  }, [socket]);

  const getRooms = useCallback(() => {
    if (socket) {
      socket.emit('getRooms');
    }
  }, [socket]);

  const createRoom = useCallback((name: string, isPrivate: boolean, password?: string) => {
    if (socket) {
      socket.emit('createRoom', name, isPrivate, password);
    }
  }, [socket]);

  const joinRoom = useCallback((roomId: string, password?: string) => {
    if (socket) {
      socket.emit('joinRoom', roomId, password);
    }
  }, [socket]);

  const leaveRoom = useCallback(() => {
    if (socket) {
      socket.emit('leaveRoom');
      setCurrentRoom(null);
      setGameState(null);
      setCurrentPlayer(null);
    }
  }, [socket]);

  const makeMove = useCallback((position: Position) => {
    if (socket) {
      socket.emit('makeMove', position);
    }
  }, [socket]);

  return {
    socket,
    isConnected,
    rooms,
    currentRoom,
    gameState,
    currentPlayer,
    error,
    setPlayerName,
    getRooms,
    createRoom,
    joinRoom,
    leaveRoom,
    makeMove,
  };
};