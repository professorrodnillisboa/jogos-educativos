/**
 * Power Pong: O Desafio das Potências
 * Ciência Maker
 */

const canvas = document.getElementById('pongCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('val-score');
const bestOverlayEl = document.getElementById('best-overlay');
const formulaText = document.getElementById('formula-text');
const inputBase = document.getElementById('input-base');
const inputExp = document.getElementById('input-exp');
const overlay = document.getElementById('overlay');
const startBtn = document.getElementById('start-btn');

// --- Configurações ---
const PADDLE_WIDTH = 15;
const PADDLE_HEIGHT = 100;
const BALL_SIZE = 12;

let config = {
    ballSpeed: 5,
    spawnRate: 1500,
    difficulty: 1
};

let state = {
    isPlaying: false,
    score: 0,
    best: localStorage.getItem('powerpong-best') || 0,
    ball: { x: 50, y: 50, dx: 5, dy: 5 },
    paddle: { y: 0 },
    question: { base: 2, exp: 5, type: 'multi', display: '' },
    answerCorrect: false
};

// --- Inicialização ---
function init() {
    resize();
    const bestFormatted = state.best.toString().padStart(4, '0');
    bestOverlayEl.innerText = bestFormatted;
    window.addEventListener('resize', resize);
    draw(); // Frame estático inicial
}

function resize() {
    canvas.width = canvas.parentElement.clientWidth;
    canvas.height = canvas.parentElement.clientHeight;
    state.paddle.y = (canvas.height - PADDLE_HEIGHT) / 2;
}

// --- Lógica de Potenciação ---
function generateQuestion() {
    const base = Math.floor(Math.random() * 4) + 2; // Bases 2 a 5
    const type = Math.random();
    let n, m, display, resultBase, resultExp;

    if (type < 0.4) {
        // Multiplicação: a^n * a^m = a^(n+m)
        n = Math.floor(Math.random() * 5);
        m = Math.floor(Math.random() * 5);
        display = `${base}<sup>${n}</sup> · ${base}<sup>${m}</sup>`;
        resultBase = base;
        resultExp = n + m;
    } else if (type < 0.7) {
        // Divisão: a^n / a^m = a^(n-m)
        m = Math.floor(Math.random() * 5);
        n = m + Math.floor(Math.random() * 5); // Garantir expoente não-negativo
        display = `${base}<sup>${n}</sup> ÷ ${base}<sup>${m}</sup>`;
        resultBase = base;
        resultExp = n - m;
    } else {
        // Potência de Potência: (a^n)^m = a^(n*m)
        n = Math.floor(Math.random() * 4) + 1;
        m = Math.floor(Math.random() * 2) + 1;
        display = `(${base}<sup>${n}</sup>)<sup>${m}</sup>`;
        resultBase = base;
        resultExp = n * m;
    }

    state.question = { base: resultBase, exp: resultExp, display: display };
    formulaText.innerHTML = display;
    
    inputBase.value = '';
    inputExp.value = '';
    state.answerCorrect = false;
    inputBase.focus();
}

// --- Input Handling ---
function checkAnswer() {
    const b = parseInt(inputBase.value);
    const e = parseInt(inputExp.value);

    if (b === state.question.base && e === state.question.exp) {
        state.answerCorrect = true;
        // Visual feedback
        document.getElementById('question-hud').style.borderColor = '#10b981';
    }
}

inputBase.addEventListener('input', checkAnswer);
inputExp.addEventListener('input', checkAnswer);

// Alternar entre inputs com Enter
inputBase.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') inputExp.focus();
});

// --- Lógica do Game ---
function update() {
    if (!state.isPlaying) return;

    // Movimentação da Bola
    state.ball.x += state.ball.dx;
    state.ball.y += state.ball.dy;

    // Colisão Topo/Fundo
    if (state.ball.y <= 0 || state.ball.y + BALL_SIZE >= canvas.height) {
        state.ball.dy *= -1;
    }

    // Colisão Lado Esquerdo (Parede de rebote automático)
    if (state.ball.x <= 0) {
        state.ball.dx *= -1;
    }

    // Lógica do Paddle (Seguir a bola se a resposta estiver certa)
    if (state.answerCorrect) {
        const targetY = state.ball.y - PADDLE_HEIGHT / 2;
        state.paddle.y += (targetY - state.paddle.y) * 0.2; // Suavização
    }

    // Colisão com o Paddle
    if (state.ball.x + BALL_SIZE >= canvas.width - PADDLE_WIDTH) {
        if (state.ball.y + BALL_SIZE >= state.paddle.y && state.ball.y <= state.paddle.y + PADDLE_HEIGHT) {
            // Rebateu!
            state.ball.dx *= -1.08; // Inverte e aumenta a velocidade em 8%
            state.ball.dy *= 1.05; // Aumenta levemente a velocidade vertical
            state.ball.x = canvas.width - PADDLE_WIDTH - BALL_SIZE;
            
            state.score += 10;
            scoreEl.innerText = state.score.toString().padStart(4, '0');
            
            document.getElementById('question-hud').style.borderColor = 'var(--neon-blue)';
            generateQuestion();
        } else {
            // Perdeu
            gameOver();
        }
    }
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Linha Central
    ctx.setLineDash([10, 10]);
    ctx.strokeStyle = 'rgba(14, 165, 233, 0.2)';
    ctx.beginPath();
    ctx.moveTo(canvas.width / 2, 0);
    ctx.lineTo(canvas.width / 2, canvas.height);
    ctx.stroke();
    ctx.setLineDash([]);

    // Paddle
    ctx.fillStyle = state.answerCorrect ? '#10b981' : 'var(--neon-pink)';
    ctx.shadowBlur = 15;
    ctx.shadowColor = ctx.fillStyle;
    ctx.fillRect(canvas.width - PADDLE_WIDTH, state.paddle.y, PADDLE_WIDTH, PADDLE_HEIGHT);

    // Bola
    ctx.fillStyle = '#fff';
    ctx.shadowBlur = 20;
    ctx.shadowColor = '#fff';
    ctx.beginPath();
    ctx.arc(state.ball.x, state.ball.y, BALL_SIZE/2, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0; // Reset shadow

    if (state.isPlaying) {
        update();
        requestAnimationFrame(draw);
    }
}

function start() {
    state.isPlaying = true;
    state.score = 0;
    state.ball = { x: 50, y: canvas.height/2, dx: config.ballSpeed, dy: config.ballSpeed };
    state.paddle.y = (canvas.height - PADDLE_HEIGHT) / 2;
    
    scoreEl.innerText = "0000";
    overlay.classList.add('hidden');
    generateQuestion();
    draw();
}

function gameOver() {
    state.isPlaying = false;
    overlay.classList.remove('hidden');
    document.getElementById('overlay-title').innerText = "SYSTEM FAIL";
    document.getElementById('overlay-desc').innerText = `Você atingiu ${state.score} pontos.`;
    startBtn.innerText = "RETRY MISSION";

    if (state.score > state.best) {
        state.best = state.score;
        localStorage.setItem('powerpong-best', state.best);
        const bestFormatted = state.best.toString().padStart(4, '0');
        bestOverlayEl.innerText = bestFormatted;
    }
}

startBtn.addEventListener('click', start);
init();
