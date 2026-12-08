/**
 * Math Fish: Divisões no Fundo do Mar
 * Baseado no Space Math
 */

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const bestScoreEl = document.getElementById('best-score');
const qText = document.getElementById('question-text');
const ansInput = document.getElementById('answer-input');
const overlay = document.getElementById('overlay');
const startBtn = document.getElementById('start-btn');
const overTitle = document.getElementById('overlay-title');

// --- Physics Config ---
const config = {
    gravity: 0.05,
    jump: -3,
    speed: 1.2,
    gap: 240,
    spawnRate: 280
};

// --- Game State ---
let state = {
    isPlaying: false,
    score: 0,
    best: localStorage.getItem('mathfish-best') || 0,
    fish: { x: 100, y: 300, w: 50, h: 35, v: 0 },
    obstacles: [],
    bubbles: [],
    entities: [],
    frame: 0,
    question: { a: 0, b: 0, ans: 0 }
};

// --- Initialization ---
function init() {
    resize();
    bestScoreEl.textContent = state.best;
    createBubbles();
    draw(); // Initial static frame
}

function resize() {
    canvas.width = canvas.parentElement.clientWidth;
    canvas.height = canvas.parentElement.clientHeight;
}

function createBubbles() {
    state.bubbles = [];
    for(let i=0; i<40; i++) {
        state.bubbles.push({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            s: Math.random() * 4 + 2, // Size
            v: Math.random() * 0.8 + 0.3 // Speed
        });
    }
}

// --- Math Engine ---
function nextQuestion() {
    // Generate valid divisions: b * result = a
    const b = Math.floor(Math.random() * 8) + 2; // Divisor (2 to 9)
    const result = Math.floor(Math.random() * 9) + 1; // Quotient (1 to 9)
    const a = b * result; // Dividend

    state.question = { a, b, ans: result };
    qText.textContent = `${a} ÷ ${b} = ?`;
    ansInput.value = '';
}

// --- Input Handling ---
ansInput.addEventListener('input', (e) => {
    if(!state.isPlaying) return;
    
    if (parseInt(e.target.value) === state.question.ans) {
        // Correct! Jump
        state.fish.v = config.jump;
        
        // Correct feedback
        ansInput.style.borderColor = "#4ade80";
        setTimeout(() => ansInput.style.borderColor = "var(--primary)", 150);
        
        nextQuestion();
        state.score++;
        scoreEl.textContent = state.score;
        
        // Bonus effect for score
        scoreEl.style.color = "#4ade80";
        setTimeout(() => scoreEl.style.color = "inherit", 300);
    }
});

// Force focus
document.addEventListener('click', () => {
    if(state.isPlaying) ansInput.focus();
});

// --- Game Logic ---
function spawnObstacle() {
    const h = canvas.height;
    const minH = 60;
    const topH = Math.random() * (h - config.gap - minH * 2) + minH;
    state.obstacles.push({
        x: canvas.width,
        top: topH,
        bottom: h - topH - config.gap,
        color: `hsl(${200 + Math.random() * 20}, 70%, 40%)`
    });
}

function update() {
    if(!state.isPlaying) return;
    state.frame++;

    // Physics
    state.fish.v += config.gravity;
    state.fish.y += state.fish.v;

    // Boundary check
    if (state.fish.y < -20) {
        state.fish.y = -20;
        state.fish.v = 0;
    }
    if (state.fish.y + state.fish.h > canvas.height) {
        gameOver();
    }

    // Move Obstacles
    if (state.frame % config.spawnRate === 0) spawnObstacle();

    for(let i = state.obstacles.length - 1; i >= 0; i--) {
        const o = state.obstacles[i];
        o.x -= config.speed;

        // Collision Check (Simplified box)
        if (
            state.fish.x + state.fish.w - 10 > o.x && 
            state.fish.x + 10 < o.x + 70 && 
            (state.fish.y + 10 < o.top || state.fish.y + state.fish.h - 10 > canvas.height - o.bottom)
        ) {
            gameOver();
        }

        // Cleanup
        if (o.x < -100) state.obstacles.splice(i, 1);
    }

    // Move Bubbles
    state.bubbles.forEach(b => {
        b.y -= b.v;
        b.x -= config.speed * (b.s / 4); // Efeito de paralaxe: bolhas maiores movem-se mais rápido

        if(b.y < -10) {
            b.y = canvas.height + 10;
            b.x = Math.random() * canvas.width;
        }
        if(b.x < -10) {
            b.x = canvas.width + 10;
            b.y = Math.random() * canvas.height;
        }
    });

    // Move Background Entities
    if (state.frame % 120 === 0) spawnEntity();
    for (let i = state.entities.length - 1; i >= 0; i--) {
        const ent = state.entities[i];
        ent.x -= ent.speed;
        if (ent.type === 'jelly') {
            ent.y += Math.sin(state.frame * 0.05) * 0.5;
            ent.pulse = Math.abs(Math.sin(state.frame * 0.05));
        }
        if (ent.x < -100) state.entities.splice(i, 1);
    }
}

