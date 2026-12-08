/**
 * Space Math: Desafio da Tabuada
 * Ciência Maker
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

// --- Procedural Space Music (Web Audio API) ---
class SpaceAudio {
    constructor() {
        this.ctx = null;
        this.masterGain = null;
        this.isStarted = false;
    }

    init() {
        if (this.isStarted) return;
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        
        // Resume context for browsers that start in suspended state
        this.ctx.resume();

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.5;
        this.masterGain.connect(this.ctx.destination);

        this.isStarted = true;
    }

    playNote(freq, duration, startTime) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        
        osc.type = 'square'; // More "retro/heroic" sound
        osc.frequency.setValueAtTime(freq, startTime);
        
        g.gain.setValueAtTime(0, startTime);
        g.gain.linearRampToValueAtTime(0.04, startTime + 0.05);
        g.gain.linearRampToValueAtTime(0, startTime + duration - 0.05);
        
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(startTime);
        osc.stop(startTime + duration);
    }

    startMainTheme() {
        const theme = [
            { f: 392, d: 0.2 }, { f: 392, d: 0.2 }, { f: 392, d: 0.2 },
            { f: 523, d: 0.6 }, { f: 784, d: 0.6 },
            { f: 698, d: 0.2 }, { f: 659, d: 0.2 }, { f: 587, d: 0.2 },
            { f: 1046, d: 0.6 }, { f: 784, d: 0.6 },
            { f: 698, d: 0.2 }, { f: 659, d: 0.2 }, { f: 587, d: 0.2 },
            { f: 1046, d: 0.6 }, { f: 784, d: 0.6 },
            { f: 698, d: 0.2 }, { f: 659, d: 0.2 }, { f: 698, d: 0.2 },
            { f: 587, d: 0.8 }
        ];

        let playIndex = () => {
            if (!this.isStarted) return;
            let currentTime = this.ctx.currentTime;
            let offset = 0;
            
            theme.forEach(note => {
                this.playNote(note.f, note.d, currentTime + offset);
                offset += note.d + 0.03; // Slightly tighter notes
            });
            
            setTimeout(playIndex, offset * 1000 + 1300); // Faster loop
        };
        
        playIndex();
    }

    createDrone(freq, type, vol, filterFreq) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        const f = this.ctx.createBiquadFilter();

        osc.type = type;
        osc.frequency.value = freq;
        f.type = 'lowpass';
        f.frequency.value = filterFreq;
        g.gain.value = vol;

        osc.connect(f);
        f.connect(g);
        g.connect(this.masterGain);
        osc.start();
    }

    startComputerBeeps() {
        const playBeep = () => {
            if (!this.isStarted) return;
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            
            osc.type = 'sine';
            // Sci-fi high pitched notes
            const notes = [1046, 1174, 1318, 1568]; 
            osc.frequency.value = notes[Math.floor(Math.random() * notes.length)];
            
            g.gain.setValueAtTime(0, this.ctx.currentTime);
            g.gain.linearRampToValueAtTime(0.02, this.ctx.currentTime + 0.05);
            g.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.2);
            
            osc.connect(g);
            g.connect(this.masterGain);
            osc.start();
            osc.stop(this.ctx.currentTime + 0.2);
            
            setTimeout(playBeep, Math.random() * 3000 + 1000);
        };
        playBeep();
    }

    startReactorPulse() {
        const thump = () => {
            if (!this.isStarted) return;
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            
            osc.type = 'sine';
            osc.frequency.setValueAtTime(40, this.ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(20, this.ctx.currentTime + 0.5);
            
            g.gain.setValueAtTime(0, this.ctx.currentTime);
            g.gain.linearRampToValueAtTime(0.1, this.ctx.currentTime + 0.1);
            g.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.8);
            
            osc.connect(g);
            g.connect(this.masterGain);
            osc.start();
            osc.stop(this.ctx.currentTime + 0.8);
            
            setTimeout(thump, 4000);
        };
        thump();
    }

    playSuccess() {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(600, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1200, this.ctx.currentTime + 0.1);
        
        g.gain.setValueAtTime(0.15, this.ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.3);
        
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.3);
    }
}

const spaceAudio = new SpaceAudio();

// Game Parameters
const config = {
    gravity: 0.04, // Extremely slow gravity
    jump: -2.5,    // Softer jump to match low gravity
    speed: 0.8,    // Very slow horizontal scrolling
    gap: 220,      // Slightly larger gap for ease
    spawnRate: 300 // More time between obstacle spawns
};

// Game State
let state = {
    isPlaying: false,
    score: 0,
    best: localStorage.getItem('spacemath-best') || 0,
    rocket: { x: 80, y: 300, w: 50, h: 30, v: 0 },
    obstacles: [],
    stars: [],
    frame: 0,
    question: { a: 0, b: 0, ans: 0 }
};

// Initialization
function init() {
    resize();
    bestScoreEl.textContent = state.best;
    createStars();
    draw(); // Draw first frame
}

function resize() {
    const parent = canvas.parentElement;
    canvas.width = parent.clientWidth;
    canvas.height = parent.clientHeight;
}

function createStars() {
    state.stars = [];
    for(let i=0; i<100; i++) {
        state.stars.push({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            s: Math.random() * 2,
            o: Math.random()
        });
    }
}

// Math Engine
function nextQuestion() {
    state.question.a = Math.floor(Math.random() * 9) + 2; // 2 to 10
    state.question.b = Math.floor(Math.random() * 9) + 2;
    state.question.ans = state.question.a * state.question.b;
    qText.textContent = `${state.question.a} x ${state.question.b} = ?`;
    ansInput.value = '';
}

// Input Handling
ansInput.addEventListener('input', (e) => {
    if(!state.isPlaying) return;
    
    if (parseInt(e.target.value) === state.question.ans) {
        // Correct! Jump
        spaceAudio.playSuccess();
        state.rocket.v = config.jump;
        ansInput.style.borderColor = 'var(--accent)';
        
        // Pulse Score UI
        scoreEl.style.transform = 'scale(1.3)';
        setTimeout(() => scoreEl.style.transform = 'scale(1)', 200);

        setTimeout(() => ansInput.style.borderColor = 'var(--primary)', 200);
        nextQuestion();
        state.score++;
        scoreEl.textContent = state.score;
    }
});

// Force focus on input
document.addEventListener('click', () => {
    if(state.isPlaying) ansInput.focus();
});

// Game Loop Functions
function spawnObstacle() {
    const h = canvas.height;
    const minH = 50;
    const topH = Math.random() * (h - config.gap - minH * 2) + minH;
    state.obstacles.push({
        x: canvas.width,
        top: topH,
        bottom: h - topH - config.gap,
        passed: false
    });
}

function update() {
    if(!state.isPlaying) return;

    state.frame++;

    // Gravity
    state.rocket.v += config.gravity;
    state.rocket.y += state.rocket.v;

    // Boundary check
    if (state.rocket.y < 0) {
        state.rocket.y = 0;
        state.rocket.v = 0;
    }
    if (state.rocket.y + state.rocket.h > canvas.height) {
        gameOver();
    }

    // Move Obstacles
    if (state.frame % config.spawnRate === 0) spawnObstacle();

    for(let i = state.obstacles.length - 1; i >= 0; i--) {
        const o = state.obstacles[i];
        o.x -= config.speed;

        // Collision Check
        if (
            state.rocket.x + state.rocket.w > o.x && 
            state.rocket.x < o.x + 50 && 
            (state.rocket.y < o.top || state.rocket.y + state.rocket.h > canvas.height - o.bottom)
        ) {
            gameOver();
        }

        // Cleanup
        if (o.x < -60) state.obstacles.splice(i, 1);
    }

    // Move Stars (Parallax)
    state.stars.forEach(s => {
        s.x -= config.speed * 0.2;
        if(s.x < 0) s.x = canvas.width;
    });
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 1. Stars
    ctx.fillStyle = "#fff";
    state.stars.forEach(s => {
        ctx.globalAlpha = s.o;
        ctx.fillRect(s.x, s.y, s.s, s.s);
    });
    ctx.globalAlpha = 1.0;

    // 2. Obstacles (Asteroids/Pillars)
    state.obstacles.forEach(o => {
        ctx.fillStyle = "#1e293b";
        ctx.strokeStyle = "var(--border)";
        ctx.lineWidth = 2;

        // Top Pillar
        ctx.fillRect(o.x, 0, 50, o.top);
        ctx.strokeRect(o.x, 0, 50, o.top);

        // Bottom Pillar
        ctx.fillRect(o.x, canvas.height - o.bottom, 50, o.bottom);
        ctx.strokeRect(o.x, canvas.height - o.bottom, 50, o.bottom);
        
        // Add some asteroid texture?
        ctx.fillStyle = "rgba(255,255,255,0.05)";
        ctx.fillRect(o.x + 10, 0, 10, o.top);
        ctx.fillRect(o.x + 10, canvas.height - o.bottom, 10, o.bottom);
    });

    // 3. Rocket
    const r = state.rocket;
    ctx.save();
    ctx.translate(r.x + r.w / 2, r.y + r.h / 2);
    ctx.rotate(Math.min(Math.PI / 4, Math.max(-Math.PI / 4, r.v * 0.1)));
    
    // Flame
    if(state.isPlaying) {
        ctx.fillStyle = "#f97316";
        const flameSize = Math.random() * 15 + 10;
        ctx.beginPath();
        ctx.moveTo(-r.w/2, 0);
        ctx.lineTo(-r.w/2 - flameSize, 0);
        ctx.lineTo(-r.w/2, 5);
        ctx.fill();
    }

    // Rocket Body (Simple SVG-like)
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath();
    ctx.moveTo(-r.w/2, -r.h/2);
    ctx.lineTo(r.w/2 - 10, -r.h/2);
    ctx.lineTo(r.w/2, 0);
    ctx.lineTo(r.w/2 - 10, r.h/2);
    ctx.lineTo(-r.w/2, r.h/2);
    ctx.closePath();
    ctx.fill();
    
    // Window
    ctx.fillStyle = "var(--primary)";
    ctx.beginPath();
    ctx.arc(5, 0, 5, 0, Math.PI * 2);
    ctx.fill();

    // Fins
    ctx.fillStyle = "var(--danger)";
    ctx.fillRect(-r.w/2, -r.h/2 - 5, 10, 5);
    ctx.fillRect(-r.w/2, r.h/2, 10, 5);

    ctx.restore();

    if(state.isPlaying) requestAnimationFrame(() => {
        update();
        draw();
    });
}

function start() {
    spaceAudio.init(); 
    if (spaceAudio.ctx) spaceAudio.ctx.resume(); // Double ensure resume on click
    state.isPlaying = true;
    state.score = 0;
    state.rocket = { x: 80, y: 50, w: 50, h: 30, v: 0 }; // Start from top
    state.obstacles = [];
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
    overTitle.textContent = "Missão Falhou!";
    document.getElementById('overlay-desc').textContent = `Você conquistou ${state.score} pontos no espaço.`;
    startBtn.textContent = "Tentar Novamente";

    if (state.score > state.best) {
        state.best = state.score;
        localStorage.setItem('spacemath-best', state.best);
        bestScoreEl.textContent = state.best;
    }
}

// Events
startBtn.addEventListener('click', start);
window.addEventListener('resize', resize);

// Kickoff
init();
