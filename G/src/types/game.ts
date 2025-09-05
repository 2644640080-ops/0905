export type PlayerColor = 'black' | 'white';

export interface Player {
  id: string;
  name: string;
  color: PlayerColor;
  socketId: string;
}

export interface GameState {
  board: (PlayerColor | null)[][];
  currentPlayer: PlayerColor;
  winner: PlayerColor | null;
  players: Player[];
  gameStarted: boolean;
  gameId: string;
}

export interface Position {
  row: number;
  col: number;
}

export interface Room {
  id: string;
  name: string;
  players: Player[];
  maxPlayers: number;
  gameState: GameState | null;
  isPrivate: boolean;
  password?: string;
}

export interface ServerToClientEvents {
  gameUpdate: (gameState: GameState) => void;
  playerJoined: (player: Player) => void;
  playerLeft: (playerId: string) => void;
  roomList: (rooms: Room[]) => void;
  joinedRoom: (room: Room) => void;
  error: (message: string) => void;
  gameWon: (winner: PlayerColor) => void;
  gameDraw: () => void;
}

export interface ClientToServerEvents {
  joinRoom: (roomId: string, password?: string) => void;
  createRoom: (roomName: string, isPrivate: boolean, password?: string) => void;
  leaveRoom: () => void;
  makeMove: (position: Position) => void;
  getRooms: () => void;
  setPlayerName: (name: string) => void;
}