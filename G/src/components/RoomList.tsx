'use client';

import React, { useState } from 'react';
import { Room } from '@/types/game';

interface RoomListProps {
  rooms: Room[];
  onJoinRoom: (roomId: string, password?: string) => void;
  onCreateRoom: (name: string, isPrivate: boolean, password?: string) => void;
}

export const RoomList: React.FC<RoomListProps> = ({
  rooms,
  onJoinRoom,
  onCreateRoom,
}) => {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [roomName, setRoomName] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [password, setPassword] = useState('');
  const [joinPassword, setJoinPassword] = useState('');
  const [selectedRoom, setSelectedRoom] = useState<string | null>(null);

  const handleCreateRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (roomName.trim()) {
      onCreateRoom(roomName, isPrivate, isPrivate ? password : undefined);
      setRoomName('');
      setPassword('');
      setIsPrivate(false);
      setShowCreateForm(false);
    }
  };

  const handleJoinRoom = (roomId: string) => {
    const room = rooms.find(r => r.id === roomId);
    if (room?.isPrivate) {
      setSelectedRoom(roomId);
    } else {
      onJoinRoom(roomId);
    }
  };

  const handleJoinPrivateRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedRoom) {
      onJoinRoom(selectedRoom, joinPassword);
      setSelectedRoom(null);
      setJoinPassword('');
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-3xl font-bold text-gray-800">游戏房间</h2>
        <button
          onClick={() => setShowCreateForm(true)}
          className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 
                     transition-colors duration-200 font-medium"
        >
          创建房间
        </button>
      </div>

      {/* 创建房间表单 */}
      {showCreateForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg shadow-xl w-96">
            <h3 className="text-xl font-bold mb-4">创建新房间</h3>
            <form onSubmit={handleCreateRoom}>
              <div className="mb-4">
                <label className="block text-sm font-medium mb-2">房间名称</label>
                <input
                  type="text"
                  value={roomName}
                  onChange={(e) => setRoomName(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="输入房间名称"
                  required
                />
              </div>
              <div className="mb-4">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={isPrivate}
                    onChange={(e) => setIsPrivate(e.target.checked)}
                    className="mr-2"
                  />
                  私人房间
                </label>
              </div>
              {isPrivate && (
                <div className="mb-4">
                  <label className="block text-sm font-medium mb-2">房间密码</label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="输入房间密码"
                  />
                </div>
              )}
              <div className="flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setShowCreateForm(false)}
                  className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  创建
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 加入私人房间密码输入 */}
      {selectedRoom && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg shadow-xl w-96">
            <h3 className="text-xl font-bold mb-4">输入房间密码</h3>
            <form onSubmit={handleJoinPrivateRoom}>
              <div className="mb-4">
                <input
                  type="password"
                  value={joinPassword}
                  onChange={(e) => setJoinPassword(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="输入房间密码"
                  required
                />
              </div>
              <div className="flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setSelectedRoom(null)}
                  className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  加入
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 房间列表 */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {rooms.map((room) => (
          <div
            key={room.id}
            className="bg-white rounded-lg shadow-md p-6 border border-gray-200 hover:shadow-lg transition-shadow duration-200"
          >
            <div className="flex justify-between items-start mb-3">
              <h3 className="text-lg font-semibold text-gray-800 truncate">
                {room.name}
              </h3>
              {room.isPrivate && (
                <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded">
                  私人
                </span>
              )}
            </div>
            <div className="text-sm text-gray-600 mb-4">
              玩家: {room.players.length}/{room.maxPlayers}
            </div>
            <div className="flex justify-between items-center">
              <div className="text-xs text-gray-500">
                {room.gameState?.gameStarted ? '游戏中' : '等待中'}
              </div>
              <button
                onClick={() => handleJoinRoom(room.id)}
                disabled={room.players.length >= room.maxPlayers}
                className={`px-4 py-2 rounded-lg font-medium transition-colors duration-200 ${
                  room.players.length >= room.maxPlayers
                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    : 'bg-green-600 text-white hover:bg-green-700'
                }`}
              >
                {room.players.length >= room.maxPlayers ? '房间已满' : '加入'}
              </button>
            </div>
          </div>
        ))}
      </div>

      {rooms.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-500 text-lg">暂无房间，创建一个新房间开始游戏吧！</p>
        </div>
      )}
    </div>
  );
};