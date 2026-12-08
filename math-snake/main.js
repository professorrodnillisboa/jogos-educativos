/**
 * Math Snake: Decimais e Potências
 * Ciência Maker
 */

const canvas = document.getElementById('snakeCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('val-score');
const targetValueEl = document.getElementById('target-value');
const overlay = document.getElementById('overlay');
const startBtn = document.getElementById('start-btn');

// --- Configuração ---
const GRID_SIZE = 40;
const TILE_COUNT = 15; // 15x40 = 600px
canvas.width = TILE_COUNT * GRID_SIZE;
canvas.height = TILE_COUNT * GRID_SIZE;

let gameLoop;
let state = {
    isPlaying: false,
    score: 0,
    snake: [{ x: 10, y: 10 }],
    dx: 1, dy: 0,
    apple: { x: 5, y: 5 },
    mathItems: [],
    target: { value: 0.001, text: "0,001", answer: "10^-3" }
};

// --- Inicialização ---
function init() {
    window.addEventListener('keydown', handleKey);
    drawBase();
}

function drawBase() {
    ctx.fillStyle = '#f1f2f6';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Desenhar Grade Sutil
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.05)';
    ctx.lineWidth = 1;
    for(let i=0; i<=TILE_COUNT; i++) {
        ctx.beginPath(); ctx.moveTo(i * GRID_SIZE, 0); ctx.lineTo(i * GRID_SIZE, canvas.height); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, i * GRID_SIZE); ctx.lineTo(canvas.width, i * GRID_SIZE); ctx.stroke();
    }
}

// --- Lógica de Matemática ---
function generateChallenge() {
    const exponents = [-1, -2, -3, -4];
    const bases = [1, 2, 3, 5];
    
    const exp = exponents[Math.floor(Math.random() * exponents.length)];
    const base = bases[Math.floor(Math.random() * bases.length)];
    
    // Calcular valor: base * 10^exp
    const value = base * Math.pow(10, exp);
    const text = value.toLocaleString('pt-BR', { minimumFractionDigits: Math.abs(exp) });
    const answer = base === 1 ? `10^${exp}` : `${base}·10^${exp}`;

    state.target = { value, text, answer };
    targetValueEl.innerText = text;

    spawnMathItems(answer, base, exp);
}

function spawnMathItems(correctAnswer, correctBase, correctExp) {
    state.mathItems = [];
    
    // Adicionar o correto
    state.mathItems.push({
        text: correctAnswer,
        isCorrect: true,
        ...getRandomPos()
    });

    // Adicionar 2 errados
    for(let i=0; i<2; i++) {
        const fakeExp = correctExp - (i + 1);
        const fakeText = correctBase === 1 ? `10^${fakeExp}` : `${correctBase}·10^${fakeExp}`;
        state.mathItems.push({
            text: fakeText,
            isCorrect: false,
            ...getRandomPos()
        });
    }
}

function getRandomPos() {
    return {
        x: Math.floor(Math.random() * TILE_COUNT),
        y: Math.floor(Math.random() * TILE_COUNT)
    };
}

// --- Inputs ---
function handleKey(e) {
    if (!state.isPlaying) return;
    
    const key = e.key;
    if (key === 'ArrowUp' && state.dy === 0) { state.dx = 0; state.dy = -1; }
    if (key === 'ArrowDown' && state.dy === 0) { state.dx = 0; state.dy = 1; }
    if (key === 'ArrowLeft' && state.dx === 0) { state.dx = -1; state.dy = 0; }
    if (key === 'ArrowRight' && state.dx === 0) { state.dx = 1; state.dy = 0; }
}

// --- Loop Principal ---
function update() {
    const head = { x: state.snake[0].x + state.dx, y: state.snake[0].y + state.dy };

    // Atravessar bordas
    head.x = (head.x + TILE_COUNT) % TILE_COUNT;
    head.y = (head.y + TILE_COUNT) % TILE_COUNT;

    // Colisão consigo mesma
    if (state.snake.some(segment => segment.x === head.x && segment.y === head.y)) {
        return gameOver();
    }

    state.snake.unshift(head);

    // Comer Maçã
    if (head.x === state.apple.x && head.y === state.apple.y) {
        state.score += 5;
        scoreEl.innerText = state.score;
        state.apple = getRandomPos();
    } else {
        // Checar se comeu item de matemática
        const mathIdx = state.mathItems.findIndex(item => item.x === head.x && item.y === head.y);
        if (mathIdx !== -1) {
            const item = state.mathItems[mathIdx];
            if (item.isCorrect) {
                // SUCESSO: Encolher 2 quadradinhos
                for(let i=0; i<2; i++) {
                    if (state.snake.length > 2) state.snake.pop();
                }
                state.score += 20;
            } else {
                // ERRO: Crescer exatamente 2 quadradinhos (Penalidade)
                const tail = state.snake[state.snake.length - 1];
                state.snake.push({ ...tail }); 
                state.score = Math.max(0, state.score - 10);
            }
            generateChallenge(); // Sempre troca os valores, acertando ou errando
            scoreEl.innerText = state.score;
        } else {
            // Movimento normal: remove o rabo
            state.snake.pop();
        }
    }
}

