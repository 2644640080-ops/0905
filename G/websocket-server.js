const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// 简单的WebSocket实现
function generateAcceptKey(key) {
  return crypto
    .createHash('sha1')
    .update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11')
    .digest('base64');
}

function parseWebSocketFrame(buffer) {
  if (buffer.length < 2) return null;
  
  const firstByte = buffer[0];
  const secondByte = buffer[1];
  
  const fin = !!(firstByte & 0x80);
  const opcode = firstByte & 0x0f;
  const masked = !!(secondByte & 0x80);
  let payloadLength = secondByte & 0x7f;
  
  let offset = 2;
  
  if (payloadLength === 126) {
    payloadLength = buffer.readUInt16BE(offset);
    offset += 2;
  } else if (payloadLength === 127) {
    payloadLength = buffer.readBigUInt64BE(offset);
    offset += 8;
  }
  
  let maskKey = null;
  if (masked) {
    maskKey = buffer.slice(offset, offset + 4);
    offset += 4;
  }
  
  if (buffer.length < offset + payloadLength) return null;
  
  let payload = buffer.slice(offset, offset + Number(payloadLength));
  
  if (masked) {
    for (let i = 0; i < payload.length; i++) {
      payload[i] ^= maskKey[i % 4];
    }
  }
  
  return {
    fin,
    opcode,
    payload: payload.toString('utf8')
  };
}

function createWebSocketFrame(data) {
  const payload = Buffer.from(data, 'utf8');
  const payloadLength = payload.length;
  
  let frame;
  if (payloadLength < 126) {
    frame = Buffer.allocUnsafe(2 + payloadLength);
    frame[0] = 0x81; // FIN + text frame
    frame[1] = payloadLength;
    payload.copy(frame, 2);
  } else if (payloadLength < 65536) {
    frame = Buffer.allocUnsafe(4 + payloadLength);
    frame[0] = 0x81;
    frame[1] = 126;
    frame.writeUInt16BE(payloadLength, 2);
    payload.copy(frame, 4);
  } else {
    frame = Buffer.allocUnsafe(10 + payloadLength);
    frame[0] = 0x81;
    frame[1] = 127;
    frame.writeBigUInt64BE(BigInt(payloadLength), 2);
    payload.copy(frame, 10);
  }
  
  return frame;
}

// 游戏逻辑
class GomokuGame {
  static BOARD_SIZE = 15;
  static WIN_COUNT = 5;

  static createEmptyBoard() {
    return Array(this.BOARD_SIZE).fill(null).map(() => Array(this.BOARD_SIZE).fill(null));
  }

  static isValidMove(board, position) {
    const { row, col } = position;
    return (
      row >= 0 && row < this.BOARD_SIZE &&
      col >= 0 && col < this.BOARD_SIZE &&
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

    const directions = [[0, 1], [1, 0], [1, 1], [1, -1]];

    for (const [dr, dc] of directions) {
      let count = 1;

      // 正方向
      for (let i = 1; i < this.WIN_COUNT; i++) {
        const newRow = row + dr * i;
        const newCol = col + dc * i;
        
        if (newRow < 0 || newRow >= this.BOARD_SIZE ||
            newCol < 0 || newCol >= this.BOARD_SIZE ||
            board[newRow][newCol] !== player) break;
        count++;
      }

      // 反方向
      for (let i = 1; i < this.WIN_COUNT; i++) {
        const newRow = row - dr * i;
        const newCol = col - dc * i;
        
        if (newRow < 0 || newRow >= this.BOARD_SIZE ||
            newCol < 0 || newCol >= this.BOARD_SIZE ||
            board[newRow][newCol] !== player) break;
        count++;
      }

      if (count >= this.WIN_COUNT) return player;
    }

    return null;
  }

  static getNextPlayer(currentPlayer) {
    return currentPlayer === 'black' ? 'white' : 'black';
  }
}

// 房间管理
class RoomManager {
  constructor() {
    this.rooms = new Map();
  }

