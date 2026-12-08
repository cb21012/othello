/**
         * オセロ（リバーシ）エンジン & Alpha-Beta法 評価シミュレーター
         */
        const EMPTY = 0;
        const BLACK = 1;
        const WHITE = -1;

        // 8方向の移動ベクトル
        const DIRECTIONS = [
            [-1, -1], [-1, 0], [-1, 1],
            [ 0, -1],          [ 0, 1],
            [ 1, -1], [ 1, 0], [ 1, 1]
        ];

        // 盤面の静的評価値（角が高く、角の隣接マスが低い）
        const WEIGHTS = [
            [ 100, -40,  20,   5,   5,  20, -40, 100],
            [ -40, -80,  -1,  -1,  -1,  -1, -80, -40],
            [  20,  -1,   5,   1,   1,   5,  -1,  20],
            [   5,  -1,   1,   0,   0,   1,  -1,   5],
            [   5,  -1,   1,   0,   0,   1,  -1,   5],
            [  20,  -1,   5,   1,   1,   5,  -1,  20],
            [ -40, -80,  -1,  -1,  -1,  -1, -80, -40],
            [ 100, -40,  20,   5,   5,  20, -40, 100]
        ];

        const SCORE_SEARCH_DEPTH = 3;
        const AI_SEARCH_DEPTH = { easy: 1, normal: 3, hard: 5 };

        // ゲーム状態管理
        let board = [];
        let currentPlayer = BLACK;
        let playerColor = BLACK;
        let playerOrder = 'first';
        let aiDifficulty = 'normal';
        let blackScore = 0;
        let whiteScore = 0;
        let history = [];
        let lastMove = null;
        let isGameStarted = false;
        let isGameOver = false;
        let currentEvaluations = [];
        let aiMoveTimeout = null;
        let moveScores = Array.from({ length: 8 }, () => Array(8).fill(null));
        let moveOwners = Array.from({ length: 8 }, () => Array(8).fill(null));

        // DOM要素
        const boardEl = document.getElementById('board');
        const statusBanner = document.getElementById('status-banner');
        const scoreBlackEl = document.getElementById('score-black');
        const scoreWhiteEl = document.getElementById('score-white');
        const cardBlack = document.getElementById('card-black');
        const cardWhite = document.getElementById('card-white');
        const btnUndo = document.getElementById('btn-undo');
        const btnReset = document.getElementById('btn-reset');
        const btnNewGame = document.getElementById('btn-new-game');
        const btnRetry = document.getElementById('btn-retry');
        const btnHome = document.getElementById('btn-home');
        const boardSection = document.getElementById('board-section');
        const settingsPanel = document.getElementById('settings-panel');
        const gameControls = document.getElementById('game-controls');
        const resultPanel = document.getElementById('result-panel');
        const playerOrderSelect = document.getElementById('player-order');
        const playerColorSelect = document.getElementById('player-color');
        const aiDifficultySelect = document.getElementById('ai-difficulty');
        const themeToggle = document.getElementById('theme-toggle');
        const themeIcon = document.getElementById('theme-icon');
        const themeLabel = document.getElementById('theme-label');
        const labelBlack = document.getElementById('label-black');
        const labelWhite = document.getElementById('label-white');
        const toastContainer = document.getElementById('toast-container');
        const toastMessage = document.getElementById('toast-message');
        let currentTheme = window.localStorage.getItem('othello-theme') === 'light' ? 'light' : 'dark';

        function applyTheme(theme) {
            document.body.dataset.theme = theme;
            const isDark = theme === 'dark';
            themeToggle.setAttribute('aria-pressed', String(isDark));
            themeToggle.setAttribute('aria-label', `${isDark ? 'ライト' : 'ダーク'}モードに切り替え`);
            themeIcon.textContent = isDark ? '☀' : '☾';
            themeLabel.textContent = isDark ? 'ライト' : 'ダーク';
        }

        document.querySelectorAll('.choice-group').forEach(group => {
            const select = document.getElementById(group.dataset.select);
            const syncButtons = () => {
                group.querySelectorAll('.diff-btn').forEach(button => {
                    const selected = button.dataset.value === select.value;
                    button.setAttribute('aria-pressed', String(selected));
                });
            };

            group.addEventListener('click', event => {
                const button = event.target.closest('.diff-btn');
                if (!button || !group.contains(button)) return;
                select.value = button.dataset.value;
                syncButtons();
            });
            syncButtons();
        });

        applyTheme(currentTheme);
        themeToggle.addEventListener('click', () => {
            currentTheme = currentTheme === 'dark' ? 'light' : 'dark';
            applyTheme(currentTheme);
            window.localStorage.setItem('othello-theme', currentTheme);
        });

        /**
         * トースト通知を表示（alertの代わり）
         */
        let toastTimeout;
        function showToast(msg, duration = 2600) {
            toastMessage.textContent = msg;
            toastContainer.dataset.visible = 'true';
            clearTimeout(toastTimeout);
            toastTimeout = setTimeout(() => {
                delete toastContainer.dataset.visible;
            }, duration);
        }

        /**
         * ゲームの初期化
         */
        function initGame() {
            isGameStarted = true;
            board = Array.from({ length: 8 }, () => Array(8).fill(EMPTY));
            board[3][3] = WHITE;
            board[4][4] = WHITE;
            board[3][4] = BLACK;
            board[4][3] = BLACK;

            playerColor = parseInt(playerColorSelect.value, 10);
            playerOrder = playerOrderSelect.value;
            aiDifficulty = aiDifficultySelect.value;
            currentPlayer = playerOrder === 'first' ? playerColor : -playerColor;
            blackScore = 0;
            whiteScore = 0;
            history = [];
            lastMove = null;
            isGameOver = false;
            moveScores = Array.from({ length: 8 }, () => Array(8).fill(null));
            moveOwners = Array.from({ length: 8 }, () => Array(8).fill(null));
            clearTimeout(aiMoveTimeout);

            updateScreenMode();
            createBoardDOM();
            updateGameState();
        }

        function updateScreenMode() {
            settingsPanel.hidden = isGameStarted;
            boardSection.hidden = !isGameStarted;
            statusBanner.hidden = !isGameStarted;
            gameControls.hidden = !isGameStarted || isGameOver;
            resultPanel.hidden = !isGameStarted || !isGameOver;
        }

        /**
         * 64マスのDOM要素を初回生成
         */
        function createBoardDOM() {
            boardEl.innerHTML = '';
            for (let r = 0; r < 8; r++) {
                for (let c = 0; c < 8; c++) {
                    const cell = document.createElement('div');
                    cell.className = 'cell';
                    cell.dataset.r = r;
                    cell.dataset.c = c;

                    // 星（黒点）の配置
                    if (r === 2 && c === 2) cell.classList.add('star-point', 'star-tl');
                    if (r === 2 && c === 6) cell.classList.add('star-point', 'star-tr');
                    if (r === 6 && c === 2) cell.classList.add('star-point', 'star-bl');
                    if (r === 6 && c === 6) cell.classList.add('star-point', 'star-br');

                    cell.addEventListener('click', () => handleCellClick(r, c));
                    boardEl.appendChild(cell);
                }
            }
        }

        /**
         * 指定位置に置いた際に裏返せる石の座標リストを返す
         */
        function getFlippableDiscs(b, r, c, player) {
            if (b[r][c] !== EMPTY) return [];
            const opponent = -player;
            const totalFlips = [];

            for (const [dr, dc] of DIRECTIONS) {
                let nr = r + dr;
                let nc = c + dc;
                const lineFlips = [];

                while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && b[nr][nc] === opponent) {
                    lineFlips.push([nr, nc]);
                    nr += dr;
                    nc += dc;
                }

                if (lineFlips.length > 0 && nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && b[nr][nc] === player) {
                    totalFlips.push(...lineFlips);
                }
            }
            return totalFlips;
        }

        /**
         * 合法手（置けるマス）の一覧を取得
         */
        function getValidMoves(b, player) {
            const moves = [];
            for (let r = 0; r < 8; r++) {
                for (let c = 0; c < 8; c++) {
                    if (b[r][c] === EMPTY) {
                        const flips = getFlippableDiscs(b, r, c, player);
                        if (flips.length > 0) {
                            moves.push({ r, c, flips });
                        }
                    }
                }
            }
            return moves;
        }

        /**
         * 盤面をコピーして着手を適用した新しい盤面を返す
         */
        function simulateMove(b, r, c, player, flips) {
            const nextBoard = b.map(row => [...row]);
            nextBoard[r][c] = player;
            for (const [fr, fc] of flips) {
                nextBoard[fr][fc] = player;
            }
            return nextBoard;
        }

        /**
         * 盤面の評価関数（位置重み + 終盤の石数差 + 着手可能数ボーナス）
         */
        function evaluateBoard(b, targetPlayer) {
            let score = 0;
            let emptyCount = 0;
            let playerDiscs = 0;
            let opponentDiscs = 0;
            const opponent = -targetPlayer;

            for (let r = 0; r < 8; r++) {
                for (let c = 0; c < 8; c++) {
                    const cell = b[r][c];
                    if (cell === EMPTY) {
                        emptyCount++;
                    } else if (cell === targetPlayer) {
                        score += WEIGHTS[r][c];
                        playerDiscs++;
                    } else {
                        score -= WEIGHTS[r][c];
                        opponentDiscs++;
                    }
                }
            }

            // 終盤（残り12マス以下）は石の個数差を重視
            if (emptyCount <= 12) {
                score += (playerDiscs - opponentDiscs) * 12;
            }

            // 終局時は勝敗に大きな重みを与える
            if (emptyCount === 0 || playerDiscs === 0 || opponentDiscs === 0) {
                if (playerDiscs > opponentDiscs) return 10000 + (playerDiscs - opponentDiscs);
                if (playerDiscs < opponentDiscs) return -10000 + (playerDiscs - opponentDiscs);
                return 0;
            }

            return score;
        }

        /**
         * Alpha-Beta法によるゲーム木探索
         */
        function alphaBeta(b, depth, alpha, beta, maximizingPlayer, rootPlayer) {
            const activePlayer = maximizingPlayer ? rootPlayer : -rootPlayer;
            const moves = getValidMoves(b, activePlayer);

            // 探索深さに達したか、ゲーム終了判定
            if (depth === 0) {
                return evaluateBoard(b, rootPlayer);
            }

            if (moves.length === 0) {
                const oppMoves = getValidMoves(b, -activePlayer);
                if (oppMoves.length === 0) {
                    // 両者とも打てない（終局）
                    return evaluateBoard(b, rootPlayer);
                }
                // パスして相手の手番へ
                return alphaBeta(b, depth - 1, alpha, beta, !maximizingPlayer, rootPlayer);
            }

            // Move Ordering: 静的評価値が高い手から先に探索して枝刈り効率を上げる
            moves.sort((a, bMove) => WEIGHTS[bMove.r][bMove.c] - WEIGHTS[a.r][a.c]);

            if (maximizingPlayer) {
                let maxEval = -Infinity;
                for (const m of moves) {
                    const nextBoard = simulateMove(b, m.r, m.c, activePlayer, m.flips);
                    const ev = alphaBeta(nextBoard, depth - 1, alpha, beta, false, rootPlayer);
                    if (ev > maxEval) maxEval = ev;
                    if (ev > alpha) alpha = ev;
                    if (beta <= alpha) break; // βカット
                }
                return maxEval;
            } else {
                let minEval = Infinity;
                for (const m of moves) {
                    const nextBoard = simulateMove(b, m.r, m.c, activePlayer, m.flips);
                    const ev = alphaBeta(nextBoard, depth - 1, alpha, beta, true, rootPlayer);
                    if (ev < minEval) minEval = ev;
                    if (ev < beta) beta = ev;
                    if (beta <= alpha) break; // αカット
                }
                return minEval;
            }
        }

        function evaluatePosition(b, sideToMove, rootPlayer) {
            return alphaBeta(
                b,
                SCORE_SEARCH_DEPTH,
                -Infinity,
                Infinity,
                sideToMove === rootPlayer,
                rootPlayer
            );
        }

        function compressScoreChange(change) {
            const magnitude = Math.abs(change);
            const compressed = magnitude <= 200
                ? magnitude
                : 200 + Math.floor(Math.sqrt(magnitude - 200));
            return Math.sign(change) * compressed;
        }

        function chooseAiMove(moves) {
            if (aiDifficulty === 'easy') {
                const ranked = moves.map(move => ({
                    move,
                    score: evaluateBoard(
                        simulateMove(board, move.r, move.c, currentPlayer, move.flips),
                        currentPlayer
                    )
                }));
                const bestScore = Math.max(...ranked.map(item => item.score));
                const bestMoves = ranked.filter(item => item.score === bestScore);
                return bestMoves[Math.floor(Math.random() * bestMoves.length)].move;
            }

            const depth = AI_SEARCH_DEPTH[aiDifficulty];
            const ranked = moves.map(move => ({
                move,
                score: alphaBeta(
                    simulateMove(board, move.r, move.c, currentPlayer, move.flips),
                    depth - 1,
                    -Infinity,
                    Infinity,
                    false,
                    currentPlayer
                )
            })).sort((a, b) => b.score - a.score);

            if (aiDifficulty === 'normal') {
                const upperHalf = ranked.slice(0, Math.ceil(ranked.length / 2));
                return upperHalf[Math.floor(Math.random() * upperHalf.length)].move;
            }
            return ranked[0].move;
        }

        /**
         * 盤面とUIの全体更新
         */
        function updateGameState(flippedCoords = []) {
            const [displayBlackScore, displayWhiteScore] = getDisplayScores(blackScore, whiteScore);
            scoreBlackEl.textContent = displayBlackScore.toFixed(0);
            scoreWhiteEl.textContent = displayWhiteScore.toFixed(0);

            const validMoves = getValidMoves(board, currentPlayer);
            if (validMoves.length === 0) {
                const opponentMoves = getValidMoves(board, -currentPlayer);
                if (opponentMoves.length === 0) {
                    isGameOver = true;
                    updateScreenMode();
                    currentEvaluations = [];
                    renderBoard(flippedCoords);
                    updateTurnIndicators();
                    const playerScore = playerColor === BLACK ? blackScore : whiteScore;
                    const aiScore = playerColor === BLACK ? whiteScore : blackScore;
                    const scoreDifference = playerScore - aiScore;
                    const resultText = scoreDifference > 1e-9
                        ? '終局！プレイヤーの勝ち'
                        : scoreDifference < -1e-9
                            ? '終局！AIの勝ち'
                            : '終局！引き分け';
                    statusBanner.textContent = resultText;
                    statusBanner.dataset.state = 'gameover';
                    showToast(resultText, 4000);
                    return;
                } else {
                    const passPlayerName = currentPlayer === BLACK ? '黒' : '白';
                    showToast(`${passPlayerName}は置ける場所がないためパスします`);
                    currentPlayer = -currentPlayer;
                    updateGameState(flippedCoords);
                    return;
                }
            }

            currentEvaluations = validMoves;
            updateTurnIndicators();
            renderBoard(flippedCoords);
            if (currentPlayer !== playerColor) {
                clearTimeout(aiMoveTimeout);
                aiMoveTimeout = setTimeout(performAiMove, 250);
            }
        }

        function getDisplayScores(black, white) {
            if (black < 0 && white < 0) return [-white, -black];
            if (black < 0) return [0, white - black];
            if (white < 0) return [black - white, 0];
            return [black, white];
        }

        /**
         * 手番表示とボタン状態の更新
         */
        function updateTurnIndicators() {
            btnUndo.disabled = history.length === 0;
            labelBlack.textContent = `${playerColor === BLACK ? 'You' : 'AI'}`;
            labelWhite.textContent = `${playerColor === WHITE ? 'You' : 'AI'}`;

            if (isGameOver) {
                cardBlack.dataset.state = 'gameover';
                cardWhite.dataset.state = 'gameover';
                return;
            }

            if (currentPlayer === BLACK) {
                statusBanner.textContent = `黒の番です（${currentPlayer === playerColor ? 'プレイヤー' : 'AI'}）`;
                statusBanner.dataset.state = 'black';
                cardBlack.dataset.state = 'active-black';
                cardWhite.dataset.state = 'inactive';
            } else {
                statusBanner.textContent = `白の番です（${currentPlayer === playerColor ? 'プレイヤー' : 'AI'}）`;
                statusBanner.dataset.state = 'white';
                cardWhite.dataset.state = 'active-white';
                cardBlack.dataset.state = 'inactive';
            }
        }

        /**
         * 盤面DOMの描画（石、合法手、スコア、重み）
         */
        function renderBoard(flippedCoords = []) {
            const flipSet = new Set(flippedCoords.map(([r, c]) => `${r},${c}`));

            const evalMap = new Map();
            currentEvaluations.forEach(item => {
                evalMap.set(`${item.r},${item.c}`, item);
            });

            const cells = boardEl.children;
            for (let r = 0; r < 8; r++) {
                for (let c = 0; c < 8; c++) {
                    const idx = r * 8 + c;
                    const cell = cells[idx];
                    const key = `${r},${c}`;
                    const val = board[r][c];

                    cell.classList.remove('valid-move', 'best-move');
                    cell.innerHTML = '';

                    if (val !== EMPTY) {
                        const disc = document.createElement('div');
                        disc.className = `disc ${val === BLACK ? 'black' : 'white'}`;
                        if (lastMove && lastMove.r === r && lastMove.c === c) {
                            disc.classList.add('last-move');
                        }
                        if (flipSet.has(key)) {
                            disc.classList.add('flipping');
                            requestAnimationFrame(() => {
                                requestAnimationFrame(() => {
                                    disc.classList.remove('flipping');
                                });
                            });
                        }
                        if (isGameOver && moveScores[r][c] !== null) {
                            const scoreLabel = document.createElement('span');
                            const moveScore = moveScores[r][c];
                            scoreLabel.className = `move-score-label ${moveOwners[r][c] === BLACK ? 'black' : 'white'}`;
                            scoreLabel.textContent = `${moveScore >= 0 ? '+' : ''}${moveScore.toFixed(0)}`;
                            disc.appendChild(scoreLabel);
                        }
                        cell.appendChild(disc);
                    } else if (!isGameOver && evalMap.has(key)) {
                        cell.classList.add('valid-move');
                        const indicator = document.createElement('div');
                        indicator.className = 'valid-indicator';
                        const dot = document.createElement('div');
                        dot.className = 'valid-dot';
                        indicator.appendChild(dot);
                        cell.appendChild(indicator);
                    }
                }
            }
        }

        /**
         * マスをクリックした際の着手処理
         */
        function handleCellClick(r, c) {
            if (isGameOver || currentPlayer !== playerColor) return;
            const flips = getFlippableDiscs(board, r, c, currentPlayer);
            if (flips.length === 0) return;

            executeMove(r, c, flips);
        }

        /**
         * 着手評価の変動を累積し、履歴保存と手番交代を行う
         */
        function executeMove(r, c, flips) {
            const mover = currentPlayer;
            const scoreBefore = evaluatePosition(board, mover, mover);
            const nextBoard = simulateMove(board, r, c, mover, flips);
            const scoreAfter = evaluatePosition(nextBoard, -mover, mover);
            const delta = compressScoreChange(scoreAfter - scoreBefore);
            const emptyCount = nextBoard.flat().filter(cell => cell === EMPTY).length;
            const dsi = delta>=0 ? 1 : -1;
            const weightedDelta = dsi * (Math.abs(delta)**(1+emptyCount/40));

            history.push({
                board: board.map(row => [...row]),
                currentPlayer: currentPlayer,
                lastMove: lastMove ? { ...lastMove } : null,
                blackScore: blackScore,
                whiteScore: whiteScore,
                moveScores: moveScores.map(row => [...row]),
                moveOwners: moveOwners.map(row => [...row])
            });

            board = nextBoard;
            if (mover === BLACK) blackScore += weightedDelta;
            else whiteScore += weightedDelta;
            moveScores[r][c] = weightedDelta;
            moveOwners[r][c] = mover;
            lastMove = { r, c };
            currentPlayer = -mover;
            updateGameState(flips);
        }

        function performAiMove() {
            if (isGameOver || currentPlayer === playerColor) return;
            const moves = getValidMoves(board, currentPlayer);
            if (moves.length === 0) {
                updateGameState();
                return;
            }
            const move = chooseAiMove(moves);
            executeMove(move.r, move.c, move.flips);
        }

        // --- イベントリスナー設定 ---

        btnNewGame.addEventListener('click', () => {
            initGame();
            showToast('新しい対局を開始しました');
        });

        btnRetry.addEventListener('click', initGame);

        btnHome.addEventListener('click', () => {
            clearTimeout(aiMoveTimeout);
            isGameStarted = false;
            updateScreenMode();
        });

        // 1手戻す（Undo）
        btnUndo.addEventListener('click', () => {
            if (history.length === 0) return;
            const prev = history.pop();
            board = prev.board;
            currentPlayer = prev.currentPlayer;
            lastMove = prev.lastMove;
            blackScore = prev.blackScore;
            whiteScore = prev.whiteScore;
            moveScores = prev.moveScores
                ? prev.moveScores.map(row => [...row])
                : Array.from({ length: 8 }, () => Array(8).fill(null));
            moveOwners = prev.moveOwners
                ? prev.moveOwners.map(row => [...row])
                : Array.from({ length: 8 }, () => Array(8).fill(null));
            isGameOver = false;
            clearTimeout(aiMoveTimeout);
            updateGameState();
        });

        // リセット
        btnReset.addEventListener('click', () => {
            initGame();
            showToast('盤面をリセットしました');
        });

        // 起動時は対戦設定のみを表示
        window.addEventListener('DOMContentLoaded', updateScreenMode);