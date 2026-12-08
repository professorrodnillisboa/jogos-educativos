/**
 * Math-Tris: Tetris Matemático
 * Ciência Maker
 */

const canvas = document.getElementById('tetrisCanvas');
const ctx = canvas.getContext('2d');
const nextCanvas = document.getElementById('nextCanvas');
const nextCtx = nextCanvas.getContext('2d');

const scoreEl = document.getElementById('val-score');
const linesEl = document.getElementById('val-lines');
const bestEl = document.getElementById('val-best');

const num1El = document.getElementById('num-1');
const num2El = document.getElementById('num-2');

const overlay = document.getElementById('overlay');
const startBtn = document.getElementById('start-btn');

// --- Configurações do Jogo ---
const COLS = 10;
const ROWS = 20;
const BLOCK_SIZE = 30;

canvas.width = COLS * BLOCK_SIZE;
canvas.height = ROWS * BLOCK_SIZE;

const COLORS = [
    null,
    '#00f0f0', // I
    '#0000f0', // J
    '#f0a000', // L
    '#f0f000', // O
    '#00f000', // S
    '#a000f0', // T
    '#f00000'  // Z
];

const PIECES = [
    null,
    [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]], // I
    [[2, 0, 0], [2, 2, 2], [0, 0, 0]],                         // J
    [[0, 0, 3], [3, 3, 3], [0, 0, 0]],                         // L
    [[4, 4], [4, 4]],                                         // O
    [[0, 5, 5], [5, 5, 0], [0, 0, 0]],                         // S
    [[0, 6, 0], [6, 6, 6], [0, 0, 0]],                         // T
    [[7, 7, 0], [0, 7, 7], [0, 0, 0]]                          // Z
];

// --- Estado do Jogo ---
let board = createMatrix(COLS, ROWS);
let player = {
    pos: { x: 0, y: 0 },
    matrix: null,
    score: 0,
    lines: 0,
    next: null
};

let dropCounter = 0;
let dropInterval = 1000;
let lastTime = 0;
let isPaused = true;
let mathProblem = { a: 0, b: 0, sum: 0, diff: 0 };

// --- Lógica do Tetris ---

function createMatrix(w, h) {
    const matrix = [];
    while (h--) {
        matrix.push(new Array(w).fill(0));
    }
    return matrix;
}

function draw() {
    // Limpar
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Desenhar Grade (Sutil)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= COLS; x++) {
        ctx.beginPath(); ctx.moveTo(x * BLOCK_SIZE, 0); ctx.lineTo(x * BLOCK_SIZE, canvas.height); ctx.stroke();
    }
    for (let y = 0; y <= ROWS; y++) {
        ctx.beginPath(); ctx.moveTo(0, y * BLOCK_SIZE); ctx.lineTo(canvas.width, y * BLOCK_SIZE); ctx.stroke();
    }

    drawMatrix(board, { x: 0, y: 0 }, ctx);
    drawGhost();
    drawMatrix(player.matrix, player.pos, ctx);
}

function drawGhost() {
    const ghostPos = { x: player.pos.x, y: player.pos.y };
    while (!collide(board, { matrix: player.matrix, pos: ghostPos })) {
        ghostPos.y++;
    }
    ghostPos.y--;
    
    ctx.globalAlpha = 0.2;
    drawMatrix(player.matrix, ghostPos, ctx);
    ctx.globalAlpha = 1.0;
}

function drawMatrix(matrix, offset, context) {
    matrix.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value !== 0) {
                const px = (x + offset.x) * BLOCK_SIZE;
                const py = (y + offset.y) * BLOCK_SIZE;
                
                // Block style
                context.fillStyle = COLORS[value];
                context.fillRect(px, py, BLOCK_SIZE, BLOCK_SIZE);
                
                // Highlight
                context.fillStyle = 'rgba(255, 255, 255, 0.3)';
                context.fillRect(px, py, BLOCK_SIZE, 2);
                context.fillRect(px, py, 2, BLOCK_SIZE);
                
                // Shadow
                context.fillStyle = 'rgba(0, 0, 0, 0.3)';
                context.fillRect(px + BLOCK_SIZE - 2, py, 2, BLOCK_SIZE);
                context.fillRect(px, py + BLOCK_SIZE - 2, BLOCK_SIZE, 2);
            }
        });
    });
}

