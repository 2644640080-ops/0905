class SinglePlayerGame {
    constructor() {
        this.board = this.createEmptyBoard();
        this.currentPlayer = 'black'; // 玩家总是黑棋先手
        this.aiPlayer = 'white';      // AI是白棋
        this.gameStarted = false;
        this.gameEnded = false;
        this.winner = null;
        this.ai = new GomokuAI('medium'); // 默认中等难度
        this.gameId = this.generateGameId();
        
        this.initializeElements();
        this.bindEvents();
        this.showDifficultySelection();
    }

    createEmptyBoard() {
        return Array(15).fill(null).map(() => Array(15).fill(null));
    }

    generateGameId() {
        return 'sp_' + Math.random().toString(36).substring(2, 15);
    }

    initializeElements() {
        this.elements = {
            difficultyModal: document.getElementById('difficultyModal'),
            gameArea: document.getElementById('singlePlayerGame'),
            gameBoard: document.getElementById('spGameBoard'),
            gameStatus: document.getElementById('spGameStatus'),
            playersInfo: document.getElementById('spPlayersInfo'),
            gameInfo: document.getElementById('spGameInfo'),
            backToMenuBtn: document.getElementById('backToMenuBtn'),
            restartGameBtn: document.getElementById('restartGameBtn'),
            
            easyBtn: document.getElementById('easyBtn'),
            mediumBtn: document.getElementById('mediumBtn'),
            hardBtn: document.getElementById('hardBtn'),
        };
    }

    bindEvents() {
        // 难度选择
        this.elements.easyBtn?.addEventListener('click', () => this.startGame('easy'));
        this.elements.mediumBtn?.addEventListener('click', () => this.startGame('medium'));
        this.elements.hardBtn?.addEventListener('click', () => this.startGame('hard'));

        // 游戏控制按钮
        this.elements.backToMenuBtn?.addEventListener('click', () => this.backToMenu());
        this.elements.restartGameBtn?.addEventListener('click', () => this.showDifficultySelection());
    }

    showDifficultySelection() {
        this.elements.difficultyModal?.classList.remove('hidden');
        this.elements.gameArea?.classList.add('hidden');
    }

    startGame(difficulty) {
        this.ai = new GomokuAI(difficulty);
        this.board = this.createEmptyBoard();
        this.currentPlayer = 'black';
        this.gameStarted = true;
        this.gameEnded = false;
        this.winner = null;
        
        this.elements.difficultyModal?.classList.add('hidden');
        this.elements.gameArea?.classList.remove('hidden');
        
        this.createGameBoard();
        this.updateDisplay();
        
        console.log(`单人游戏开始，难度: ${difficulty}`);
    }

    createGameBoard() {
        const board = this.elements.gameBoard;
        if (!board) return;
        
        board.innerHTML = '';

        for (let row = 0; row < 15; row++) {
            for (let col = 0; col < 15; col++) {
                const cell = document.createElement('div');
                cell.className = 'cell';
                cell.dataset.row = row;
                cell.dataset.col = col;
                
                cell.addEventListener('click', () => {
                    this.handlePlayerMove(row, col);
                });

                board.appendChild(cell);
            }
        }
    }

    handlePlayerMove(row, col) {
        if (!this.gameStarted || this.gameEnded || this.currentPlayer !== 'black') {
            return;
        }

        if (this.board[row][col] !== null) {
            return; // 位置已被占用
        }

        // 玩家下棋
        this.board[row][col] = 'black';
        this.updateBoard();

        // 检查玩家是否获胜
        const winner = this.checkWin(row, col);
        if (winner) {
            this.endGame(winner);
            return;
        }

        // 检查平局
        if (this.isBoardFull()) {
            this.endGame(null);
            return;
        }

        // 切换到AI回合
        this.currentPlayer = 'white';
        this.updateGameStatus();

        // AI思考并下棋
        setTimeout(() => {
            this.handleAIMove();
        }, 500); // 稍微延迟让用户看到状态变化
    }

    handleAIMove() {
        if (!this.gameStarted || this.gameEnded || this.currentPlayer !== 'white') {
            return;
        }

        // AI计算最佳移动
        const aiMove = this.ai.getNextMove(this.board, 'white');
        
        if (aiMove) {
            // AI下棋
            this.board[aiMove.row][aiMove.col] = 'white';
            this.updateBoard();

            // 检查AI是否获胜
            const winner = this.checkWin(aiMove.row, aiMove.col);
            if (winner) {
                this.endGame(winner);
                return;
            }

            // 检查平局
            if (this.isBoardFull()) {
                this.endGame(null);
                return;
            }

            // 切换回玩家回合
            this.currentPlayer = 'black';
            this.updateGameStatus();
        }
    }

    checkWin(lastRow, lastCol) {
        const player = this.board[lastRow][lastCol];
        if (!player) return null;

        const directions = [[0, 1], [1, 0], [1, 1], [1, -1]];

        for (const [dr, dc] of directions) {
            let count = 1;

            // 正方向
            for (let i = 1; i < 5; i++) {
                const newRow = lastRow + dr * i;
                const newCol = lastCol + dc * i;
                
                if (newRow < 0 || newRow >= 15 || newCol < 0 || newCol >= 15 ||
                    this.board[newRow][newCol] !== player) {
                    break;
                }
                count++;
            }

            // 反方向
            for (let i = 1; i < 5; i++) {
                const newRow = lastRow - dr * i;
                const newCol = lastCol - dc * i;
                
                if (newRow < 0 || newRow >= 15 || newCol < 0 || newCol >= 15 ||
                    this.board[newRow][newCol] !== player) {
                    break;
                }
                count++;
            }

            if (count >= 5) {
                return player;
            }
        }

        return null;
    }

    isBoardFull() {
        return this.board.every(row => row.every(cell => cell !== null));
    }

    endGame(winner) {
        this.gameEnded = true;
        this.winner = winner;
        this.gameStarted = false;
        this.updateDisplay();

        let message;
        if (winner === 'black') {
            message = '恭喜！您获胜了！🎉';
        } else if (winner === 'white') {
            message = 'AI获胜！再来一局吧！🤖';
        } else {
            message = '平局！棋逢对手！🤝';
        }

        setTimeout(() => {
            alert(message);
        }, 100);
    }

    updateDisplay() {
        this.updateBoard();
        this.updateGameStatus();
        this.updatePlayersInfo();
        this.updateGameInfo();
    }

    updateBoard() {
        const cells = this.elements.gameBoard?.querySelectorAll('.cell');
        if (!cells) return;
        
        cells.forEach(cell => {
            const row = parseInt(cell.dataset.row);
            const col = parseInt(cell.dataset.col);
            const stone = this.board[row][col];
            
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
        if (!status) return;
        
        if (this.winner) {
            const winnerText = this.winner === 'black' ? '玩家' : 'AI';
            const winnerColor = this.winner === 'black' ? 'text-blue-600' : 'text-red-600';
            status.innerHTML = `
                <h2 class="text-3xl font-bold text-green-600 mb-2">游戏结束！</h2>
                <p class="text-xl">获胜者: <span class="${winnerColor} font-bold">${winnerText}</span></p>
            `;
        } else if (this.gameEnded) {
            status.innerHTML = `
                <h2 class="text-3xl font-bold text-yellow-600 mb-2">平局！</h2>
                <p class="text-lg">棋逢对手，再来一局！</p>
            `;
        } else if (this.gameStarted) {
            const isPlayerTurn = this.currentPlayer === 'black';
            const statusText = isPlayerTurn ? '轮到您了！' : 'AI思考中...';
            const statusColor = isPlayerTurn ? 'text-blue-600' : 'text-red-600';
            
            status.innerHTML = `
                <p class="text-lg mb-2 ${statusColor} font-semibold">${statusText}</p>
                <p class="text-sm text-gray-600">当前玩家: 
                    <span class="${this.currentPlayer === 'black' ? 'text-black' : 'text-gray-600'} font-semibold">
                        ${this.currentPlayer === 'black' ? '玩家 (黑棋)' : 'AI (白棋)'}
                    </span>
                </p>
            `;
        }
    }

    updatePlayersInfo() {
        const container = this.elements.playersInfo;
        if (!container) return;
        
        container.innerHTML = `
            <div class="p-3 rounded-lg border-2 border-blue-500 bg-blue-50">
                <div class="flex items-center space-x-3">
                    <div class="w-6 h-6 rounded-full border-2 bg-black border-gray-800"></div>
                    <div>
                        <p class="font-medium">玩家</p>
                        <p class="text-sm text-gray-500">黑棋</p>
                    </div>
                    <span class="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">您</span>
                </div>
            </div>
            <div class="p-3 rounded-lg border-2 border-gray-200">
                <div class="flex items-center space-x-3">
                    <div class="w-6 h-6 rounded-full border-2 bg-white border-gray-300"></div>
                    <div>
                        <p class="font-medium">AI对手</p>
                        <p class="text-sm text-gray-500">白棋</p>
                    </div>
                    <span class="text-xs bg-gray-100 text-gray-800 px-2 py-1 rounded">🤖</span>
                </div>
            </div>
        `;
    }

    updateGameInfo() {
        const container = this.elements.gameInfo;
        if (!container) return;
        
        const difficultyText = {
            'easy': '简单',
            'medium': '中等',
            'hard': '困难'
        };
        
        container.innerHTML = `
            <p><span class="text-gray-600">游戏ID:</span> <span class="font-mono">${this.gameId}</span></p>
            <p><span class="text-gray-600">游戏模式:</span> <span class="text-purple-600">单人对战</span></p>
            <p><span class="text-gray-600">AI难度:</span> <span class="text-orange-600">${difficultyText[this.ai.difficulty] || '中等'}</span></p>
            <p><span class="text-gray-600">当前回合:</span> <span class="${this.currentPlayer === 'black' ? 'text-black' : 'text-gray-600'}">
                ${this.currentPlayer === 'black' ? '玩家' : 'AI'}
            </span></p>
            <p><span class="text-gray-600">游戏状态:</span> <span class="${
                this.gameStarted ? 'text-green-600' : 'text-yellow-600'
            }">
                ${this.winner ? '已结束' : this.gameStarted ? '进行中' : '等待中'}
            </span></p>
        `;
    }

    backToMenu() {
        // 返回主菜单的逻辑由主应用处理
        if (window.gomokuClient) {
            window.gomokuClient.showMainMenu();
        }
    }
}