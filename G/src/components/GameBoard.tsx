'use client';

import React from 'react';
import { PlayerColor, Position } from '@/types/game';

interface GameBoardProps {
  board: (PlayerColor | null)[][];
  onMove: (position: Position) => void;
  disabled: boolean;
  currentPlayer: PlayerColor;
}

export const GameBoard: React.FC<GameBoardProps> = ({
  board,
  onMove,
  disabled,
  currentPlayer,
}) => {
  const handleCellClick = (row: number, col: number) => {
    if (disabled || board[row][col] !== null) {
      return;
    }
    onMove({ row, col });
  };

  return (
    <div className="inline-block p-4 bg-amber-100 rounded-lg shadow-lg">
      <div className="grid grid-cols-15 gap-0 bg-amber-900 p-2 rounded">
        {board.map((row, rowIndex) =>
          row.map((cell, colIndex) => (
            <div
              key={`${rowIndex}-${colIndex}`}
              className={`
                w-8 h-8 border border-amber-800 cursor-pointer
                hover:bg-amber-200 transition-colors duration-150
                flex items-center justify-center
                ${disabled ? 'cursor-not-allowed' : ''}
              `}
              onClick={() => handleCellClick(rowIndex, colIndex)}
            >
              {cell && (
                <div
                  className={`
                    w-6 h-6 rounded-full border-2
                    ${
                      cell === 'black'
                        ? 'bg-black border-gray-800'
                        : 'bg-white border-gray-300'
                    }
                    shadow-md
                  `}
                />
              )}
            </div>
          ))
        )}
      </div>
      <div className="mt-4 text-center">
        <span className="text-lg font-semibold">
          当前玩家: 
          <span className={currentPlayer === 'black' ? 'text-black' : 'text-gray-600'}>
            {currentPlayer === 'black' ? '黑棋' : '白棋'}
          </span>
        </span>
      </div>
    </div>
  );
};