function drawNext() {
    nextCtx.fillStyle = '#1e293b';
    nextCtx.fillRect(0, 0, nextCanvas.width, nextCanvas.height);
    
    // Auto scale and center
    const m = player.next;
    const size = 20; 
    const offset = {
        x: (nextCanvas.width / size - m[0].length) / 2,
        y: (nextCanvas.height / size - m.length) / 2
    };
    
    m.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value !== 0) {
                nextCtx.fillStyle = COLORS[value];
                nextCtx.fillRect((x + offset.x) * size, (y + offset.y) * size, size, size);
            }
        });
    });
}

function collide(board, player) {
    const [m, o] = [player.matrix, player.pos];
    for (let y = 0; y < m.length; ++y) {
        for (let x = 0; x < m[y].length; ++x) {
            if (m[y][x] !== 0 &&
                (board[y + o.y] && board[y + o.y][x + o.x]) !== 0) {
                return true;
            }
        }
    }
    return false;
}

function merge(board, player) {
    player.matrix.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value !== 0) {
                board[y + player.pos.y][x + player.pos.x] = value;
            }
        });
    });
}

function rotatePiece(matrix, dir) {
    for (let y = 0; y < matrix.length; ++y) {
        for (let x = 0; x < y; ++x) {
            [
                matrix[x][y],
                matrix[y][x],
            ] = [
                matrix[y][x],
                matrix[x][y],
            ];
        }
    }
    if (dir > 0) {
        matrix.forEach(row => row.reverse());
    } else {
        matrix.reverse();
    }
}

function playerDrop() {
    player.pos.y++;
    if (collide(board, player)) {
        player.pos.y--;
        merge(board, player);
        playerReset();
        arenaSweep();
        updateScore();
    }
    dropCounter = 0;
}

function playerMove(dir) {
    player.pos.x += dir;
    if (collide(board, player)) {
        player.pos.x -= dir;
    }
}

function playerRotate(dir) {
    const pos = player.pos.x;
    let offset = 1;
    rotatePiece(player.matrix, dir);
    while (collide(board, player)) {
        player.pos.x += offset;
        offset = -(offset + (offset > 0 ? 1 : -1));
        if (offset > player.matrix[0].length) {
            rotatePiece(player.matrix, -dir);
            player.pos.x = pos;
            return;
        }
    }
}

function playerReset() {
    if (!player.next) {
        player.next = PIECES[Math.floor(Math.random() * (PIECES.length - 1)) + 1];
    }
    player.matrix = JSON.parse(JSON.stringify(player.next));
    player.next = PIECES[Math.floor(Math.random() * (PIECES.length - 1)) + 1];
    
    player.pos.y = 0;
    player.pos.x = (board[0].length / 2 | 0) - (player.matrix[0].length / 2 | 0);
    
    if (collide(board, player)) {
        gameOver();
    }
    
    drawNext();
}

function arenaSweep() {
    let rowCount = 1;
    outer: for (let y = board.length - 1; y > 0; --y) {
        for (let x = 0; x < board[y].length; ++x) {
            if (board[y][x] === 0) {
                continue outer;
            }
        }
        const row = board.splice(y, 1)[0].fill(0);
        board.unshift(row);
        ++y;

        player.score += 10;
        player.lines++;
        
        // Acelerar
        if (player.lines % 5 === 0) {
            dropInterval = Math.max(100, dropInterval - 50);
        }
    }
}

function updateScore() {
    scoreEl.innerText = player.score;
    linesEl.innerText = player.lines;
    
    const best = localStorage.getItem('math-tris-best') || 0;
    if (player.score > best) {
        localStorage.setItem('math-tris-best', player.score);
        bestEl.innerText = player.score;
    }
}

let inputBuffer = "";
let solveTimeout = null;

function generateProblem() {
    mathProblem.a = Math.floor(Math.random() * 9) + 1;
    mathProblem.b = Math.floor(Math.random() * 9) + 1;
    mathProblem.sum = mathProblem.a + mathProblem.b;
    mathProblem.diff = mathProblem.a - mathProblem.b;
    
    // Update UI
    num1El.innerText = mathProblem.a;
    num2El.innerText = mathProblem.b;
    
    inputBuffer = "";
    updateBufferUI();
}

