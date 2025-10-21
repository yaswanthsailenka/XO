const rulesBtn = document.getElementById('rules-btn');
const rulesModal = document.getElementById('rules-modal');
const closeBtn = rulesModal.querySelector('.close-btn');

const modeSelection = document.getElementById('mode-selection');
const gameContainer = document.getElementById('game-container');
const playFriendBtn = document.getElementById('play-friend-btn');
const playComputerBtn = document.getElementById('play-computer-btn');

const board = document.getElementById('board');
const statusDisplay = document.getElementById('status');
const mainMenuBtn = document.getElementById('main-menu-btn');
const winnerMessage = document.getElementById('winner-message');
const winnerText = document.getElementById('winner-text');
const newGameBtn = document.getElementById('new-game-btn');

let gameMode = 'friend';
let currentPlayer = 'X';
let gameState = Array(9).fill(null);
let moves = { 'X': [], 'O': [] };
let isGameActive = true;

const winningConditions = [ [0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6] ];

rulesBtn.addEventListener('click', () => rulesModal.classList.add('show'));
closeBtn.addEventListener('click', () => rulesModal.classList.remove('show'));
window.addEventListener('click', (event) => {
    if (event.target == rulesModal) rulesModal.classList.remove('show');
});

function startGame(mode) {
    gameMode = mode;
    modeSelection.style.display = 'none';
    gameContainer.style.display = 'flex';
    restartGame();
}

playFriendBtn.addEventListener('click', () => startGame('friend'));
playComputerBtn.addEventListener('click', () => startGame('computer'));

for (let i = 0; i < 9; i++) {
    const cell = document.createElement('div');
    cell.classList.add('cell');
    cell.dataset.index = i;
    cell.addEventListener('click', handleCellClick);
    board.appendChild(cell);
}
const cells = document.querySelectorAll('.cell');

function handleCellClick(e) {
    if (gameMode === 'computer' && currentPlayer === 'O' && isGameActive) return;

    const clickedCell = e.currentTarget;
    const clickedCellIndex = parseInt(clickedCell.dataset.index);

    if (!isValidMove(clickedCellIndex, currentPlayer) || !isGameActive) return;

    placePiece(clickedCellIndex);
    
    if (checkWinner()) {
        endGame(false);
    } else {
        changePlayer();
    }
}

function placePiece(index) {
    const cell = document.querySelector(`.cell[data-index='${index}']`);
    if (!cell) return;

    if (moves[currentPlayer].length >= 3) {
        const oldestMoveIndex = moves[currentPlayer].shift();
        gameState[oldestMoveIndex] = null;
        const oldestCell = document.querySelector(`.cell[data-index='${oldestMoveIndex}']`);
        oldestCell.innerHTML = '';
        oldestCell.classList.remove('x', 'o', 'deleting');
    }
    
    gameState[index] = currentPlayer;
    const cellContent = document.createElement('div');
    cellContent.classList.add('cell-content');
    cellContent.textContent = currentPlayer;
    cell.innerHTML = '';
    cell.appendChild(cellContent);
    cell.classList.add(currentPlayer.toLowerCase());
    moves[currentPlayer].push(index);

    updateDeletingPiece();
}

function updateDeletingPiece() {
    document.querySelectorAll('.deleting').forEach(c => c.classList.remove('deleting'));
    ['X', 'O'].forEach(player => {
        if(moves[player].length === 3) {
            const oldestMove = moves[player][0];
            document.querySelector(`.cell[data-index='${oldestMove}']`).classList.add('deleting');
        }
    });
}

function changePlayer() {
    currentPlayer = currentPlayer === 'X' ? 'O' : 'X';
    const playerText = (gameMode === 'computer' && currentPlayer === 'O') ? "Computer's turn..." : `Player ${currentPlayer}'s turn`;
    statusDisplay.textContent = playerText;
    
    const color = currentPlayer === 'X' ? 'var(--player-x-color)' : 'var(--player-o-color)';
    const glow = currentPlayer === 'X' ? 'var(--glow-x)' : 'var(--glow-o)';
    statusDisplay.style.color = color;
    statusDisplay.style.textShadow = glow;

    if (gameMode === 'computer' && currentPlayer === 'O' && isGameActive) {
        setTimeout(computerMove, 1000);
    }
}

