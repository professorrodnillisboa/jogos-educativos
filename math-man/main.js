/**
 * Math-Man: O Labirinto das Potências
 * Ciência Maker
 */

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('val-score');
const livesEl = document.getElementById('val-lives');
const mathModal = document.getElementById('math-modal');
const mathQuestionEl = document.getElementById('math-question');
const mathAnswerEl = document.getElementById('math-answer');
const mathBtn = document.getElementById('math-submit');
const overlay = document.getElementById('overlay');
const victoryScreen = document.getElementById('victory-screen');
const victoryBtn = document.getElementById('victory-btn');
const startBtn = document.getElementById('start-btn');

// --- Configurações ---
const TILE_SIZE = 30;
const MAZE = [
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
    [1,2,2,2,2,2,2,2,2,1,2,2,2,2,2,2,2,2,1],
    [1,3,1,1,2,1,1,1,2,1,2,1,1,1,2,1,1,3,1],
    [1,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,1],
    [1,2,1,1,2,1,2,1,1,1,1,1,2,1,2,1,1,2,1],
    [1,2,2,2,2,1,2,2,2,1,2,2,2,1,2,2,2,2,1],
    [1,1,1,1,2,1,1,1,0,1,0,1,1,1,2,1,1,1,1],
    [0,0,0,1,2,1,0,0,0,0,0,0,0,1,2,1,0,0,0],
    [1,1,1,1,2,1,0,1,1,0,1,1,0,1,2,1,1,1,1],
    [0,0,0,0,2,0,0,1,0,0,0,1,0,0,2,0,0,0,0],
    [1,1,1,1,2,1,0,1,1,1,1,1,0,1,2,1,1,1,1],
    [0,0,0,1,2,1,0,0,0,0,0,0,0,1,2,1,0,0,0],
    [1,1,1,1,2,1,0,1,1,1,1,1,0,1,2,1,1,1,1],
    [1,2,2,2,2,2,2,2,2,1,2,2,2,2,2,2,2,2,1],
    [1,3,1,1,2,1,1,1,2,1,2,1,1,1,2,1,1,3,1],
    [1,2,2,1,2,2,2,2,2,0,2,2,2,2,2,1,2,2,1],
    [1,1,2,1,2,1,2,1,1,1,1,1,2,1,2,1,2,1,1],
    [1,2,2,2,2,1,2,2,2,1,2,2,2,1,2,2,2,2,1],
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
];

// 0: Vazio, 1: Parede, 2: Ponto, 3: Pérola

let state = {
    isPlaying: false,
    score: 0,
    lives: 3,
    powerMode: 0,
    player: { x: 9, y: 15, dir: {x:0, y:0}, nextDir: {x:0, y:0} },
    ghosts: [
        { x: 9, y: 9, color: '#f43f5e', dir: {x:1, y:0} },
        { x: 8, y: 9, color: '#ffb8ff', dir: {x:-1, y:0} },
        { x: 10, y: 9, color: '#00ffff', dir: {x:0, y:1} }
    ],
    map: [],
    question: { answer: 0 }
};

canvas.width = MAZE[0].length * TILE_SIZE;
canvas.height = MAZE.length * TILE_SIZE;

let loopStarted = false;

// --- Inicialização ---
function init() {
    state.map = JSON.parse(JSON.stringify(MAZE));
    updateLivesUI();
    // draw() removido para evitar loops duplos; o startBtn cuida de iniciar o ciclo.
}

function updateLivesUI() {
    livesEl.innerText = "❤".repeat(state.lives);
}

// --- Funções Matemáticas ---
function generateQuestion() {
    const a = Math.floor(Math.random() * 5) + 2; 
    const n = Math.floor(Math.random() * 5) + 1;
    const m = Math.floor(Math.random() * 5) + 1;
    const p = Math.floor(Math.random() * 4) + 1;
    const q = Math.floor(Math.random() * 4) + 1;

    // Expressão: (a^n * a^m) / (a^p * a^q)
    const result = (n + m) - (p + q);
    mathQuestionEl.innerHTML = `a<sup>${n}</sup> · a<sup>${m}</sup> / (a<sup>${p}</sup> · a<sup>${q}</sup>)`;
    state.question = { answer: result };
    
    mathAnswerEl.value = '';
    mathModal.classList.remove('hidden');
    mathAnswerEl.focus();
}