  createRoom(name, playerId) {
    const roomId = Math.random().toString(36).substring(2, 15);
    const room = {
      id: roomId,
      name,
      players: [],
      maxPlayers: 2,
      gameState: null,
    };

    this.rooms.set(roomId, room);
    return room;
  }

  joinRoom(roomId, player) {
    const room = this.rooms.get(roomId);
    
    if (!room) throw new Error('房间不存在');
    if (room.players.length >= room.maxPlayers) throw new Error('房间已满');

    player.color = room.players.length === 0 ? 'black' : 'white';
    room.players.push(player);

    if (room.players.length === 2) {
      room.gameState = {
        board: GomokuGame.createEmptyBoard(),
        currentPlayer: 'black',
        winner: null,
        players: [...room.players],
        gameStarted: true,
        gameId: Math.random().toString(36).substring(2, 15),
      };
    }

    return room;
  }

  leaveRoom(roomId, playerId) {
    const room = this.rooms.get(roomId);
    if (!room) return null;

    room.players = room.players.filter(p => p.id !== playerId);

    if (room.players.length === 0) {
      this.rooms.delete(roomId);
      return null;
    }

    return room;
  }

  getAllRooms() {
    return Array.from(this.rooms.values());
  }

  makeMove(roomId, playerId, position) {
    const room = this.rooms.get(roomId);
    
    if (!room || !room.gameState) throw new Error('游戏不存在');

    const gameState = room.gameState;
    const player = room.players.find(p => p.id === playerId);
    
    if (!player) throw new Error('玩家不在房间中');
    if (!gameState.gameStarted) throw new Error('游戏未开始');
    if (gameState.winner) throw new Error('游戏已结束');
    if (player.color !== gameState.currentPlayer) throw new Error('不是你的回合');

    gameState.board = GomokuGame.makeMove(gameState.board, position, player.color);

    const winner = GomokuGame.checkWin(gameState.board, position);
    if (winner) {
      gameState.winner = winner;
      gameState.gameStarted = false;
    } else {
      gameState.currentPlayer = GomokuGame.getNextPlayer(gameState.currentPlayer);
    }

    return gameState;
  }
}

// 服务器
const roomManager = new RoomManager();
const clients = new Map();

function broadcast(roomId, message, exclude = null) {
  clients.forEach((client, id) => {
    if (client.roomId === roomId && id !== exclude) {
      client.ws.write(createWebSocketFrame(JSON.stringify(message)));
    }
  });
}

function sendToClient(clientId, message) {
  const client = clients.get(clientId);
  if (client) {
    client.ws.write(createWebSocketFrame(JSON.stringify(message)));
  }
}

const server = http.createServer((req, res) => {
  const url = req.url === '/' ? '/index.html' : req.url;
  const filePath = path.join(__dirname, 'public', url);
  
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end('File not found');
      return;
    }
    
    const ext = path.extname(filePath);
    const contentType = {
      '.html': 'text/html',
      '.js': 'text/javascript',
      '.css': 'text/css'
    }[ext] || 'text/plain';
    
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(data);
  });
});

