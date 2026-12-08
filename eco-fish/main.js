/**
 * Eco-Fish: O Mergulho da Consciência
 * Ciência Maker
 */

const canvas = document.getElementById('ecoCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('val-score');
const bestScoreEl = document.getElementById('val-best');
const qText = document.getElementById('question-text');
const optEls = {
    A: document.getElementById('opt-A'),
    B: document.getElementById('opt-B'),
    C: document.getElementById('opt-C'),
    D: document.getElementById('opt-D')
};
const overlay = document.getElementById('overlay');
const startBtn = document.getElementById('start-btn');

// --- Question Bank ---
const QUESTIONS = [
    {
        q: "Onde devemos descartar garrafas plásticas?",
        options: { A: "No chão", B: "No mar", C: "Lixeira de reciclagem", D: "No mato" },
        ans: "C"
    },
    {
        q: "Qual destes materiais demora séculos para sumir no mar?",
        options: { A: "Papel", B: "Plástico", C: "Restos de fruta", D: "Madeira" },
        ans: "B"
    },
    {
        q: "O que acontece quando jogamos óleo na pia?",
        options: { A: "Ajuda os peixes", B: "Limpa os canos", C: "Polui rios e oceanos", D: "Vira comida" },
        ans: "C"
    },
    {
        q: "Qual objeto é perigoso para as tartarugas marinhas?",
        options: { A: "Canudos plásticos", B: "Algas", C: "Pedras", D: "Conchas" },
        ans: "A"
    },
    {
        q: "Lugar de lixo é na...",
        options: { A: "Praia", B: "Rua", C: "Lixeira", D: "Água" },
        ans: "C"
    },
    {
        q: "O que ajuda a preservar a vida no mar?",
        options: { A: "Pescar tudo", B: "Mergulhar com lixo", C: "Não poluir", D: "Jogar rede" },
        ans: "C"
    },
    {
        q: "Sacolas plásticas no mar parecem o que para os peixes?",
        options: { A: "Comida/Águas-vivas", B: "Brinquedos", C: "Pedras", D: "Amigos" },
        ans: "A"
    },
    {
        q: "Qual a melhor forma de reduzir o plástico?",
        options: { A: "Usar sacolas reutilizáveis", B: "Queimar o plástico", C: "Jogar no esgoto", D: "Usar mais copos" },
        ans: "A"
    }
];

// --- Game Logic ---
const config = {
    gravity: 0.05, // Slower fall (float)
    jump: -2.8,    // Softer jump
    speed: 0.7,    // Slower horizontal movement
    gap: 260,      // Wider gap for easier passage
    spawnRate: 350 // More time between pollutions
};

let state = {
    isPlaying: false,
    score: 0,
    best: localStorage.getItem('ecofish-best') || 0,
    fish: { x: 100, y: 200, w: 50, h: 35, v: 0 },
    obstacles: [],
    bubbles: [],
    frame: 0,
    currentQuestion: null
};

// --- Initialization ---
function init() {
    resize();
    bestScoreEl.textContent = state.best;
    createBubbles();
    drawLoop();
}

function resize() {
    const parent = canvas.parentElement;
    canvas.width = parent.clientWidth;
    canvas.height = parent.clientHeight;
}

function createBubbles() {
    state.bubbles = [];
    for(let i=0; i<30; i++) {
        state.bubbles.push({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            s: Math.random() * 5 + 2,
            v: Math.random() * 0.5 + 0.2
        });
    }
}

function nextQuestion() {
    const idx = Math.floor(Math.random() * QUESTIONS.length);
    state.currentQuestion = QUESTIONS[idx];
    qText.textContent = state.currentQuestion.q;
    
    // Reset option styles
    Object.keys(optEls).forEach(key => {
        optEls[key].textContent = state.currentQuestion.options[key];
        optEls[key].parentElement.classList.remove('correct', 'wrong');
    });
}

// --- Input ---
window.addEventListener('keydown', (e) => {
    if(!state.isPlaying) return;
    
    const choice = e.key.toUpperCase();
    if(['A', 'B', 'C', 'D'].includes(choice)) {
        if(choice === state.currentQuestion.ans) {
            // Correct!
            state.fish.v = config.jump;
            state.score++;
            scoreEl.textContent = state.score;
            
            // Visual feedback
            const el = optEls[choice].parentElement;
            el.classList.add('correct');
            setTimeout(() => nextQuestion(), 200);
        } else {
            // Wrong
            const el = optEls[choice].parentElement;
            el.classList.add('wrong');
            // Heavy sink penalty
            state.fish.v += 2;
        }
    }
});

// --- Game Loop ---
function spawnObstacle() {
    const h = canvas.height;
    const minH = 100;
    const topH = Math.random() * (h - config.gap - minH * 2) + minH;
    state.obstacles.push({
        x: canvas.width,
        top: topH,
        bottom: h - topH - config.gap,
        type: Math.random() > 0.5 ? 'net' : 'bottle'
    });
}

function update() {
    if(!state.isPlaying) return;
    state.frame++;

    // Physics
    state.fish.v += config.gravity;
    state.fish.y += state.fish.v;

    // Boundaries
    if(state.fish.y < 0) {
        state.fish.y = 0;
        state.fish.v = 0;
    }
    if(state.fish.y + state.fish.h > canvas.height) {
        gameOver();
    }

    // Obstacles
    if(state.frame % config.spawnRate === 0) spawnObstacle();

    for(let i = state.obstacles.length - 1; i >= 0; i--) {
        const o = state.obstacles[i];
        o.x -= config.speed;

        // Collision
        if(
            state.fish.x + state.fish.w - 10 > o.x && 
            state.fish.x + 10 < o.x + 60 && 
            (state.fish.y + 5 < o.top || state.fish.y + state.fish.h - 5 > canvas.height - o.bottom)
        ) {
            gameOver();
        }

        if(o.x < -100) state.obstacles.splice(i, 1);
    }

    // Bubbles
    state.bubbles.forEach(b => {
        b.y -= b.v;
        if(b.y < -20) {
            b.y = canvas.height + 20;
            b.x = Math.random() * canvas.width;
        }
    });
}

function drawLoop() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 1. Bubbles
    ctx.fillStyle = "rgba(255,255,255,0.3)";
    state.bubbles.forEach(b => {
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.s, 0, Math.PI * 2);
        ctx.fill();
    });

    // 2. Obstacles (Trash/Nets)
    state.obstacles.forEach(o => {
        ctx.fillStyle = o.type === 'net' ? "#1e293b" : "#94a3b8";
        
        // Visual for "Trash" pillars
        ctx.fillRect(o.x, 0, 60, o.top);
        ctx.fillRect(o.x, canvas.height - o.bottom, 60, o.bottom);
        
        // Trash labels
        ctx.fillStyle = "#fff";
        ctx.font = "10px sans-serif";
        ctx.fillText(o.type === 'net' ? "REDE" : "PLÁSTICO", o.x + 5, o.top - 10);
        ctx.fillText(o.type === 'net' ? "REDE" : "PLÁSTICO", o.x + 5, canvas.height - o.bottom + 15);
    });

    // 3. Fish
    const f = state.fish;
    ctx.save();
    ctx.translate(f.x + f.w/2, f.y + f.h/2);
    ctx.rotate(f.v * 0.05);
    
    // Body
    ctx.fillStyle = "#fb923c";
    ctx.beginPath();
    ctx.ellipse(0, 0, f.w/2, f.h/2, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Tail
    ctx.beginPath();
    ctx.moveTo(-f.w/2, 0);
    ctx.lineTo(-f.w/2 - 15, -15);
    ctx.lineTo(-f.w/2 - 15, 15);
    ctx.fill();
    
    // Eye
    ctx.fillStyle = "#000";
    ctx.beginPath();
    ctx.arc(f.w/4, -5, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    if(state.isPlaying) {
        update();
    }
    requestAnimationFrame(drawLoop);
}

function start() {
    state.isPlaying = true;
    state.score = 0;
    state.fish = { x: 100, y: 50, w: 50, h: 35, v: 0 }; // Start from top
    state.obstacles = [];
    state.frame = 0;
    
    scoreEl.textContent = "0";
    overlay.classList.add('hidden');
    nextQuestion();
}

function gameOver() {
    state.isPlaying = false;
    overlay.classList.remove('hidden');
    document.getElementById('overlay-title').textContent = "Oceano Poluído!";
    document.getElementById('overlay-desc').textContent = `Você coletou ${state.score} pontos de consciência ambiental.`;
    startBtn.innerHTML = 'Tentar Novamente <i class="fa-solid fa-rotate-right"></i>';

    if (state.score > state.best) {
        state.best = state.score;
        localStorage.setItem('ecofish-best', state.best);
        bestScoreEl.textContent = state.best;
    }
}

startBtn.addEventListener('click', start);
window.addEventListener('resize', resize);
init();
