import { PlayerColor, Position, GameState } from '@/types/game';

export class GomokuGame {
  private static readonly BOARD_SIZE = 15;
  private static readonly WIN_COUNT = 5;

  static createEmptyBoard(): (PlayerColor | null)[][] {
    return Array(this.BOARD_SIZE).fill(null).map(() => Array(this.BOARD_SIZE).fill(null));
  }

  static isValidMove(board: (PlayerColor | null)[][], position: Position): boolean {
    const { row, col } = position;
    return (
      row >= 0 &&
      row < this.BOARD_SIZE &&
      col >= 0 &&
      col < this.BOARD_SIZE &&
      board[row][col] === null
    );
  }

  static makeMove(
    board: (PlayerColor | null)[][],
    position: Position,
    player: PlayerColor
  ): (PlayerColor | null)[][] {
    if (!this.isValidMove(board, position)) {
      throw new Error('Invalid move');
    }

    const newBoard = board.map(row => [...row]);
    newBoard[position.row][position.col] = player;
    return newBoard;
  }

  static checkWin(board: (PlayerColor | null)[][], lastMove: Position): PlayerColor | null {
    const { row, col } = lastMove;
    const player = board[row][col];
    
    if (!player) return null;

    // 检查四个方向：水平、垂直、对角线1、对角线2
    const directions = [
      [0, 1],   // 水平
      [1, 0],   // 垂直
      [1, 1],   // 对角线1
      [1, -1],  // 对角线2
    ];

    for (const [dr, dc] of directions) {
      let count = 1; // 包含当前棋子

      // 检查正方向
      for (let i = 1; i < this.WIN_COUNT; i++) {
        const newRow = row + dr * i;
        const newCol = col + dc * i;
        
        if (
          newRow < 0 ||
          newRow >= this.BOARD_SIZE ||
          newCol < 0 ||
          newCol >= this.BOARD_SIZE ||
          board[newRow][newCol] !== player
        ) {
          break;
        }
        count++;
      }

      // 检查反方向
      for (let i = 1; i < this.WIN_COUNT; i++) {
        const newRow = row - dr * i;
        const newCol = col - dc * i;
        
        if (
          newRow < 0 ||
          newRow >= this.BOARD_SIZE ||
          newCol < 0 ||
          newCol >= this.BOARD_SIZE ||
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

  static isBoardFull(board: (PlayerColor | null)[][]): boolean {
    return board.every(row => row.every(cell => cell !== null));
  }

  static getNextPlayer(currentPlayer: PlayerColor): PlayerColor {
    return currentPlayer === 'black' ? 'white' : 'black';
  }
}