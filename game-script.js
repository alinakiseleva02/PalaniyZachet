let board = [];
let mines = [];
let revealed = [];
let flagged = [];
let gameActive = true;
let timer = 0;
let timerInterval = null;
let moves = 0;
let currentDifficulty = 'easy';
let currentRows = 9;
let currentCols = 9;
let currentMines = 10;

const currentUser = window.checkSession();
if (currentUser) {
    document.getElementById('current-user').textContent = currentUser;
} else if (window.location.pathname.includes('game.html')) {
    window.location.href = 'index.html';
}

document.getElementById('logout-btn').addEventListener('click', () => window.logout());

// Настройка сложности
const difficultyMap = {
    easy: { mines: 10 },
    medium: { mines: 40 },
    hard: { mines: 99 }
};

document.getElementById('difficulty').addEventListener('change', (e) => {
    currentDifficulty = e.target.value;
    currentMines = difficultyMap[currentDifficulty].mines;
    document.getElementById('mine-count').textContent = currentMines;
    startNewGame();
});

document.getElementById('apply-size-btn').addEventListener('click', () => {
    let rows = parseInt(document.getElementById('rows').value);
    let cols = parseInt(document.getElementById('cols').value);
    rows = Math.min(30, Math.max(5, rows));
    cols = Math.min(30, Math.max(5, cols));
    currentRows = rows;
    currentCols = cols;
    const maxMines = Math.floor(rows * cols * 0.8);
    currentMines = Math.min(currentMines, maxMines);
    document.getElementById('mine-count').textContent = currentMines;
    startNewGame();
});

document.getElementById('new-game-btn').addEventListener('click', () => startNewGame());

function startNewGame() {
    stopTimer();
    timer = 0;
    moves = 0;
    gameActive = true;
    document.getElementById('timer').textContent = timer;
    document.getElementById('moves').textContent = moves;
    
    initBoard();
    placeMines();
    calculateNumbers();
    renderBoard();
    startTimer();
}

function initBoard() {
    board = Array(currentRows).fill().map(() => Array(currentCols).fill(0));
    revealed = Array(currentRows).fill().map(() => Array(currentCols).fill(false));
    flagged = Array(currentRows).fill().map(() => Array(currentCols).fill(false));
    mines = Array(currentRows).fill().map(() => Array(currentCols).fill(false));
}

function placeMines() {
    let minesPlaced = 0;
    while (minesPlaced < currentMines) {
        const row = Math.floor(Math.random() * currentRows);
        const col = Math.floor(Math.random() * currentCols);
        if (!mines[row][col]) {
            mines[row][col] = true;
            minesPlaced++;
        }
    }
}

function calculateNumbers() {
    for (let i = 0; i < currentRows; i++) {
        for (let j = 0; j < currentCols; j++) {
            if (mines[i][j]) {
                board[i][j] = -1;
                continue;
            }
            let count = 0;
            for (let di = -1; di <= 1; di++) {
                for (let dj = -1; dj <= 1; dj++) {
                    const ni = i + di, nj = j + dj;
                    if (ni >= 0 && ni < currentRows && nj >= 0 && nj < currentCols && mines[ni][nj]) {
                        count++;
                    }
                }
            }
            board[i][j] = count;
        }
    }
}

function renderBoard() {
    const boardElement = document.getElementById('board');
    boardElement.style.gridTemplateColumns = `repeat(${currentCols}, 35px)`;
    boardElement.innerHTML = '';
    
    for (let i = 0; i < currentRows; i++) {
        for (let j = 0; j < currentCols; j++) {
            const cell = document.createElement('div');
            cell.className = 'cell';
            if (revealed[i][j]) {
                cell.classList.add('revealed');
                if (mines[i][j]) {
                    cell.classList.add('mine');
                    cell.textContent = '💣';
                } else if (board[i][j] > 0) {
                    cell.textContent = board[i][j];
                    cell.setAttribute('data-value', board[i][j]);
                } else {
                    cell.textContent = '';
                }
            } else if (flagged[i][j]) {
                cell.classList.add('flagged');
                cell.textContent = '🚩';
            } else {
                cell.textContent = '';
            }
            
            cell.addEventListener('click', (function(r, c) {
                return function() { handleCellClick(r, c); };
            })(i, j));
            
            cell.addEventListener('contextmenu', (function(r, c) {
                return function(e) {
                    e.preventDefault();
                    handleCellRightClick(r, c);
                };
            })(i, j));
            
            boardElement.appendChild(cell);
        }
    }
}