function computerMove() {
    if (!isGameActive) return;

    let bestMove = -1;
    
    // AI Logic: Prioritize winning, then blocking, then a strategic move
    // 1. Find winning move for AI (O)
    for (let i = 0; i < 9; i++) {
        if (isValidMove(i, 'O')) {
            gameState[i] = 'O';
            if (checkWinnerWithState(gameState)) { bestMove = i; }
            gameState[i] = null; // backtrack
            if (bestMove !== -1) break;
        }
    }
    
    // 2. Block player's winning move (X)
    if (bestMove === -1) {
        for (let i = 0; i < 9; i++) {
             if (isValidMove(i, 'X')) { // Check from player's perspective
                let tempState = [...gameState];
                if (moves['X'].length >= 3) {
                   const oldestX = moves['X'][0];
                   tempState[oldestX] = null;
                }
                tempState[i] = 'X';
                if (checkWinnerWithState(tempState)) { bestMove = i; }
                if (bestMove !== -1) break;
            }
        }
    }

    // 3. Take center if available
    if (bestMove === -1 && isValidMove(4, 'O')) bestMove = 4;

    // 4. Take any random valid move
    if (bestMove === -1) {
        const availableMoves = [];
        for(let i=0; i<9; i++) { if (isValidMove(i, 'O')) availableMoves.push(i); }
        if (availableMoves.length > 0) bestMove = availableMoves[Math.floor(Math.random() * availableMoves.length)];
    }
    
    if (bestMove !== -1) {
        placePiece(bestMove);
        if (checkWinner()) { endGame(false); } else { changePlayer(); }
    } else {
         // No valid moves, could be a draw scenario in rare cases
        endGame(true);
    }
}

function isValidMove(index, player) {
    if (gameState[index] !== null) return false;
    const opponent = player === 'X' ? 'O' : 'X';
    const opponentDeletingCell = document.querySelector(`.cell.${opponent.toLowerCase()}.deleting`);
    if (opponentDeletingCell && parseInt(opponentDeletingCell.dataset.index) === index) {
        return false;
    }
    return true;
}

function checkWinner() { return checkWinnerWithState(gameState); }

function checkWinnerWithState(state) {
    for (let i = 0; i < winningConditions.length; i++) {
        const [a, b, c] = winningConditions[i];
        if (state[a] && state[a] === state[b] && state[a] === state[c]) { return true; }
    }
    return false;
}

function endGame(draw) {
    isGameActive = false;
    const winnerPlayer = (gameMode === 'computer' && currentPlayer === 'O') ? "COMPUTER" : `PLAYER ${currentPlayer}`;
    winnerText.textContent = draw ? 'SYSTEM STALEMATE' : `${winnerPlayer} WINS!`;
    
    const winnerContent = winnerMessage.querySelector('.winner-content');
    const winnerColor = currentPlayer === 'X' ? 'var(--player-x-color)' : 'var(--player-o-color)';
    const winnerGlow = currentPlayer === 'X' ? 'var(--glow-x)' : 'var(--glow-o)';
    winnerContent.style.borderColor = winnerColor;
    winnerContent.style.boxShadow = winnerGlow;
    
    newGameBtn.className = 'new-game-btn'; // Reset class
    newGameBtn.classList.add(currentPlayer.toLowerCase());
    winnerMessage.classList.add('show');
}

function restartGame() {
    currentPlayer = 'X';
    gameState.fill(null);
    moves = { 'X': [], 'O': [] };
    isGameActive = true;
    statusDisplay.textContent = `Player X's turn`;
    statusDisplay.style.color = 'var(--player-x-color)';
    statusDisplay.style.textShadow = 'var(--glow-x)';
    cells.forEach(cell => {
        cell.innerHTML = '';
        cell.className = 'cell';
    });
    winnerMessage.classList.remove('show');
}

mainMenuBtn.addEventListener('click', () => {
     gameContainer.style.display = 'none';
     modeSelection.style.display = 'flex';
});
newGameBtn.addEventListener('click', restartGame);