function submitMath() {
    const ans = parseInt(mathAnswerEl.value);
    if (ans === state.question.answer) {
        state.powerMode = 600; // ~10 seconds at 60fps
        mathModal.classList.add('hidden');
    } else {
        // Feedback erro rápido
        document.getElementById('math-feedback').innerText = "CALCULO INCORRETO!";
        document.getElementById('math-feedback').style.color = "#f43f5e";
        setTimeout(() => {
            mathModal.classList.add('hidden');
            document.getElementById('math-feedback').innerText = "";
        }, 1000);
    }
}

mathBtn.onclick = submitMath;
mathAnswerEl.onkeyup = (e) => { if (e.key === 'Enter') submitMath(); };

// --- Lógica do Jogo ---
function update() {
    if (!state.isPlaying || !mathModal.classList.contains('hidden')) return;

    if (state.powerMode > 0) state.powerMode--;

    // Mover Player
    const p = state.player;
    if (canMove(p.x, p.y, p.nextDir)) p.dir = p.nextDir;

    if (canMove(p.x, p.y, p.dir)) {
        p.x += p.dir.x * 0.1;
        p.y += p.dir.y * 0.1;
        if (p.dir.x !== 0) p.y = Math.round(p.y);
        if (p.dir.y !== 0) p.x = Math.round(p.x);
    }

    if (p.x < 0) p.x = MAZE[0].length - 1;
    if (p.x > MAZE[0].length - 1) p.x = 0;

    const tx = Math.round(p.x);
    const ty = Math.round(p.y);
    if (state.map[ty][tx] === 2) {
        state.map[ty][tx] = 0;
        state.score += 10;
        scoreEl.innerText = state.score.toString().padStart(4, '0');
        checkVictory();
    } else if (state.map[ty][tx] === 3) {
        state.map[ty][tx] = 0;
        generateQuestion();
    }

    // Mover Ghosts
    state.ghosts.forEach(g => {
        const isAtCenter = Math.abs(g.x - Math.round(g.x)) < 0.1 && Math.abs(g.y - Math.round(g.y)) < 0.1;
        
        // Se bater ou estiver no centro, tenta mudar
        if (!canMove(g.x, g.y, g.dir) || (isAtCenter && Math.random() < 0.2)) {
            const dirs = [{x:1, y:0}, {x:-1, y:0}, {x:0, y:1}, {x:0, y:-1}];
            const valid = dirs.filter(d => canMove(g.x, g.y, d));
            if (valid.length > 0) {
                // Prioriza não voltar
                const noReverse = valid.filter(d => d.x !== -g.dir.x || d.y !== -g.dir.y);
                const final = noReverse.length > 0 ? noReverse : valid;
                g.dir = final[Math.floor(Math.random() * final.length)];
                g.x = Math.round(g.x);
                g.y = Math.round(g.y);
            }
        }

        if (canMove(g.x, g.y, g.dir)) {
            g.x += g.dir.x * 0.08;
            g.y += g.dir.y * 0.08;
            if (g.dir.x !== 0) g.y = Math.round(g.y);
            if (g.dir.y !== 0) g.x = Math.round(g.x);
        } else {
            // Fallback total para não ficar parado
            g.x = Math.round(g.x); g.y = Math.round(g.y);
        }
        
        // Collision with player
        const dist = Math.sqrt(Math.pow(g.x - p.x, 2) + Math.pow(g.y - p.y, 2));
        if (dist < 0.6) {
            if (state.powerMode > 0) {
                // Ghost dies
                g.x = 9; g.y = 9;
                state.score += 200;
            } else {
                // Player dies
                respawn();
            }
        }
    });
}

function canMove(x, y, dir) {
    const nextX = Math.round(x + dir.x);
    const nextY = Math.round(y + dir.y);
    if (nextY < 0 || nextY >= MAZE.length) return true; // tunnels
    return MAZE[nextY][nextX] !== 1;
}

function respawn() {
    state.lives--;
    updateLivesUI();
    if (state.lives <= 0) {
        gameOver();
    } else {
        state.player = { x: 9, y: 15, dir: {x:0, y:0}, nextDir: {x:0, y:0} };
        state.ghosts = [
            { x: 9, y: 9, color: '#f43f5e', dir: {x:1, y:0} },
            { x: 8, y: 9, color: '#ffb8ff', dir: {x:-1, y:0} },
            { x: 10, y: 9, color: '#00ffff', dir: {x:0, y:1} }
        ];
    }
}

