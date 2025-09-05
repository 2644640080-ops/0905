'use client';

import React from 'react';
import { GameState, Position, Player } from '@/types/game';
import { GameBoard } from './GameBoard';

interface GameRoomProps {
  gameState: GameState;
  currentPlayer: Player | null;
  onMove: (position: Position) => void;
  onLeaveRoom: () => void;
}

export const GameRoom: React.FC<GameRoomProps> = ({
  gameState,
  currentPlayer,
  onMove,
  onLeaveRoom,
}) => {
  const isMyTurn = currentPlayer && gameState.currentPlayer === currentPlayer.color;
  const opponent = gameState.players.find(p => p.id !== currentPlayer?.id);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="max-w-6xl mx-auto">
        {/* 头部信息 */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex justify-between items-center">
            <h1 className="text-2xl font-bold text-gray-800">五子棋对战</h1>
            <button
              onClick={onLeaveRoom}
              className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
            >
              退出房间
            </button>
          </div>
        </div>

        <div className="grid lg:grid-cols-4 gap-6">
          {/* 游戏区域 */}
          <div className="lg:col-span-3">
            <div className="bg-white rounded-lg shadow-md p-6">
              {gameState.gameStarted ? (
                <div className="flex flex-col items-center">
                  {gameState.winner ? (
                    <div className="mb-6 text-center">
                      <h2 className="text-3xl font-bold text-green-600 mb-2">
                        游戏结束！
                      </h2>
                      <p className="text-xl">
                        获胜者: 
                        <span className={gameState.winner === 'black' ? 'text-black font-bold' : 'text-gray-600 font-bold'}>
                          {gameState.winner === 'black' ? '黑棋' : '白棋'}
                        </span>
                      </p>
                    </div>
                  ) : (
                    <div className="mb-6 text-center">
                      <p className="text-lg mb-2">
                        {isMyTurn ? '轮到你了！' : '等待对手下棋...'}
                      </p>
                    </div>
                  )}
                  
                  <GameBoard
                    board={gameState.board}
                    onMove={onMove}
                    disabled={!isMyTurn || !!gameState.winner}
                    currentPlayer={gameState.currentPlayer}
                  />
                </div>
              ) : (
                <div className="text-center py-12">
                  <h2 className="text-2xl font-bold text-gray-600 mb-4">
                    等待玩家加入...
                  </h2>
                  <p className="text-gray-500">
                    当前玩家数: {gameState.players.length}/2
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* 侧边栏 */}
          <div className="space-y-6">
            {/* 玩家信息 */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-lg font-bold text-gray-800 mb-4">玩家信息</h3>
              <div className="space-y-4">
                {gameState.players.map((player) => (
                  <div
                    key={player.id}
                    className={`p-3 rounded-lg border-2 ${
                      player.id === currentPlayer?.id
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200'
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      <div
                        className={`w-6 h-6 rounded-full border-2 ${
                          player.color === 'black'
                            ? 'bg-black border-gray-800'
                            : 'bg-white border-gray-300'
                        }`}
                      />
                      <div>
                        <p className="font-medium">
                          {player.name || `玩家${player.id.slice(0, 4)}`}
                        </p>
                        <p className="text-sm text-gray-500">
                          {player.color === 'black' ? '黑棋' : '白棋'}
                        </p>
                      </div>
                      {player.id === currentPlayer?.id && (
                        <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                          你
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 游戏状态 */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-lg font-bold text-gray-800 mb-4">游戏状态</h3>
              <div className="space-y-2 text-sm">
                <p>
                  <span className="text-gray-600">游戏ID:</span>{' '}
                  <span className="font-mono">{gameState.gameId}</span>
                </p>
                <p>
                  <span className="text-gray-600">当前回合:</span>{' '}
                  <span className={gameState.currentPlayer === 'black' ? 'text-black' : 'text-gray-600'}>
                    {gameState.currentPlayer === 'black' ? '黑棋' : '白棋'}
                  </span>
                </p>
                <p>
                  <span className="text-gray-600">游戏状态:</span>{' '}
                  <span className={`${
                    gameState.gameStarted ? 'text-green-600' : 'text-yellow-600'
                  }`}>
                    {gameState.winner ? '已结束' : gameState.gameStarted ? '进行中' : '等待中'}
                  </span>
                </p>
              </div>
            </div>

            {/* 游戏规则 */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-lg font-bold text-gray-800 mb-4">游戏规则</h3>
              <ul className="text-sm text-gray-600 space-y-2">
                <li>• 黑棋先手</li>
                <li>• 在棋盘上连续五子成线获胜</li>
                <li>• 可横向、竖向、斜向连线</li>
                <li>• 玩家轮流下棋</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};