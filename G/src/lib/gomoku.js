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
      [0, 1],
      [1, 0],
      [1, 1],
      [1, -1],
    ];

    for (const [dr, dc] of directions) {
      let count = 1;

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

  static isBoardFull(board) {
    return board.every(row => row.every(cell => cell !== null));
  }

  static getNextPlayer(currentPlayer) {
    return currentPlayer === 'black' ? 'white' : 'black';
  }
}

module.exports = { GomokuGame };