server.on('upgrade', (request, socket, head) => {
  const key = request.headers['sec-websocket-key'];
  const acceptKey = generateAcceptKey(key);
  
  const responseHeaders = [
    'HTTP/1.1 101 Switching Protocols',
    'Upgrade: websocket',
    'Connection: Upgrade',
    `Sec-WebSocket-Accept: ${acceptKey}`
  ];
  
  socket.write(responseHeaders.join('\r\n') + '\r\n\r\n');
  
  const clientId = Math.random().toString(36).substring(2, 15);
  const client = {
    id: clientId,
    ws: socket,
    player: null,
    roomId: null,
  };
  
  clients.set(clientId, client);
  
  sendToClient(clientId, { type: 'connected', id: clientId });
  
  socket.on('data', (buffer) => {
    const frame = parseWebSocketFrame(buffer);
    if (!frame || frame.opcode !== 1) return; // 只处理文本帧
    
    try {
      const message = JSON.parse(frame.payload);
      handleMessage(clientId, message);
    } catch (err) {
      console.error('Parse error:', err, 'Payload:', frame.payload);
    }
  });
  
  socket.on('close', () => {
    const client = clients.get(clientId);
    if (client && client.roomId && client.player) {
      roomManager.leaveRoom(client.roomId, client.player.id);
      broadcast(client.roomId, { type: 'playerLeft', playerId: client.player.id }, clientId);
      
      // 广播房间列表更新
      const rooms = roomManager.getAllRooms();
      clients.forEach((c) => {
        sendToClient(c.id, { type: 'roomList', rooms });
      });
    }
    clients.delete(clientId);
  });
});

function handleMessage(clientId, message) {
  const client = clients.get(clientId);
  if (!client) return;

  try {
    switch (message.type) {
      case 'setPlayerName':
        client.player = {
          id: clientId,
          name: message.name || `玩家${clientId.slice(0, 4)}`,
          color: 'black',
          socketId: clientId,
        };
        break;

      case 'getRooms':
        const rooms = roomManager.getAllRooms();
        sendToClient(clientId, { type: 'roomList', rooms });
        break;

      case 'createRoom':
        if (!client.player) {
          client.player = {
            id: clientId,
            name: `玩家${clientId.slice(0, 4)}`,
            color: 'black',
            socketId: clientId,
          };
        }

        const room = roomManager.createRoom(message.name, clientId);
        const updatedRoom = roomManager.joinRoom(room.id, client.player);
        
        client.roomId = room.id;
        sendToClient(clientId, { type: 'joinedRoom', room: updatedRoom });
        
        // 广播房间列表更新
        const allRooms = roomManager.getAllRooms();
        clients.forEach((c) => {
          sendToClient(c.id, { type: 'roomList', rooms: allRooms });
        });
        break;

      case 'joinRoom':
        if (!client.player) {
          client.player = {
            id: clientId,
            name: `玩家${clientId.slice(0, 4)}`,
            color: 'black',
            socketId: clientId,
          };
        }

        const joinedRoom = roomManager.joinRoom(message.roomId, client.player);
        client.roomId = message.roomId;
        
        sendToClient(clientId, { type: 'joinedRoom', room: joinedRoom });
        broadcast(message.roomId, { type: 'playerJoined', player: client.player }, clientId);
        
        if (joinedRoom.gameState) {
          broadcast(message.roomId, { type: 'gameUpdate', gameState: joinedRoom.gameState });
        }
        
        // 广播房间列表更新
        const updatedRooms = roomManager.getAllRooms();
        clients.forEach((c) => {
          sendToClient(c.id, { type: 'roomList', rooms: updatedRooms });
        });
        break;

      case 'leaveRoom':
        if (client.roomId && client.player) {
          roomManager.leaveRoom(client.roomId, client.player.id);
          broadcast(client.roomId, { type: 'playerLeft', playerId: client.player.id }, clientId);
          client.roomId = null;
          
          // 广播房间列表更新
          const remainingRooms = roomManager.getAllRooms();
          clients.forEach((c) => {
            sendToClient(c.id, { type: 'roomList', rooms: remainingRooms });
          });
        }
        break;

      case 'makeMove':
        if (client.roomId && client.player) {
          const gameState = roomManager.makeMove(client.roomId, client.player.id, message.position);
          broadcast(client.roomId, { type: 'gameUpdate', gameState });
          
          if (gameState.winner) {
            broadcast(client.roomId, { type: 'gameWon', winner: gameState.winner });
          }
        }
        break;
    }
  } catch (error) {
    sendToClient(clientId, { type: 'error', message: error.message });
  }
}

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Open http://localhost:${PORT} to play the game`);
});