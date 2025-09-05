'use client';

import React, { useState, useEffect } from 'react';
import { useSocket } from '@/lib/useSocket';
import { RoomList } from '@/components/RoomList';
import { GameRoom } from '@/components/GameRoom';

export default function Home() {
  const {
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
  } = useSocket();

  const [playerName, setPlayerNameInput] = useState('');
  const [hasSetName, setHasSetName] = useState(false);

  useEffect(() => {
    if (isConnected) {
      getRooms();
    }
  }, [isConnected, getRooms]);

  const handleSetPlayerName = (e: React.FormEvent) => {
    e.preventDefault();
    if (playerName.trim()) {
      setPlayerName(playerName.trim());
      setHasSetName(true);
    }
  };

  if (!isConnected) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="bg-white p-8 rounded-lg shadow-lg">
          <div className="flex items-center space-x-3">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <span className="text-lg font-medium text-gray-700">连接服务器中...</span>
          </div>
        </div>
      </div>
    );
  }

  if (!hasSetName) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="bg-white p-8 rounded-lg shadow-lg w-96">
          <h1 className="text-2xl font-bold text-center text-gray-800 mb-6">
            五子棋在线对战
          </h1>
          <form onSubmit={handleSetPlayerName}>
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                请输入您的昵称
              </label>
              <input
                type="text"
                value={playerName}
                onChange={(e) => setPlayerNameInput(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="输入昵称"
                required
                maxLength={20}
              />
            </div>
            <button
              type="submit"
              className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors font-medium"
            >
              开始游戏
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* 错误提示 */}
      {error && (
        <div className="fixed top-4 right-4 bg-red-500 text-white px-6 py-3 rounded-lg shadow-lg z-50">
          {error}
        </div>
      )}

      {/* 成功连接指示器 */}
      <div className="fixed top-4 left-4 bg-green-500 text-white px-3 py-1 rounded-full text-sm z-50">
        <div className="flex items-center space-x-2">
          <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
          <span>已连接</span>
        </div>
      </div>

      {currentRoom && gameState ? (
        <GameRoom
          gameState={gameState}
          currentPlayer={currentPlayer}
          onMove={makeMove}
          onLeaveRoom={leaveRoom}
        />
      ) : (
        <div className="container mx-auto py-8">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-gray-800 mb-4">
              五子棋在线对战
            </h1>
            <p className="text-lg text-gray-600">
              欢迎, {currentPlayer?.name || playerName}！选择一个房间开始游戏
            </p>
          </div>
          
          <RoomList
            rooms={rooms}
            onJoinRoom={joinRoom}
            onCreateRoom={createRoom}
          />
        </div>
      )}
    </div>
  );
}