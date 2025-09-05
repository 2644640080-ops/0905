class GomokuAI {
    constructor(difficulty = 'medium') {
        this.difficulty = difficulty;
        this.maxDepth = this.getDifficultyDepth(difficulty);
        this.boardSize = 15;
        
        // 评分表：不同棋型的分值
        this.patterns = {
            'five': 1000000,        // 五连
            'live_four': 100000,    // 活四
            'dead_four': 10000,     // 死四
            'live_three': 1000,     // 活三
            'dead_three': 100,      // 死三
            'live_two': 10,         // 活二
            'dead_two': 1,          // 死二
        };
    }

    getDifficultyDepth(difficulty) {
        switch (difficulty) {
            case 'easy': return 2;
            case 'medium': return 3;
            case 'hard': return 4;
            default: return 3;
        }
    }

    // 获取AI的下一步移动
    getNextMove(board, aiColor) {
        const startTime = Date.now();
        const move = this.minimax(board, this.maxDepth, -Infinity, Infinity, true, aiColor);
        const endTime = Date.now();
        
        console.log(`AI思考时间: ${endTime - startTime}ms`);
        return move.position;
    }

    // Minimax算法 + Alpha-Beta剪枝
    minimax(board, depth, alpha, beta, isMaximizing, aiColor) {
        const humanColor = aiColor === 'black' ? 'white' : 'black';
        
        // 检查游戏结束状态
        const winner = this.checkWinner(board);
        if (winner === aiColor) return { score: 1000000, position: null };
        if (winner === humanColor) return { score: -1000000, position: null };
        if (depth === 0) return { score: this.evaluateBoard(board, aiColor), position: null };

        const moves = this.getPossibleMoves(board);
        if (moves.length === 0) return { score: 0, position: null };

        let bestMove = { score: isMaximizing ? -Infinity : Infinity, position: moves[0] };

        for (const move of moves) {
            // 尝试这一步
            board[move.row][move.col] = isMaximizing ? aiColor : humanColor;
            
            const result = this.minimax(board, depth - 1, alpha, beta, !isMaximizing, aiColor);
            
            // 撤销这一步
            board[move.row][move.col] = null;

            if (isMaximizing) {
                if (result.score > bestMove.score) {
                    bestMove = { score: result.score, position: move };
                }
                alpha = Math.max(alpha, result.score);
            } else {
                if (result.score < bestMove.score) {
                    bestMove = { score: result.score, position: move };
                }
                beta = Math.min(beta, result.score);
            }

            // Alpha-Beta剪枝
            if (beta <= alpha) break;
        }

        return bestMove;
    }

    // 获取可能的移动位置（优化：只考虑有棋子周围的位置）
    getPossibleMoves(board) {
        const moves = [];
        const occupied = new Set();

        // 如果棋盘为空，下在中心
        if (this.isBoardEmpty(board)) {
            return [{ row: 7, col: 7 }];
        }

        // 找到所有有棋子的位置周围的空位
        for (let row = 0; row < this.boardSize; row++) {
            for (let col = 0; col < this.boardSize; col++) {
                if (board[row][col] !== null) {
                    // 检查周围8个方向
                    for (let dr = -2; dr <= 2; dr++) {
                        for (let dc = -2; dc <= 2; dc++) {
                            const newRow = row + dr;
                            const newCol = col + dc;
                            const key = `${newRow},${newCol}`;
                            
                            if (newRow >= 0 && newRow < this.boardSize &&
                                newCol >= 0 && newCol < this.boardSize &&
                                board[newRow][newCol] === null &&
                                !occupied.has(key)) {
                                
                                moves.push({ row: newRow, col: newCol });
                                occupied.add(key);
                            }
                        }
                    }
                }
            }
        }

        // 按位置的战略价值排序
        return moves.sort((a, b) => this.getPositionValue(b) - this.getPositionValue(a)).slice(0, 20);
    }

    // 获取位置的战略价值（中心位置更有价值）
    getPositionValue(pos) {
        const centerRow = Math.floor(this.boardSize / 2);
        const centerCol = Math.floor(this.boardSize / 2);
        const distanceFromCenter = Math.abs(pos.row - centerRow) + Math.abs(pos.col - centerCol);
        return 20 - distanceFromCenter;
    }

    // 检查棋盘是否为空
    isBoardEmpty(board) {
        for (let row = 0; row < this.boardSize; row++) {
            for (let col = 0; col < this.boardSize; col++) {
                if (board[row][col] !== null) return false;
            }
        }
        return true;
    }

    // 评估棋盘状态
    evaluateBoard(board, aiColor) {
        const humanColor = aiColor === 'black' ? 'white' : 'black';
        
        let aiScore = 0;
        let humanScore = 0;

        // 评估所有方向的棋型
        const directions = [[1, 0], [0, 1], [1, 1], [1, -1]];

        for (let row = 0; row < this.boardSize; row++) {
            for (let col = 0; col < this.boardSize; col++) {
                for (const [dr, dc] of directions) {
                    const aiPattern = this.analyzePattern(board, row, col, dr, dc, aiColor);
                    const humanPattern = this.analyzePattern(board, row, col, dr, dc, humanColor);
                    
                    aiScore += this.getPatternScore(aiPattern);
                    humanScore += this.getPatternScore(humanPattern);
                }
            }
        }

        return aiScore - humanScore * 1.1; // 稍微重视防守
    }

    // 分析某个方向的棋型
    analyzePattern(board, row, col, dr, dc, color) {
        let count = 0;
        let blocks = 0;
        let spaces = 0;

        // 向前检查
        for (let i = 0; i < 5; i++) {
            const r = row + i * dr;
            const c = col + i * dc;
            
            if (r < 0 || r >= this.boardSize || c < 0 || c >= this.boardSize) {
                blocks++;
                break;
            }
            
            if (board[r][c] === color) {
                count++;
            } else if (board[r][c] === null) {
                spaces++;
            } else {
                blocks++;
                break;
            }
        }

        // 向后检查
        for (let i = 1; i < 5; i++) {
            const r = row - i * dr;
            const c = col - i * dc;
            
            if (r < 0 || r >= this.boardSize || c < 0 || c >= this.boardSize) {
                blocks++;
                break;
            }
            
            if (board[r][c] === color) {
                count++;
            } else if (board[r][c] === null) {
                spaces++;
            } else {
                blocks++;
                break;
            }
        }

        return { count, blocks, spaces };
    }

    // 根据棋型获得分数
    getPatternScore(pattern) {
        const { count, blocks, spaces } = pattern;
        
        if (count >= 5) return this.patterns.five;
        if (count === 4 && blocks === 0) return this.patterns.live_four;
        if (count === 4 && blocks === 1) return this.patterns.dead_four;
        if (count === 3 && blocks === 0) return this.patterns.live_three;
        if (count === 3 && blocks === 1) return this.patterns.dead_three;
        if (count === 2 && blocks === 0) return this.patterns.live_two;
        if (count === 2 && blocks === 1) return this.patterns.dead_two;
        
        return 0;
    }

    // 检查获胜者
    checkWinner(board) {
        const directions = [[1, 0], [0, 1], [1, 1], [1, -1]];
        
        for (let row = 0; row < this.boardSize; row++) {
            for (let col = 0; col < this.boardSize; col++) {
                const piece = board[row][col];
                if (!piece) continue;
                
                for (const [dr, dc] of directions) {
                    let count = 1;
                    
                    // 向一个方向检查
                    for (let i = 1; i < 5; i++) {
                        const r = row + i * dr;
                        const c = col + i * dc;
                        if (r >= 0 && r < this.boardSize && c >= 0 && c < this.boardSize && board[r][c] === piece) {
                            count++;
                        } else {
                            break;
                        }
                    }
                    
                    // 向相反方向检查
                    for (let i = 1; i < 5; i++) {
                        const r = row - i * dr;
                        const c = col - i * dc;
                        if (r >= 0 && r < this.boardSize && c >= 0 && c < this.boardSize && board[r][c] === piece) {
                            count++;
                        } else {
                            break;
                        }
                    }
                    
                    if (count >= 5) return piece;
                }
            }
        }
        
        return null;
    }
}