function updateBufferUI() {
    const display = document.getElementById('input-buffer');
    const span = display.querySelector('span');
    
    if (inputBuffer === "") {
        span.innerText = "?";
        display.classList.remove('active');
    } else {
        span.innerText = inputBuffer;
        display.classList.add('active');
    }
}

function handleInput(char) {
    if (isPaused) return;

    // Apenas números e sinal de menos
    if (!/[0-9\-]/.test(char)) return;

    clearTimeout(solveTimeout);
    inputBuffer += char;
    updateBufferUI();

    checkSolution();
}

function checkSolution() {
    const res = parseInt(inputBuffer);
    const sumVal = mathProblem.sum;
    const diffVal = mathProblem.diff;

    // Se bater exatamente com um dos alvos
    if (res === sumVal) {
        triggerSuccess(1);
    } else if (res === diffVal) {
        // Ambiguidade: se o buffer é '1' e a soma é '11-18', esperar um pouco
        const isPrefix = (inputBuffer === "1" && sumVal >= 10);
        if (isPrefix) {
            solveTimeout = setTimeout(() => triggerSuccess(-1), 250);
        } else {
            triggerSuccess(-1);
        }
    } else {
        // Checar se o buffer é inválido ou muito longo
        if (inputBuffer.length >= 2 && !inputBuffer.startsWith('-') || inputBuffer.length >= 3) {
             flashBuffer('wrong');
             inputBuffer = "";
             setTimeout(updateBufferUI, 200);
        }
    }
}

function triggerSuccess(dir) {
    playerRotate(dir);
    flashBuffer('success');
    setTimeout(generateProblem, 200);
}

function flashBuffer(type) {
    const display = document.getElementById('input-buffer');
    display.classList.add(type);
    setTimeout(() => {
        display.classList.remove(type);
    }, 200);
}

// Evento de teclado para buffer
document.addEventListener('keypress', event => {
    handleInput(event.key);
});

document.addEventListener('keydown', event => {
    if (event.key === 'Backspace') {
        clearTimeout(solveTimeout);
        inputBuffer = inputBuffer.slice(0, -1);
        updateBufferUI();
    }
});

// --- Loop e Eventos ---

function update(time = 0) {
    if (isPaused) return;

    const deltaTime = time - lastTime;
    lastTime = time;

    dropCounter += deltaTime;
    if (dropCounter > dropInterval) {
        playerDrop();
    }

    draw();
    requestAnimationFrame(update);
}

function gameOver() {
    isPaused = true;
    overlay.classList.remove('hidden');
    document.getElementById('overlay-title').innerText = "Fim de Jogo!";
    document.getElementById('overlay-desc').innerText = `Você marcou ${player.score} pontos e limpou ${player.lines} linhas.`;
    startBtn.innerText = "Tentar Novamente";
}

function start() {
    board.forEach(row => row.fill(0));
    player.score = 0;
    player.lines = 0;
    dropInterval = 1000;
    playerReset();
    updateScore();
    generateProblem();
    
    isPaused = false;
    overlay.style.display = 'none';
    lastTime = performance.now();
    update();
}

// Input de teclado para movimento
document.addEventListener('keydown', event => {
    if (isPaused) return;
    
    // Filtro para evitar que teclas do buffer (como Backspace) ativem o movimento
    if (event.key === 'ArrowLeft') {
        playerMove(-1);
    } else if (event.key === 'ArrowRight') {
        playerMove(1);
    } else if (event.key === 'ArrowDown') {
        playerDrop();
        updateScore();
    } else if (event.key === 'Enter') {
        while (!collide(board, player)) {
            player.pos.y++;
        }
        player.pos.y--; 
        merge(board, player);
        playerReset();
        arenaSweep();
        updateScore();
        dropCounter = 0;
    }
});

startBtn.addEventListener('click', start);

// Iniciar Recorde
bestEl.innerText = localStorage.getItem('math-tris-best') || 0;

// Desenhar primeiro frame estático
draw();