function handleCellClick(row, col) {
    if (!gameActive) return;
    if (flagged[row][col]) return;
    if (revealed[row][col]) return;
    
    moves++;
    document.getElementById('moves').textContent = moves;
    
    if (mines[row][col]) {
        revealAllMines();
        gameActive = false;
        stopTimer();
        alert('💥 Вы подорвались! Игра окончена.');
        return;
    }
    
    revealCell(row, col);
    renderBoard();
    
    if (checkWin()) {
        gameActive = false;
        stopTimer();
        alert(`🎉 Победа! Ходов: ${moves}, Время: ${timer} сек`);
        window.saveScore(currentUser, currentDifficulty, moves, timer);
        updateLeaderboard();
    }
}

function revealCell(row, col) {
    if (row < 0 || row >= currentRows || col < 0 || col >= currentCols) return;
    if (revealed[row][col]) return;
    if (flagged[row][col]) return;
    
    revealed[row][col] = true;
    
    if (board[row][col] === 0) {
        for (let di = -1; di <= 1; di++) {
            for (let dj = -1; dj <= 1; dj++) {
                revealCell(row + di, col + dj);
            }
        }
    }
}

function handleCellRightClick(row, col) {
    if (!gameActive) return;
    if (revealed[row][col]) return;
    
    flagged[row][col] = !flagged[row][col];
    renderBoard();
}

function revealAllMines() {
    for (let i = 0; i < currentRows; i++) {
        for (let j = 0; j < currentCols; j++) {
            if (mines[i][j]) {
                revealed[i][j] = true;
            }
        }
    }
    renderBoard();
}

function checkWin() {
    for (let i = 0; i < currentRows; i++) {
        for (let j = 0; j < currentCols; j++) {
            if (!mines[i][j] && !revealed[i][j]) {
                return false;
            }
        }
    }
    return true;
}

function startTimer() {
    if (timerInterval) clearInterval(timerInterval);
    timerInterval = setInterval(() => {
        if (gameActive) {
            timer++;
            document.getElementById('timer').textContent = timer;
        }
    }, 1000);
}

function stopTimer() {
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
}

function updateLeaderboard() {
    const difficulty = currentDifficulty;
    const scores = window.getLeaderboard(difficulty);
    const tbody = document.getElementById('leaderboard-body');
    tbody.innerHTML = '';
    scores.slice(0, 10).forEach((score, idx) => {
        const row = tbody.insertRow();
        row.insertCell(0).textContent = idx + 1;
        row.insertCell(1).textContent = score.username;
        row.insertCell(2).textContent = score.moves;
        row.insertCell(3).textContent = score.time;
    });
}

// Переключение таблицы лидеров
document.querySelectorAll('.lb-tab').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.lb-tab').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const difficulty = btn.dataset.lb;
        const scores = window.getLeaderboard(difficulty);
        const tbody = document.getElementById('leaderboard-body');
        tbody.innerHTML = '';
        scores.slice(0, 10).forEach((score, idx) => {
            const row = tbody.insertRow();
            row.insertCell(0).textContent = idx + 1;
            row.insertCell(1).textContent = score.username;
            row.insertCell(2).textContent = score.moves;
            row.insertCell(3).textContent = score.time;
        });
    });
});

// Инициализация игры
startNewGame();
updateLeaderboard();