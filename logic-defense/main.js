/**
 * Logic Defense: O Castelo das Expressões
 * Ciência Maker
 */

const canvas = document.getElementById('defenseCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('val-score');
const livesEl = document.getElementById('val-lives');
const expressionEl = document.getElementById('target-expression');
const answerInput = document.getElementById('answer-input');
const overlay = document.getElementById('overlay');
const startBtn = document.getElementById('start-btn');

const PATH = [
    {x: -50, y: 150},
    {x: 600, y: 150},
    {x: 600, y: 400},
    {x: 100, y: 400},
    {x: 100, y: 650},
    {x: 800, y: 650}
];

let state = {
    isPlaying: false,
    score: 0,
    lives: 3,
    enemies: [],
    bullets: [],
    target: { expression: "", answer: 0 },
    difficulty: 1.0,
    spawnTimer: 0
};

class Enemy {
    constructor(val, speed) {
        this.val = val;
        this.speed = speed;
        this.x = PATH[0].x;
        this.y = PATH[0].y;
        this.active = true;
        this.radius = 30;
        this.targetNode = 1;
        this.hue = Math.random() * 360;
    }
    update() {
        const target = PATH[this.targetNode];
        const dx = target.x - this.x;
        const dy = target.y - this.y;
        const dist = Math.sqrt(dx*dx + dy*dy);
        if (dist < this.speed) {
            this.x = target.x; this.y = target.y;
            this.targetNode++;
            if (this.targetNode >= PATH.length) {
                this.active = false;
                state.lives--;
                updateHUD();
                if (state.lives <= 0) gameOver();
            }
        } else {
            this.x += (dx / dist) * this.speed;
            this.y += (dy / dist) * this.speed;
        }
    }
    draw(ctx) {
        ctx.save();
        ctx.shadowBlur = 15;
        ctx.shadowColor = `hsl(${this.hue}, 70%, 50%)`;
        ctx.fillStyle = `hsl(${this.hue}, 70%, 50%)`;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

class Laser {
    constructor(startX, startY, endX, endY) {
        this.x1 = startX; this.y1 = startY;
        this.x2 = endX; this.y2 = endY;
        this.life = 10;
    }
    draw(ctx) {
        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(this.x1, this.y1);
        ctx.lineTo(this.x2, this.y2);
        ctx.stroke();
        this.life--;
    }
}

function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight - 80;
}

function generateExpression() {
    let a, b, c, d;
    let ans = 0;
    let text = "";

    if (state.score < 500) {
        // Nível 1: Operações Básicas
        a = Math.floor(Math.random() * 12) + 2;
        b = Math.floor(Math.random() * 12) + 2;
        if (Math.random() > 0.5) {
            ans = a + b; text = `${a} + ${b}`;
        } else {
            ans = a * b; text = `${a} × ${b}`;
        }
    } else if (state.score < 1500) {
        // Nível 2: Três números com parênteses
        a = Math.floor(Math.random() * 8) + 2;
        b = Math.floor(Math.random() * 8) + 2;
        c = Math.floor(Math.random() * 5) + 2;
        if (Math.random() > 0.5) {
            ans = (a + b) * c; text = `(${a} + ${b}) × ${c}`;
        } else {
            ans = a * b + c; text = `${a} × ${b} + ${c}`;
        }
    } else if (state.score < 3000) {
        // Nível 3: Quatro números / Duas duplas
        a = Math.floor(Math.random() * 6) + 2;
        b = Math.floor(Math.random() * 6) + 2;
        c = Math.floor(Math.random() * 6) + 2;
        d = Math.floor(Math.random() * 6) + 2;
        ans = (a * b) + (c * d);
        text = `${a} × ${b} + ${c} × ${d}`;
    } else {
        // Nível 4: Desafio Hardcore
        a = Math.floor(Math.random() * 10) + 5;
        b = Math.floor(Math.random() * 5) + 2;
        c = Math.floor(Math.random() * 8) + 2;
        d = Math.floor(Math.random() * 4) + 2;
        ans = (a - b) * (c + d);
        text = `(${a} - ${b}) × (${c} + ${d})`;
    }

    state.target.answer = ans;
    state.target.expression = text;
    expressionEl.innerText = state.target.expression;
}

function spawnEnemy() {
    const speed = (0.8 + Math.random() * 0.4) * state.difficulty * (state.score / 2000 + 1);
    state.enemies.push(new Enemy(state.target.answer, speed));
}

function updateHUD() {
    livesEl.innerText = "❤".repeat(Math.max(0, state.lives));
    scoreEl.innerText = state.score.toString().padStart(4, '0');
}

function update() {
    if (!state.isPlaying) return;
    state.spawnTimer++;
    const spawnGate = Math.max(80, 240 - (state.score / 50));
    if (state.spawnTimer > spawnGate) {
        spawnEnemy();
        state.spawnTimer = 0;
    }
    state.difficulty += 0.0001;
    state.enemies.forEach(e => e.update());
    state.enemies = state.enemies.filter(e => e.active);
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    // Draw Path
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 60;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(PATH[0].x, PATH[0].y);
    for(let i=1; i<PATH.length; i++) ctx.lineTo(PATH[i].x, PATH[i].y);
    ctx.stroke();

    if (state.isPlaying) {
        state.enemies.forEach(e => e.draw(ctx));
        state.bullets.forEach((b, i) => {
            b.draw(ctx);
            if (b.life <= 0) state.bullets.splice(i, 1);
        });
        update();
    }
    requestAnimationFrame(draw);
}

function gameOver() {
    state.isPlaying = false;
    overlay.classList.remove('hidden');
    overlay.querySelector('.neon-title').innerText = "GAME OVER";
}

answerInput.addEventListener('keyup', e => {
    if (e.key === 'Enter') {
        const userVal = parseInt(answerInput.value);
        answerInput.value = "";
        if (userVal === state.target.answer) {
            if (state.enemies.length > 0) {
                state.enemies.sort((a, b) => {
                    if (b.targetNode !== a.targetNode) return b.targetNode - a.targetNode;
                    const distA = Math.sqrt((a.x - PATH[a.targetNode].x)**2 + (a.y - PATH[a.targetNode].y)**2);
                    const distB = Math.sqrt((b.x - PATH[b.targetNode].x)**2 + (b.y - PATH[b.targetNode].y)**2);
                    return distA - distB;
                });
                const target = state.enemies[0];
                state.bullets.push(new Laser(canvas.width/2, -50, target.x, target.y));
                state.score += 100;
                target.active = false;
                generateExpression();
                updateHUD();
            }
        }
    }
});

startBtn.onclick = () => {
    state.isPlaying = true;
    state.score = 0;
    state.lives = 3;
    state.difficulty = 1.0;
    state.enemies = [];
    state.bullets = [];
    updateHUD();
    generateExpression();
    overlay.classList.add('hidden');
    spawnEnemy();
    answerInput.focus();
};

window.onresize = resize;
resize();
requestAnimationFrame(draw);
