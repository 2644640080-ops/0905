import { Room, Player, GameState, PlayerColor } from '@/types/game';
import { GomokuGame } from './gomoku';

export class RoomManager {
  private rooms: Map<string, Room> = new Map();

  createRoom(name: string, isPrivate: boolean = false, password?: string): Room {
    const roomId = this.generateRoomId();
    const room: Room = {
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

  joinRoom(roomId: string, player: Player, password?: string): Room {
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

    // 检查玩家是否已在房间中
    if (room.players.find(p => p.id === player.id)) {
      throw new Error('玩家已在房间中');
    }

    // 分配颜色
    if (room.players.length === 0) {
      player.color = 'black';
    } else {
      player.color = 'white';
    }

    room.players.push(player);

    // 如果房间满了，开始游戏
    if (room.players.length === room.maxPlayers) {
      this.startGame(roomId);
    }

    return room;
  }

  leaveRoom(roomId: string, playerId: string): Room | null {
    const room = this.rooms.get(roomId);
    
    if (!room) {
      return null;
    }

    room.players = room.players.filter(p => p.id !== playerId);

    // 如果房间空了，删除房间
    if (room.players.length === 0) {
      this.rooms.delete(roomId);
      return null;
    }

    // 如果游戏正在进行，结束游戏
    if (room.gameState && room.gameState.gameStarted) {
      room.gameState.gameStarted = false;
      room.gameState.winner = room.players[0]?.color || null;
    }

    return room;
  }

  getRoom(roomId: string): Room | undefined {
    return this.rooms.get(roomId);
  }

  getAllRooms(): Room[] {
    return Array.from(this.rooms.values()).filter(room => !room.isPrivate);
  }

  makeMove(roomId: string, playerId: string, position: { row: number; col: number }): GameState {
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

    // 执行移动
    gameState.board = GomokuGame.makeMove(gameState.board, position, player.color);

    // 检查胜利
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

  private startGame(roomId: string): void {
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

  private generateRoomId(): string {
    return Math.random().toString(36).substring(2, 15);
  }

  private generateGameId(): string {
    return Math.random().toString(36).substring(2, 15);
  }
}