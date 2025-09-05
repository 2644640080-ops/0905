class GomokuClient {
    constructor() {
        this.socket = null;
        this.currentRoom = null;
        this.gameState = null;
        this.currentPlayer = null;
        this.playerName = '';
        this.clientId = null;
        this.singlePlayerGame = null;
        
        this.initializeElements();
        this.bindEvents();
        this.connectToServer();
    }

    initializeElements() {
        // 获取页面元素
        this.elements = {
            loading: document.getElementById('loading'),
            setName: document.getElementById('setName'),
            mainMenu: document.getElementById('mainMenu'),
            roomList: document.getElementById('roomList'),
            gameRoom: document.getElementById('gameRoom'),
            singlePlayerGame: document.getElementById('singlePlayerGame'),
            createRoomModal: document.getElementById('createRoomModal'),
            errorMessage: document.getElementById('errorMessage'),
            connectionStatus: document.getElementById('connectionStatus'),
            
            nameForm: document.getElementById('nameForm'),
            playerNameInput: document.getElementById('playerName'),
            welcomeName: document.getElementById('welcomeName'),
            
            onlineModeBtn: document.getElementById('onlineModeBtn'),
            singleModeBtn: document.getElementById('singleModeBtn'),
            backToMainBtn: document.getElementById('backToMainBtn'),
            
            createRoomBtn: document.getElementById('createRoomBtn'),
            createRoomForm: document.getElementById('createRoomForm'),
            cancelCreateRoom: document.getElementById('cancelCreateRoom'),
            roomsContainer: document.getElementById('roomsContainer'),
            noRooms: document.getElementById('noRooms'),
            
            gameBoard: document.getElementById('gameBoard'),
            gameStatus: document.getElementById('gameStatus'),
            playersInfo: document.getElementById('playersInfo'),
            gameInfo: document.getElementById('gameInfo'),
            leaveRoomBtn: document.getElementById('leaveRoomBtn'),
            
            isPrivate: document.getElementById('isPrivate'),
            passwordField: document.getElementById('passwordField'),
            
            errorText: document.getElementById('errorText')
        };
    }

    bindEvents() {
        // 设置玩家名称
        this.elements.nameForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const name = this.elements.playerNameInput.value.trim();
            if (name) {
                this.setPlayerName(name);
            }
        });

        // 主菜单按钮
        this.elements.onlineModeBtn?.addEventListener('click', () => {
            this.showRoomList();
            this.getRooms();
        });
        
        this.elements.singleModeBtn?.addEventListener('click', () => {
            this.startSinglePlayerMode();
        });
        
        this.elements.backToMainBtn?.addEventListener('click', () => {
            this.showMainMenu();
        });

        // 创建房间按钮
        this.elements.createRoomBtn?.addEventListener('click', () => {
            this.elements.createRoomModal.classList.remove('hidden');
        });

        // 取消创建房间
        this.elements.cancelCreateRoom?.addEventListener('click', () => {
            this.elements.createRoomModal.classList.add('hidden');
        });

        // 创建房间表单
        this.elements.createRoomForm?.addEventListener('submit', (e) => {
            e.preventDefault();
            const roomName = document.getElementById('roomName').value.trim();
            const isPrivate = this.elements.isPrivate.checked;
            const password = document.getElementById('roomPassword').value;
            
            if (roomName) {
                this.createRoom(roomName, isPrivate, password);
                this.elements.createRoomModal.classList.add('hidden');
            }
        });

        // 私人房间复选框
        this.elements.isPrivate?.addEventListener('change', (e) => {
            if (e.target.checked) {
                this.elements.passwordField.classList.remove('hidden');
            } else {
                this.elements.passwordField.classList.add('hidden');
            }
        });

        // 离开房间
        this.elements.leaveRoomBtn?.addEventListener('click', () => {
            this.leaveRoom();
        });
    }

    connectToServer() {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const wsUrl = `${protocol}//${window.location.host}`;
        
        this.socket = new WebSocket(wsUrl);

        this.socket.onopen = () => {
            console.log('Connected to server');
            this.elements.connectionStatus.classList.remove('hidden');
        };

        this.socket.onclose = () => {
            console.log('Disconnected from server');
            this.elements.connectionStatus.classList.add('hidden');
            this.showLoadingScreen();
            
            // 尝试重连
            setTimeout(() => {
                this.connectToServer();
            }, 3000);
        };

        this.socket.onmessage = (event) => {
            try {
                const message = JSON.parse(event.data);
                this.handleMessage(message);
            } catch (err) {
                console.error('Parse error:', err);
            }
        };

        this.socket.onerror = (error) => {
            console.error('WebSocket error:', error);
        };
    }

    handleMessage(message) {
        switch (message.type) {
            case 'connected':
                this.clientId = message.id;
                this.showSetNameScreen();
                break;

            case 'roomList':
                this.updateRoomList(message.rooms);
                break;

            case 'joinedRoom':
                this.currentRoom = message.room;
                this.gameState = message.room.gameState;
                this.currentPlayer = message.room.players.find(p => p.socketId === this.clientId);
                this.showGameRoom();
                break;

            case 'gameUpdate':
                this.gameState = message.gameState;
                this.updateGameDisplay();
                break;

            case 'playerJoined':
                if (this.currentRoom) {
                    this.currentRoom.players.push(message.player);
                    this.updatePlayersDisplay();
                }
                break;

            case 'playerLeft':
                if (this.currentRoom) {
                    this.currentRoom.players = this.currentRoom.players.filter(p => p.id !== message.playerId);
                    this.updatePlayersDisplay();
                }
                break;

            case 'error':
                this.showError(message.message);
                break;

            case 'gameWon':
                this.showGameResult(`游戏结束！${message.winner === 'black' ? '黑棋' : '白棋'}获胜！`);
                break;

            case 'gameDraw':
                this.showGameResult('游戏结束！平局！');
                break;
        }
    }

    sendMessage(message) {
        if (this.socket && this.socket.readyState === WebSocket.OPEN) {
            this.socket.send(JSON.stringify(message));
        }
    }

    setPlayerName(name) {
        this.playerName = name;
        this.sendMessage({ type: 'setPlayerName', name });
        this.elements.welcomeName.textContent = name;
        this.showMainMenu();
    }

    createRoom(name, isPrivate, password) {
        this.sendMessage({ type: 'createRoom', name, isPrivate, password: isPrivate ? password : undefined });
    }

    joinRoom(roomId, password) {
        this.sendMessage({ type: 'joinRoom', roomId, password });
    }

    leaveRoom() {
        this.sendMessage({ type: 'leaveRoom' });
        this.currentRoom = null;
        this.gameState = null;
        this.currentPlayer = null;
        this.showRoomList();
        this.getRooms();
    }

    getRooms() {
        this.sendMessage({ type: 'getRooms' });
    }

    makeMove(row, col) {
        if (this.gameState && this.gameState.gameStarted && 
            this.currentPlayer && this.gameState.currentPlayer === this.currentPlayer.color &&
            this.gameState.board[row][col] === null) {
            this.sendMessage({ type: 'makeMove', position: { row, col } });
        }
    }

    showLoadingScreen() {
        this.hideAllScreens();
        this.elements.loading.classList.remove('hidden');
    }

    showSetNameScreen() {
        this.hideAllScreens();
        this.elements.setName.classList.remove('hidden');
    }

    showMainMenu() {
        this.hideAllScreens();
        this.elements.mainMenu.classList.remove('hidden');
    }

    startSinglePlayerMode() {
        this.hideAllScreens();
        this.singlePlayerGame = new SinglePlayerGame();
        // 设置全局引用以便单人游戏可以调用主菜单
        window.gomokuClient = this;
    }

    showRoomList() {
        this.hideAllScreens();
        this.elements.roomList.classList.remove('hidden');
    }

    showGameRoom() {
        this.hideAllScreens();
        this.elements.gameRoom.classList.remove('hidden');
        this.createGameBoard();
        this.updateGameDisplay();
    }

    hideAllScreens() {
        this.elements.loading.classList.add('hidden');
        this.elements.setName.classList.add('hidden');
        this.elements.mainMenu.classList.add('hidden');
        this.elements.roomList.classList.add('hidden');
        this.elements.gameRoom.classList.add('hidden');
        this.elements.singlePlayerGame.classList.add('hidden');
    }

    updateRoomList(rooms) {
        const container = this.elements.roomsContainer;
        container.innerHTML = '';

        if (rooms.length === 0) {
            this.elements.noRooms.classList.remove('hidden');
            return;
        }

        this.elements.noRooms.classList.add('hidden');

        rooms.forEach(room => {
            const roomCard = document.createElement('div');
            roomCard.className = 'room-card';
            
            const isRoomFull = room.players.length >= room.maxPlayers;
            const statusText = room.gameState?.gameStarted ? '游戏中' : '等待中';
            
            roomCard.innerHTML = `
                <div class="flex justify-between items-start mb-3">
                    <h3 class="text-lg font-semibold text-gray-800 truncate">${room.name}</h3>
                    ${room.isPrivate ? '<span class="text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded">私人</span>' : ''}
                </div>
                <div class="text-sm text-gray-600 mb-4">
                    玩家: ${room.players.length}/${room.maxPlayers}
                </div>
                <div class="flex justify-between items-center">
                    <div class="text-xs text-gray-500">${statusText}</div>
                    <button class="px-4 py-2 rounded-lg font-medium transition-colors ${
                        isRoomFull 
                            ? 'bg-gray-300 text-gray-500 cursor-not-allowed' 
                            : 'bg-green-600 text-white hover:bg-green-700'
                    }" ${isRoomFull ? 'disabled' : ''}>
                        ${isRoomFull ? '房间已满' : '加入'}
                    </button>
                </div>
            `;

            if (!isRoomFull) {
                roomCard.querySelector('button').addEventListener('click', () => {
                    this.joinRoom(room.id);
                });
            }

            container.appendChild(roomCard);
        });
    }

    createGameBoard() {
        const board = this.elements.gameBoard;
        board.innerHTML = '';

        for (let row = 0; row < 15; row++) {
            for (let col = 0; col < 15; col++) {
                const cell = document.createElement('div');
                cell.className = 'cell';
                cell.dataset.row = row;
                cell.dataset.col = col;
                
                cell.addEventListener('click', () => {
                    this.makeMove(row, col);
                });

                board.appendChild(cell);
            }
        }
    }

    updateGameDisplay() {
        if (!this.gameState) return;

        // 更新棋盘
        this.updateBoard();
        
        // 更新游戏状态
        this.updateGameStatus();
        
        // 更新玩家信息
        this.updatePlayersDisplay();
        
        // 更新游戏信息
        this.updateGameInfo();
    }

    updateBoard() {
        const cells = this.elements.gameBoard.querySelectorAll('.cell');
        
        cells.forEach(cell => {
            const row = parseInt(cell.dataset.row);
            const col = parseInt(cell.dataset.col);
            const stone = this.gameState.board[row][col];
            
            cell.innerHTML = '';
            if (stone) {
                const stoneElement = document.createElement('div');
                stoneElement.className = `stone ${stone}`;
                cell.appendChild(stoneElement);
            }
        });
    }

    updateGameStatus() {
        const status = this.elements.gameStatus;
        
        if (this.gameState.winner) {
            status.innerHTML = `
                <h2 class="text-3xl font-bold text-green-600 mb-2">游戏结束！</h2>
                <p class="text-xl">获胜者: <span class="${this.gameState.winner === 'black' ? 'text-black' : 'text-gray-600'} font-bold">
                    ${this.gameState.winner === 'black' ? '黑棋' : '白棋'}
                </span></p>
            `;
        } else if (this.gameState.gameStarted) {
            const isMyTurn = this.currentPlayer && this.gameState.currentPlayer === this.currentPlayer.color;
            status.innerHTML = `
                <p class="text-lg mb-2">${isMyTurn ? '轮到你了！' : '等待对手下棋...'}</p>
                <p class="text-sm text-gray-600">当前玩家: <span class="${this.gameState.currentPlayer === 'black' ? 'text-black' : 'text-gray-600'} font-semibold">
                    ${this.gameState.currentPlayer === 'black' ? '黑棋' : '白棋'}
                </span></p>
            `;
        } else {
            status.innerHTML = `
                <h2 class="text-2xl font-bold text-gray-600 mb-4">等待玩家加入...</h2>
                <p class="text-gray-500">当前玩家数: ${this.gameState.players.length}/2</p>
            `;
        }
    }

    updatePlayersDisplay() {
        const container = this.elements.playersInfo;
        container.innerHTML = '';

        if (!this.gameState) return;

        this.gameState.players.forEach(player => {
            const playerDiv = document.createElement('div');
            playerDiv.className = `p-3 rounded-lg border-2 ${
                player.id === this.currentPlayer?.id 
                    ? 'border-blue-500 bg-blue-50' 
                    : 'border-gray-200'
            }`;
            
            playerDiv.innerHTML = `
                <div class="flex items-center space-x-3">
                    <div class="w-6 h-6 rounded-full border-2 ${
                        player.color === 'black' 
                            ? 'bg-black border-gray-800' 
                            : 'bg-white border-gray-300'
                    }"></div>
                    <div>
                        <p class="font-medium">${player.name || `玩家${player.id.slice(0, 4)}`}</p>
                        <p class="text-sm text-gray-500">${player.color === 'black' ? '黑棋' : '白棋'}</p>
                    </div>
                    ${player.id === this.currentPlayer?.id ? '<span class="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">你</span>' : ''}
                </div>
            `;
            
            container.appendChild(playerDiv);
        });
    }

    updateGameInfo() {
        const container = this.elements.gameInfo;
        
        if (!this.gameState) return;

        container.innerHTML = `
            <p><span class="text-gray-600">游戏ID:</span> <span class="font-mono">${this.gameState.gameId}</span></p>
            <p><span class="text-gray-600">当前回合:</span> <span class="${this.gameState.currentPlayer === 'black' ? 'text-black' : 'text-gray-600'}">
                ${this.gameState.currentPlayer === 'black' ? '黑棋' : '白棋'}
            </span></p>
            <p><span class="text-gray-600">游戏状态:</span> <span class="${
                this.gameState.gameStarted ? 'text-green-600' : 'text-yellow-600'
            }">
                ${this.gameState.winner ? '已结束' : this.gameState.gameStarted ? '进行中' : '等待中'}
            </span></p>
        `;
    }

    showGameResult(message) {
        alert(message);
    }

    showError(message) {
        this.elements.errorText.textContent = message;
        this.elements.errorMessage.classList.remove('hidden');
        
        setTimeout(() => {
            this.elements.errorMessage.classList.add('hidden');
        }, 5000);
    }
}

// 初始化游戏
document.addEventListener('DOMContentLoaded', () => {
    new GomokuClient();
});