function draw() {
    drawBase();

    // --- Desenhar Maçã (Realista) ---
    const ax = state.apple.x * GRID_SIZE + GRID_SIZE/2;
    const ay = state.apple.y * GRID_SIZE + GRID_SIZE/2;
    const r = GRID_SIZE/2 - 4;

    // Sombra projetada
    ctx.shadowBlur = 15; ctx.shadowColor = 'rgba(0,0,0,0.5)';
    
    // Corpo da maçã
    const grad = ctx.createRadialGradient(ax - r/3, ay - r/3, r/10, ax, ay, r);
    grad.addColorStop(0, '#ff7675');
    grad.addColorStop(1, '#d63031');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(ax, ay, r, 0, Math.PI * 2); ctx.fill();

    // Cabinho
    ctx.strokeStyle = '#2d3436'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(ax, ay - r); ctx.lineTo(ax + 2, ay - r - 5); ctx.stroke();

    // --- Desenhar Itens de Matemática (Legíveis) ---
    state.mathItems.forEach(item => {
        const ix = item.x * GRID_SIZE;
        const iy = item.y * GRID_SIZE;
        
        ctx.shadowBlur = 10; ctx.shadowColor = '#eccc68';
        ctx.fillStyle = 'rgba(236, 204, 104, 0.9)';
        roundRect(ctx, ix + 2, iy + 2, GRID_SIZE - 4, GRID_SIZE - 4, 8, true);
        
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#000';
        ctx.font = 'bold 14px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(item.text, ix + GRID_SIZE/2, iy + GRID_SIZE/2 + 6);
    });

    // --- Desenhar Cobra (Animada/Realista) ---
    state.snake.forEach((segment, i) => {
        const sx = segment.x * GRID_SIZE;
        const sy = segment.y * GRID_SIZE;
        const isHead = i === 0;

        ctx.fillStyle = isHead ? '#2ecc71' : '#27ae60';
        ctx.shadowBlur = isHead ? 20 : 0; ctx.shadowColor = '#2ecc71';
        
        roundRect(ctx, sx + 1, sy + 1, GRID_SIZE - 2, GRID_SIZE - 2, isHead ? 12 : 6, true);

        if (isHead) {
            // Olhos
            ctx.fillStyle = '#fff';
            let eyeX1, eyeY1, eyeX2, eyeY2;
            if (state.dx === 1) { eyeX1 = sx+28; eyeY1 = sy+10; eyeX2 = sx+28; eyeY2 = sy+30; }
            else if (state.dx === -1) { eyeX1 = sx+12; eyeY1 = sy+10; eyeX2 = sx+12; eyeY2 = sy+30; }
            else if (state.dy === 1) { eyeX1 = sx+10; eyeY1 = sy+28; eyeX2 = sx+30; eyeY2 = sy+28; }
            else { eyeX1 = sx+10; eyeY1 = sy+12; eyeX2 = sx+30; eyeY2 = sy+12; }
            
            ctx.beginPath(); ctx.arc(eyeX1, eyeY1, 4, 0, Math.PI*2); ctx.fill();
            ctx.beginPath(); ctx.arc(eyeX2, eyeY2, 4, 0, Math.PI*2); ctx.fill();
            
            ctx.fillStyle = '#000';
            ctx.beginPath(); ctx.arc(eyeX1, eyeY1, 2, 0, Math.PI*2); ctx.fill();
            ctx.beginPath(); ctx.arc(eyeX2, eyeY2, 2, 0, Math.PI*2); ctx.fill();
        }
    });

    ctx.shadowBlur = 0;
}

// Utility
function roundRect(ctx, x, y, width, height, radius, fill) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
    if (fill) ctx.fill();
}

function gameOver() {
    state.isPlaying = false;
    clearInterval(gameLoop);
    overlay.classList.remove('hidden');
    document.getElementById('overlay-title').innerText = "FIM DE JOGO";
    document.getElementById('overlay-desc').innerText = `Sua pontuação final foi: ${state.score}`;
    startBtn.innerText = "TENTAR NOVAMENTE";
}

function start() {
    state = {
        isPlaying: true,
        score: 0,
        snake: [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }],
        dx: 1, dy: 0,
        apple: getRandomPos(),
        mathItems: []
    };
    scoreEl.innerText = "0";
    overlay.classList.add('hidden');
    generateChallenge();
    
    if (gameLoop) clearInterval(gameLoop);
    gameLoop = setInterval(() => {
        update();
        draw();
    }, 120); // Velocidade da cobra (8 FPS aprox)
}

startBtn.addEventListener('click', start);
init();
