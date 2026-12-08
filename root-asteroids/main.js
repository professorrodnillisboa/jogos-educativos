/**
 * Root Asteroids: O Desafio da Radiciação
 * Ciência Maker
 */

const canvas = document.getElementById('asteroidsCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('val-score');
const rootTextEl = document.getElementById('root-text');
const overlay = document.getElementById('overlay');
const startBtn = document.getElementById('start-btn');

// --- Configurações ---
const FPS = 60;
const SHIP_SIZE = 30; // pixels
const TURN_SPEED = 360; // graus por segundo
const SHIP_THRUST = 80; // aceleração reduzida
const FRICTION = 1.5; // fricção aumentada
const BULLET_SPEED = 800; // pixels por segundo
const ASTEROID_NUM = 4; // número de asteroides
const ASTEROID_SIZE = 50;

let state = {
    isPlaying: false,
    score: 0,
    ship: null,
    bullets: [],
    asteroids: [],
    target: { index: 2, val: 4, ans: 2 }
};

// --- Classes ---
class Ship {
    constructor() {
        this.reset();
    }
    reset() {
        this.x = canvas.width / 2;
        this.y = canvas.height / 2;
        this.r = SHIP_SIZE / 2;
        this.a = 90 / 180 * Math.PI; // radianos
        this.rot = 0;
        this.thrusting = false;
        this.thrust = { x: 0, y: 0 };
    }
    update() {
        // Rotacionar
        this.a += this.rot;

        // Propulsão
        if (this.thrusting) {
            this.thrust.x += SHIP_THRUST * Math.cos(this.a) / FPS;
            this.thrust.y -= SHIP_THRUST * Math.sin(this.a) / FPS;
        } else {
            this.thrust.x -= FRICTION * this.thrust.x / FPS;
            this.thrust.y -= FRICTION * this.thrust.y / FPS;
        }

        this.x += this.thrust.x;
        this.y += this.thrust.y;

        // Wrap around
        if (this.x < 0 - this.r) this.x = canvas.width + this.r;
        else if (this.x > canvas.width + this.r) this.x = 0 - this.r;
        if (this.y < 0 - this.r) this.y = canvas.height + this.r;
        else if (this.y > canvas.height + this.r) this.y = 0 - this.r;
    }
    draw(ctx) {
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.shadowBlur = 10; ctx.shadowColor = '#00d2ff';
        ctx.beginPath();
        ctx.moveTo( // Nariz
            this.x + 4/3 * this.r * Math.cos(this.a),
            this.y - 4/3 * this.r * Math.sin(this.a)
        );
        ctx.lineTo( // Trás esquerda
            this.x - this.r * (2/3 * Math.cos(this.a) + Math.sin(this.a)),
            this.y + this.r * (2/3 * Math.sin(this.a) - Math.cos(this.a))
        );
        ctx.lineTo( // Trás direita
            this.x - this.r * (2/3 * Math.cos(this.a) - Math.sin(this.a)),
            this.y + this.r * (2/3 * Math.sin(this.a) + Math.cos(this.a))
        );
        ctx.closePath();
        ctx.stroke();

        if (this.thrusting) {
            ctx.fillStyle = '#ff416c';
            ctx.beginPath();
            ctx.moveTo(this.x - this.r * (2/3 * Math.cos(this.a) + 0.5 * Math.sin(this.a)), this.y + this.r * (2/3 * Math.sin(this.a) - 0.5 * Math.cos(this.a)));
            ctx.lineTo(this.x - this.r * 5/3 * Math.cos(this.a), this.y + this.r * 5/3 * Math.sin(this.a));
            ctx.lineTo(this.x - this.r * (2/3 * Math.cos(this.a) - 0.5 * Math.sin(this.a)), this.y + this.r * (2/3 * Math.sin(this.a) + 0.5 * Math.cos(this.a)));
            ctx.fill();
        }
        ctx.shadowBlur = 0;
    }
}

class Bullet {
    constructor(x, y, a) {
        this.x = x; this.y = y;
        this.xv = BULLET_SPEED * Math.cos(a) / FPS;
        this.yv = -BULLET_SPEED * Math.sin(a) / FPS;
        this.active = true;
        this.dist = 0;
    }
    update() {
        this.x += this.xv; this.y += this.yv;
        this.dist += Math.sqrt(this.xv**2 + this.yv**2);
        
        // Desativar tiro se sair da tela (não mais wrap-around)
        if (this.x < 0 || this.x > canvas.width || this.y < 0 || this.y > canvas.height) {
            this.active = false;
        }
        
        if (this.dist > canvas.width) this.active = false;
    }
    draw(ctx) {
        ctx.fillStyle = '#ff416c';
        ctx.shadowBlur = 5; ctx.shadowColor = '#ff416c';
        ctx.beginPath();
        ctx.arc(this.x, this.y, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
    }
}

class Asteroid {
    constructor(x, y, r, val) {
        this.x = x; this.y = y; this.r = r; this.val = val;
        this.xv = (Math.random() * 100 + 50) / FPS * (Math.random() < 0.5 ? 1 : -1);
        this.yv = (Math.random() * 100 + 50) / FPS * (Math.random() < 0.5 ? 1 : -1);
        this.a = Math.random() * Math.PI * 2;
        this.offsets = [];
        for (let i = 0; i < 10; i++) this.offsets.push(Math.random() * 0.4 + 0.8);
    }
    update() {
        this.x += this.xv; this.y += this.yv;
        
        // Se sair da tela, desativar (ao invés de wrap)
        const margin = this.r * 2;
        if (this.x < -margin || this.x > canvas.width + margin || 
            this.y < -margin || this.y > canvas.height + margin) {
            this.active = false;
        }
    }
    draw(ctx) {
        ctx.strokeStyle = '#9d50bb';
        ctx.lineWidth = 2;
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.moveTo(this.x + this.r * this.offsets[0] * Math.cos(this.a), this.y + this.r * this.offsets[0] * Math.sin(this.a));
        for (let i = 1; i < 10; i++) {
            ctx.lineTo(
                this.x + this.r * this.offsets[i] * Math.cos(this.a + i * Math.PI * 2 / 10),
                this.y + this.r * this.offsets[i] * Math.sin(this.a + i * Math.PI * 2 / 10)
            );
        }
        ctx.closePath();
        ctx.stroke();

        // Texto no centro
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 20px Space Grotesk';
        ctx.textAlign = 'center';
        ctx.fillText(this.val, this.x, this.y + 7);
    }
}

// --- Funções de Jogo ---
function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight - 80;
}

function generateChallenge() {
    const mode = Math.floor(Math.random() * 4);
    let text = "";
    let ans = 0;

    if (mode === 0) {
        // Simples √ ou ³√
        const n = Math.random() < 0.6 ? 2 : 3;
        const base = Math.floor(Math.random() * 8) + 2;
        const val = Math.pow(base, n);
        text = n === 2 ? `√${val}` : `³√${val}`;
        ans = base;
    } else if (mode === 1) {
        // Produto: √a * √b
        const a = Math.floor(Math.random() * 5) + 2;
        const b = Math.floor(Math.random() * 5) + 2;
        text = `√${a*a} · √${b*b}`;
        ans = a * b;
    } else if (mode === 2) {
        // Divisão: √a / √b
        const b = Math.floor(Math.random() * 4) + 2;
        const ans_tmp = Math.floor(Math.random() * 4) + 2;
        const a = ans_tmp * b;
        text = `√${a*a} / √${b*b}`;
        ans = ans_tmp;
    } else {
        // Raiz de Raiz: √(√x) ou √(³√x) (mais raro)
        const type = Math.random() < 0.8 ? "2-2" : "2-3";
        if (type === "2-2") {
            const base = Math.floor(Math.random() * 3) + 2; // 2 ou 3
            const val = Math.pow(base, 4);
            text = `√(√${val})`;
            ans = base;
        } else {
            const base = 2; // Só 2³ = 8, 2^6 = 64
            const val = 64; 
            text = `√(³√${val})`;
            ans = base;
        }
    }

    state.target = { ans: ans };
    rootTextEl.innerText = text;
    spawnAsteroids(ans);
}

function spawnAsteroids(correctAns) {
    // Manter asteroids constantes
    while(state.asteroids.length < 5) {
        let isForb = !state.asteroids.some(a => a.val === state.target.ans);
        let val = isForb ? correctAns : Math.floor(Math.random() * 20) + 2;
        if (!isForb && val === correctAns) val++;

        // Spawn nas bordas
        let x, y;
        const side = Math.floor(Math.random() * 4);
        if (side === 0) { x = -50; y = Math.random() * canvas.height; }
        else if (side === 1) { x = canvas.width + 50; y = Math.random() * canvas.height; }
        else if (side === 2) { x = Math.random() * canvas.width; y = -50; }
        else { x = Math.random() * canvas.width; y = canvas.height + 50; }

        let a = new Asteroid(x, y, ASTEROID_SIZE, val);
        a.active = true;
        // Garantir que cruzem a tela
        a.xv = (canvas.width/2 - x) / (FPS * 10) * (Math.random() + 0.5);
        a.yv = (canvas.height/2 - y) / (FPS * 10) * (Math.random() + 0.5);
        state.asteroids.push(a);
    }
}

function update() {
    if (!state.isPlaying) return;

    state.ship.update();
    state.bullets.forEach(b => b.update());
    
    // Atualizar e filtrar asteroides
    state.asteroids.forEach(a => {
        a.update();
        // Se o proibido saiu, muda a conta
        if (!a.active && a.val === state.target.ans) {
            generateChallenge();
        }
    });

    state.asteroids = state.asteroids.filter(a => a.active);
    if (state.asteroids.length < 5) spawnAsteroids(state.target.ans);

    // Colisões Bullet vs Asteroid
    state.bullets.forEach((b, bi) => {
        state.asteroids.forEach((a, ai) => {
            const dist = Math.sqrt((b.x - a.x)**2 + (b.y - a.y)**2);
            if (dist < a.r) {
                b.active = false;
                if (a.val === state.target.ans) {
                    // ATIROU NO PROIBIDO
                    gameOver("ERRO CRÍTICO: Você destruiu o resultado!");
                } else {
                    state.score += 50;
                    scoreEl.innerText = state.score.toString().padStart(4, '0');
                    state.asteroids.splice(ai, 1);
                }
            }
        });
    });

    state.bullets = state.bullets.filter(b => b.active);

    // Colisão Ship vs Asteroid
    state.asteroids.forEach(a => {
        const dist = Math.sqrt((state.ship.x - a.x)**2 + (state.ship.y - a.y)**2);
        if (dist < a.r + state.ship.r) {
            gameOver("VOCÊ BATEU NO ASTEROIDE!");
        }
    });
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    if (state.isPlaying) {
        state.asteroids.forEach(a => a.draw(ctx));
        state.bullets.forEach(b => b.draw(ctx));
        state.ship.draw(ctx);
        update();
    }
    
    requestAnimationFrame(draw);
}

function gameOver(msg) {
    state.isPlaying = false;
    overlay.classList.remove('hidden');
    overlay.querySelector('h1').innerText = "MISSÃO ABORTADA";
    overlay.querySelector('p').innerText = msg || `Pontuação final: ${state.score}`;
}

// --- Listeners ---
window.addEventListener('keydown', e => {
    if (!state.ship) return;
    if (e.code === 'ArrowUp') state.ship.thrusting = true;
    if (e.code === 'ArrowLeft') state.ship.rot = TURN_SPEED / 180 * Math.PI / FPS;
    if (e.code === 'ArrowRight') state.ship.rot = -TURN_SPEED / 180 * Math.PI / FPS;
    if (e.code === 'Space') state.bullets.push(new Bullet(state.ship.x, state.ship.y, state.ship.a));
});

window.addEventListener('keyup', e => {
    if (!state.ship) return;
    if (e.code === 'ArrowUp') state.ship.thrusting = false;
    if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') state.ship.rot = 0;
});

startBtn.onclick = () => {
    state.isPlaying = true;
    state.score = 0;
    scoreEl.innerText = "0000";
    state.ship = new Ship();
    state.bullets = [];
    generateChallenge();
    overlay.classList.add('hidden');
};

function init() {
    // Inicialização básica (opcional agora que startBtn faz o grosso)
    console.log("Root Asteroids Initialized");
}

window.onresize = resize;
resize();
init();
requestAnimationFrame(draw);