function spawnEntity() {
    const type = Math.random() > 0.6 ? 'jelly' : 'smallFish';
    state.entities.push({
        type: type,
        x: canvas.width + 50,
        y: Math.random() * canvas.height,
        speed: (Math.random() * 0.5 + 0.5) * config.speed,
        size: Math.random() * 10 + 10,
        color: type === 'jelly' ? 'rgba(255, 255, 255, 0.4)' : `hsl(${Math.random() * 360}, 60%, 70%)`,
        pulse: 0
    });
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 1. Bubbles
    ctx.fillStyle = "rgba(255, 255, 255, 0.2)";
    state.bubbles.forEach(b => {
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.s, 0, Math.PI * 2);
        ctx.fill();
    });

    // 1.5 Background Entities
    state.entities.forEach(ent => {
        ctx.save();
        ctx.translate(ent.x, ent.y);
        if (ent.type === 'jelly') {
            // Draw Jellyfish
            ctx.fillStyle = ent.color;
            ctx.beginPath();
            ctx.arc(0, 0, ent.size, Math.PI, 0);
            ctx.fill();
            // Tentacles
            for(let i=0; i<3; i++) {
                ctx.beginPath();
                ctx.moveTo(-ent.size + (i*ent.size), 0);
                ctx.quadraticCurveTo(-ent.size + (i*ent.size), 10 + (ent.pulse * 10), -ent.size + (i*ent.size) + 5, 20);
                ctx.strokeStyle = ent.color;
                ctx.stroke();
            }
        } else {
            // Draw Small Fish
            ctx.fillStyle = ent.color;
            ctx.beginPath();
            ctx.ellipse(0, 0, ent.size, ent.size/2, 0, 0, Math.PI * 2);
            ctx.fill();
            // Tail
            ctx.beginPath();
            ctx.moveTo(-ent.size, 0);
            ctx.lineTo(-ent.size - 5, -5);
            ctx.lineTo(-ent.size - 5, 5);
            ctx.fill();
        }
        ctx.restore();
    });

    // 2. Obstacles (Corals/Sea Kelp)
    state.obstacles.forEach(o => {
        ctx.fillStyle = o.color;
        ctx.strokeStyle = "rgba(255,255,255,0.2)";
        ctx.lineWidth = 3;

        // Top Obstacle
        drawRoundedRect(ctx, o.x, 0, 70, o.top, 5);
        
        // Bottom Obstacle
        drawRoundedRect(ctx, o.x, canvas.height - o.bottom, 70, o.bottom, 5);
    });

    // 3. Fish
    const f = state.fish;
    ctx.save();
    ctx.translate(f.x + f.w / 2, f.y + f.h / 2);
    ctx.rotate(Math.min(Math.PI / 6, Math.max(-Math.PI / 6, f.v * 0.1)));
    
    // Fish Body
    ctx.fillStyle = "#fb923c"; // Orange fish
    ctx.beginPath();
    ctx.ellipse(0, 0, f.w/2, f.h/2, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Stripes
    ctx.fillStyle = "white";
    ctx.fillRect(-5, -f.h/2, 10, f.h);
    
    // Eye
    ctx.fillStyle = "black";
    ctx.beginPath();
    ctx.arc(12, -4, 3, 0, Math.PI * 2);
    ctx.fill();

    // Tail
    ctx.fillStyle = "#fb923c";
    ctx.beginPath();
    ctx.moveTo(-f.w/2, 0);
    ctx.lineTo(-f.w/2 - 15, -15);
    ctx.lineTo(-f.w/2 - 15, 15);
    ctx.fill();

    ctx.restore();

    if(state.isPlaying) requestAnimationFrame(() => {
        update();
        draw();
    });
}

function drawRoundedRect(ctx, x, y, width, height, radius) {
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
    ctx.fill();
}

// --- Start/Stop ---
function start() {
    state.isPlaying = true;
    state.score = 0;
    state.fish = { x: 100, y: 150, w: 50, h: 35, v: 0 };
    state.obstacles = [];
    state.entities = [];
    state.frame = 0;
    
    scoreEl.textContent = "0";
    overlay.classList.add('hidden');
    ansInput.focus();
    nextQuestion();
    draw();
}

function gameOver() {
    state.isPlaying = false;
    overlay.classList.remove('hidden');
    overTitle.textContent = "Fim de Mergulho!";
    document.getElementById('overlay-desc').innerHTML = `Sua consciência matemática alcançou <strong>${state.score}</strong> pontos!`;
    startBtn.textContent = "Mergulhar Novamente";

    if (state.score > state.best) {
        state.best = state.score;
        localStorage.setItem('mathfish-best', state.best);
        bestScoreEl.textContent = state.best;
    }
}

// Kickoff
window.addEventListener('resize', resize);
startBtn.addEventListener('click', start);
init();