function draw() {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Labirinto
    state.map.forEach((row, y) => {
        row.forEach((cell, x) => {
            if (cell === 1) {
                ctx.fillStyle = '#0ea5e9';
                ctx.shadowBlur = 5; ctx.shadowColor = '#0ea5e9';
                ctx.fillRect(x * TILE_SIZE + 2, y * TILE_SIZE + 2, TILE_SIZE - 4, TILE_SIZE - 4);
                ctx.shadowBlur = 0;
            } else if (cell === 2) {
                ctx.fillStyle = '#fff';
                ctx.fillRect(x * TILE_SIZE + TILE_SIZE/2 - 2, y * TILE_SIZE + TILE_SIZE/2 - 2, 4, 4);
            } else if (cell === 3) {
                ctx.fillStyle = '#fce38a';
                ctx.shadowBlur = 10; ctx.shadowColor = '#fce38a';
                ctx.beginPath();
                ctx.arc(x * TILE_SIZE + TILE_SIZE/2, y * TILE_SIZE + TILE_SIZE/2, 6, 0, Math.PI*2);
                ctx.fill();
                ctx.shadowBlur = 0;
            }
        });
    });

    // Player (Math-Man)
    const px = state.player.x * TILE_SIZE + TILE_SIZE/2;
    const py = state.player.y * TILE_SIZE + TILE_SIZE/2;
    ctx.save();
    ctx.translate(px, py);
    
    // Calcular rotação baseado na direção
    let angle = 0;
    if (state.player.dir.x === 1) angle = 0;
    else if (state.player.dir.x === -1) angle = Math.PI;
    else if (state.player.dir.y === 1) angle = Math.PI / 2;
    else if (state.player.dir.y === -1) angle = -Math.PI / 2;
    ctx.rotate(angle);

    ctx.fillStyle = '#f8fb02';
    ctx.shadowBlur = 15; ctx.shadowColor = '#f8fb02';
    ctx.beginPath();
    // Boca abrindo e fechando sutilmente baseada no tempo
    const mouthSize = Math.sin(Date.now() * 0.01) * 0.1 + 0.15;
    ctx.arc(0, 0, TILE_SIZE/2 - 2, mouthSize * Math.PI, (2 - mouthSize) * Math.PI);
    ctx.lineTo(0, 0);
    ctx.fill();
    ctx.restore();

    // Ghosts
    state.ghosts.forEach(g => {
        const gx = g.x * TILE_SIZE + TILE_SIZE/2;
        const gy = g.y * TILE_SIZE + TILE_SIZE/2;
        ctx.fillStyle = state.powerMode > 0 ? '#3b82f6' : g.color;
        ctx.shadowBlur = 10; ctx.shadowColor = ctx.fillStyle;
        ctx.beginPath();
        ctx.arc(gx, gy, TILE_SIZE/2 - 2, Math.PI, 0);
        ctx.lineTo(gx + TILE_SIZE/2 - 2, gy + TILE_SIZE/2 - 2);
        ctx.lineTo(gx - TILE_SIZE/2 + 2, gy + TILE_SIZE/2 - 2);
        ctx.fill();
    });

    if (state.isPlaying) {
        update();
    }
    this.animationId = requestAnimationFrame(draw);
}

function checkVictory() {
    let dots = 0;
    state.map.forEach(row => row.forEach(cell => {
        if (cell === 2 || cell === 3) dots++;
    }));
    if (dots === 0) {
        state.isPlaying = false;
        victoryScreen.classList.remove('hidden');
    }
}

function gameOver() {
    state.isPlaying = false;
    overlay.classList.remove('hidden');
    document.querySelector('.neon-text').innerText = "FIM DE JOGO";
}

// Inputs
window.addEventListener('keydown', e => {
    if (e.key === 'ArrowUp') state.player.nextDir = {x:0, y:-1};
    if (e.key === 'ArrowDown') state.player.nextDir = {x:0, y:1};
    if (e.key === 'ArrowLeft') state.player.nextDir = {x:-1, y:0};
    if (e.key === 'ArrowRight') state.player.nextDir = {x:1, y:0};
});

startBtn.onclick = () => {
    state.isPlaying = true;
    state.score = 0;
    state.lives = 3;
    state.map = JSON.parse(JSON.stringify(MAZE));
    state.player = { x: 9, y: 15, dir: {x:0, y:0}, nextDir: {x:0, y:0} };
    state.ghosts = [
        { x: 9, y: 9, color: '#f43f5e', dir: {x:1, y:0} },
        { x: 8, y: 9, color: '#ffb8ff', dir: {x:-1, y:0} },
        { x: 10, y: 9, color: '#00ffff', dir: {x:0, y:1} }
    ];
    overlay.classList.add('hidden');
    victoryScreen.classList.add('hidden');
    scoreEl.innerText = "0000";
    updateLivesUI();
    
    if (!loopStarted) {
        loopStarted = true;
        draw();
    }
};

victoryBtn.onclick = () => {
    startBtn.onclick();
};

init();
