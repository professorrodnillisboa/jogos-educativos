/**
 * Universo das Funções: O Desafio Matemático
 * Ciência Maker - Premium Version
 */

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// UI Elements
const scoreEl = document.getElementById('val-score');
const livesEl = document.getElementById('val-lives');
const startScreen = document.getElementById('start-screen');
const startBtn = document.getElementById('start-btn');
const mathModal = document.getElementById('math-modal');
const mathQuestionEl = document.getElementById('math-question');
const mathAnswerEl = document.getElementById('math-answer');
const mathSubmitBtn = document.getElementById('math-submit');
const mathFeedbackEl = document.getElementById('math-feedback');
const gameOverScreen = document.getElementById('game-over-screen');
const restartBtn = document.getElementById('restart-btn');
const victoryScreen = document.getElementById('victory-screen');
const victoryBtn = document.getElementById('victory-btn');

// Native Canvas Parallax Layers instead of DOM (to fix multiply blend mode bug)

// Mobile Buttons
const btnLeft = document.getElementById('btn-left');
const btnRight = document.getElementById('btn-right');
const btnJump = document.getElementById('btn-jump');
const btnShoot = document.getElementById('btn-shoot');

// Constants
const TILE_SIZE = 40;
const GRAVITY = 0.5;
const MAX_FALL_SPEED = 12;

// Base Resolution
canvas.width = 1200;
canvas.height = 600;

// Game State
let gameState = 'START'; 
let score = 0;
let lives = 3;
let cameraX = 0;
let currentEquation = {};
let enemies = [];
let chalks = [];
let reports = [];
let boss = null;
let blocks = [];
let collectibles = [];

// Assets
const assets = {
    teacher: new Image(),
    teacherWalk: new Image(),
    student: new Image(),
    studentWalk: new Image(),
    coordinator: new Image(),
    boss: new Image(),
    report: new Image(),
    tile: new Image(),
    book: new Image()
};

assets.teacher.src = 'assets/teacher.png';
assets.teacherWalk.src = 'assets/teacher_walk.png';
assets.student.src = 'assets/student.png';
assets.studentWalk.src = 'assets/student_walk.png';
assets.coordinator.src = 'assets/coordinator.png';
assets.boss.src = 'assets/boss.png';
assets.report.src = 'assets/report.png';
assets.tile.src = 'assets/tile.png';
assets.book.src = 'assets/book.png';

// Keyboard handling
const keys = {
    ArrowLeft: false,
    ArrowRight: false,
    ArrowUp: false,
    Space: false
};

window.addEventListener('keydown', (e) => {
    if(keys.hasOwnProperty(e.code)) keys[e.code] = true;
    if(gameState === 'PLAYING') {
        if(e.code === 'Space') player.shootChalk();
        if(e.code === 'ArrowUp') player.jump();
    }
});
window.addEventListener('keyup', (e) => {
    if(keys.hasOwnProperty(e.code)) keys[e.code] = false;
});

// Mobile Controls handling
const touchState = { left: false, right: false };
if (btnLeft) {
    ['mousedown', 'touchstart'].forEach(evt => btnLeft.addEventListener(evt, (e) => { e.preventDefault(); touchState.left = true; }));
    ['mouseup', 'touchend', 'mouseleave'].forEach(evt => btnLeft.addEventListener(evt, () => touchState.left = false));
}
if (btnRight) {
    ['mousedown', 'touchstart'].forEach(evt => btnRight.addEventListener(evt, (e) => { e.preventDefault(); touchState.right = true; }));
    ['mouseup', 'touchend', 'mouseleave'].forEach(evt => btnRight.addEventListener(evt, () => touchState.right = false));
}
if (btnJump) {
    ['mousedown', 'touchstart'].forEach(evt => btnJump.addEventListener(evt, (e) => { e.preventDefault(); player.jump(); }));
}
if (btnShoot) {
    ['mousedown', 'touchstart'].forEach(evt => btnShoot.addEventListener(evt, (e) => { e.preventDefault(); player.shootChalk(); }));
}

// ---------------- MAP AND ENGINE ----------------

const levelMap = [
    "000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000",
    "000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000",
    "000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000",
    "000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000",
    "000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000",
    "000000000200000000000020000000000000000000002000000000000000000000002000000000000000002000000000000000000000000000000000",
    "0000B00000000000B0001111000B0000B000000B00000000000B00000000000B000000000000000B0000011000B00000B000000000000B0000000000",
    "00000000000000000000000000000000011000B0011100000000000000000000110000000000000000000000000111000B0000000000000000000000",
    "000000000000B0000000000000000000000000000000000011110B0000001111000000011000000000B0000000000000111000000000000000000000",
    "00000111000B11000000000000001100000000B000000000000000000000000000000000000111000000000000000000B0000011000000000110000",
    "000000000000000000000B000000000000000000000000000000000000B0000000000000000000011100000B00000000000000011000000000",
    "000000000000000000111110001111100011100000000000000B000111110000000000011000000000000B0000000000000000001110000000B000111",
    "000000000000000000111110001111100011100000001111111000011111000000000001100011111100000000011111000011111100000011111111111111111111",
    "111111111110001111111111111111111111100011111111111111111111000111111111100011111111110001111111100011111111100011111111111111111111",
    "111111111110001111111111111111111111100011111111111111111111000111111111100011111111110001111111100011111111100011111111111111111111"
];

function buildMap() {
    blocks = [];
    collectibles = [];
    for(let row = 0; row < levelMap.length; row++) {
        for(let col = 0; col < levelMap[row].length; col++) {
            const tile = levelMap[row][col];
            if(tile === '1') {
                blocks.push({ x: col * TILE_SIZE, y: row * TILE_SIZE, w: TILE_SIZE, h: TILE_SIZE, type: 'solid' });
            } else if (tile === '2') {
                blocks.push({ x: col * TILE_SIZE, y: row * TILE_SIZE, w: TILE_SIZE, h: TILE_SIZE, type: 'math', used: false });
            } else if (tile === 'B') {
                collectibles.push(new Book(col * TILE_SIZE, row * TILE_SIZE));
            }
        }
    }
    // Arena do Boss
    let endMapX = 100;
    for(let row = 0; row < levelMap.length; row++) {
        for(let c = 0; c < 60; c++) {
            if (row >= levelMap.length - 2) {
                blocks.push({ x: (endMapX + c) * TILE_SIZE, y: row * TILE_SIZE, w: TILE_SIZE, h: TILE_SIZE, type: 'solid' });
            }
        }
    }
}

// ---------------- ENTITIES ----------------

class Player {
    constructor() {
        this.reset();
    }
    reset() {
        this.w = 48; this.h = 72;
        this.x = 100; this.y = 100;
        this.vx = 0; this.vy = 0;
        this.speed = 5; this.jumpForce = -14;
        this.onGround = false; this.invincible = 0;
        this.isStar = false; this.facing = 1;
        this.auraTextTimer = 0; this.jumps = 0;
        this.maxJumps = 2;
    }
    update() {
        if (this.invincible > 0) this.invincible--;
        
        let moveX = 0;
        if (keys.ArrowLeft || touchState.left) moveX -= 1;
        if (keys.ArrowRight || touchState.right) moveX += 1;
        
        if (moveX !== 0) {
            this.vx = moveX * this.speed;
            this.facing = moveX;
        } else {
            this.vx = 0;
        }

        this.vy += GRAVITY;
        if (this.vy > MAX_FALL_SPEED) this.vy = MAX_FALL_SPEED;

        this.x += this.vx; this.handleCollisions('x');
        this.y += this.vy; this.onGround = false; this.handleCollisions('y');

        if(this.y > canvas.height + 100) this.die();
        
        let targetCameraX = this.x - canvas.width / 2;
        const mapWidth = (levelMap[0].length + 35) * TILE_SIZE;
        if (targetCameraX < 0) targetCameraX = 0;
        if (targetCameraX > mapWidth - canvas.width) targetCameraX = mapWidth - canvas.width;
        cameraX = targetCameraX;


    }
    handleCollisions(axis) {
        for (let block of blocks) {
            if (this.isColliding(this, block)) {
                if (axis === 'x') {
                    if (this.vx > 0) this.x = block.x - this.w;
                    else if (this.vx < 0) this.x = block.x + block.w;
                } else {
                    if (this.vy > 0) { this.y = block.y - this.h; this.onGround = true; this.jumps = 0; }
                    else if (this.vy < 0) { 
                        this.y = block.y + block.h;
                        if(block.type === 'math' && !block.used) {
                            block.used = true;
                            triggerMathModal();
                        }
                    }
                    this.vy = 0;
                }
            }
        }
    }
    isColliding(a, b) {
        return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
    }
    jump() {
        if (gameState !== 'PLAYING') return;
        if (this.onGround || this.jumps < this.maxJumps) {
            this.vy = this.jumpForce;
            this.onGround = false;
            this.jumps++;
        }
    }
    shootChalk() {
        if (gameState !== 'PLAYING') return;
        chalks.push(new Chalk(this.x + (this.facing > 0 ? this.w : 0), this.y + this.h/2, this.facing));
    }
    die() {
        if (this.invincible > 0 || this.isStar) return;
        
        const stage = document.getElementById('game-container');
        stage.style.filter = 'brightness(2) saturate(2) hue-rotate(90deg)';
        setTimeout(() => stage.style.filter = '', 100);

        lives--;
        livesEl.innerText = lives;
        
        if(lives <= 0) { 
            gameState = 'GAME_OVER'; 
            gameOverScreen.classList.remove('hidden'); 
        } else { 
            this.invincible = 90; 
            this.vx = -this.facing * 10; 
            this.vy = -5; 
        }
    }
    draw(ctx) {
        if (this.invincible > 0 && Math.floor(Date.now() / 100) % 2 === 0) return;
        ctx.save();
        ctx.globalCompositeOperation = 'multiply';
        const drawX = Math.floor(this.x - cameraX);
        const drawY = Math.floor(this.y);
        
        if(this.isStar) {
            ctx.shadowBlur = 30; ctx.shadowColor = '#f59e0b';
        }
        let img = assets.teacher;
        if (this.vx !== 0 && this.onGround && Math.floor(Date.now() / 150) % 2 === 0) img = assets.teacherWalk;
        if (this.facing === -1) {
            ctx.translate(drawX + this.w, drawY);
            ctx.scale(-1, 1);
            ctx.drawImage(img, 0, -10, this.w + 20, this.h + 20);
        } else {
            ctx.drawImage(img, drawX - 10, drawY - 10, this.w + 20, this.h + 20);
        }
        ctx.restore();
        
        if (this.isStar) {
            ctx.beginPath();
            ctx.arc(drawX + this.w/2, drawY + this.h/2, this.h/1.2, 0, Math.PI * 2);
            ctx.strokeStyle = `hsla(${Date.now() % 360}, 80%, 60%, 0.5)`;
            ctx.lineWidth = 4;
            ctx.stroke();
        }

        if (this.auraTextTimer > 0) {
            this.auraTextTimer--;
            ctx.fillStyle = '#f59e0b'; ctx.font = '700 24px Outfit'; ctx.textAlign = 'center';
            ctx.fillText("✨ AURA!", drawX + this.w/2, drawY - 30);
        }
    }
}

class Enemy {
    constructor(x, y) {
        this.w = 48; this.h = 48;
        this.x = x; this.y = y;
        this.vx = -1.5; this.vy = 0;
        this.active = true;
    }
    update() {
        if(!this.active) return;
        this.vy += GRAVITY; this.x += this.vx;
        for (let block of blocks) {
            if (player.isColliding(this, block)) {
                if (this.vy > 0 && this.y + this.h - this.vy <= block.y) { this.y = block.y - this.h; this.vy = 0; }
                else if (this.y > block.y) { this.vx *= -1; }
            }
        }
        this.y += this.vy;
    }
    draw(ctx) {
        if(!this.active) return;
        ctx.save();
        ctx.globalCompositeOperation = 'multiply';
        const drawX = Math.floor(this.x - cameraX);
        const drawY = Math.floor(this.y);
        let img = (this.vx < 0 ? assets.student : assets.studentWalk); 
        ctx.drawImage(img, drawX - 8, drawY - 8, this.w + 16, this.h + 16);
        ctx.restore();
    }
}

class FlyingEnemy {
    constructor(x, y) {
        this.w = 48; this.h = 72;
        this.x = x; this.startY = y;
        this.vx = -1.5; this.time = Math.random() * 10;
        this.active = true;
    }
    update() {
        if(!this.active) return;
        this.x += this.vx; this.time += 0.05;
        this.y = this.startY + Math.sin(this.time) * 50;
        for (let block of blocks) {
            if (player.isColliding(this, block)) { this.vx *= -1; break; }
        }
    }
    draw(ctx) {
        if(!this.active) return;
        ctx.save();
        ctx.globalCompositeOperation = 'multiply';
        const drawX = Math.floor(this.x - cameraX);
        const drawY = Math.floor(this.y);
        ctx.translate(drawX + this.w / 2, drawY + this.h / 2);
        ctx.rotate(Math.sin(this.time * 8) * 0.1);
        ctx.drawImage(assets.coordinator, -this.w/2 - 10, -this.h/2 - 10, this.w + 20, this.h + 20);
        ctx.restore();
    }
}

class Chalk {
    constructor(x, y, dir) {
        this.w = 20; this.h = 10;
        this.x = x; this.y = y;
        this.vx = dir * 10;
        this.active = true;
    }
    update() {
        this.x += this.vx;
        if (this.x < cameraX - 50 || this.x > cameraX + canvas.width + 50) this.active = false;
        blocks.forEach(b => { if(player.isColliding(this, b)) this.active = false; });
    }
    draw(ctx) {
        ctx.fillStyle = '#fff';
        ctx.shadowBlur = 10; ctx.shadowColor = 'white';
        // Rounded chalk shape
        const dx = Math.floor(this.x - cameraX);
        const dy = Math.floor(this.y);
        ctx.beginPath();
        ctx.roundRect(dx, dy, this.w, this.h, 5);
        ctx.fill();
        ctx.shadowBlur = 0;
    }
}

class Report {
    constructor(x, y, dir) {
        this.w = 40; this.h = 40;
        this.x = x; this.y = y;
        this.vx = dir * 6;
        this.active = true;
        this.rot = 0;
    }
    update() { 
        if (!this.active) return;
        this.x += this.vx; 
        this.rot += 0.2;
        for(let b of blocks) {
            if(b.type === 'solid' && player.isColliding(this, b)) {
                this.active = false;
                return;
            }
        }
        if (this.x < cameraX - 100 || this.x > cameraX + canvas.width + 100) this.active = false; 
    }
    draw(ctx) { 
        if (!this.active) return;
        ctx.save();
        ctx.globalCompositeOperation = 'multiply';
        ctx.translate(Math.floor(this.x - cameraX) + 20, Math.floor(this.y) + 20);
        ctx.rotate(this.rot);
        ctx.drawImage(assets.report, -20, -20, this.w, this.h); 
        ctx.restore();
    }
}

class Book {
    constructor(x, y) {
        this.w = 32; this.h = 32;
        this.x = x + 4; this.y = y + 4;
        this.active = true;
        this.time = Math.random() * 10;
        this.startY = this.y;
    }
    update() {
        if(!this.active) return;
        this.time += 0.1;
        this.y = this.startY + Math.sin(this.time) * 10;
    }
    draw(ctx) {
        if(!this.active) return;
        ctx.save();
        const drawX = Math.floor(this.x - cameraX);
        const drawY = Math.floor(this.y);
        ctx.shadowBlur = 20; ctx.shadowColor = '#f59e0b';
        ctx.font = '32px Serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('📕', drawX + this.w/2, drawY + this.h/2);
        ctx.restore();
    }
}

class Boss {
    constructor(x, y) {
        this.w = 120; this.h = 144;
        this.startX = x;
        this.x = x; this.y = 376; // Exact position to sit precisely on the Y=520 floor (520 - 144)
        this.health = 10; this.active = true;
        this.throwTimer = 0; this.isHit = 0;
    }
    update() {
        if(!this.active) return;
        if(this.isHit > 0) this.isHit--;
        this.x = this.startX; 
        this.y = 376;

        if(++this.throwTimer > 100) {
            this.throwTimer = 0;
            reports.push(new Report(this.x + this.w/2, this.y + this.h/2, player.x < this.x ? -1 : 1));
        }
        if(this.health <= 0) { 
            this.active = false; 
            gameState = 'VICTORY'; 
            victoryScreen.classList.remove('hidden'); 
        }
    }
    draw(ctx) {
        if(!this.active) return;
        ctx.save();
        ctx.globalCompositeOperation = 'multiply';
        const drawX = Math.floor(this.x - cameraX);
        const drawY = Math.floor(this.y);
        if(this.isHit > 0 && Math.floor(Date.now() / 100) % 2 === 0) ctx.globalAlpha = 0.5;
        ctx.drawImage(assets.boss, drawX, drawY, this.w, this.h);
        ctx.restore();

        // Health Bar
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(drawX, drawY - 20, this.w, 10);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(drawX, drawY - 20, (this.health / 10) * this.w, 10);
    }
}

const player = new Player();

// ---------------- GAME FUNCTIONS ----------------

function triggerMathModal() {
    gameState = 'MATH_PAUSE';
    let A = Math.floor(Math.random() * 5) + 1;
    let X = Math.floor(Math.random() * 10) + 1;
    let B = Math.floor(Math.random() * 15) + 1; 
    let C = (A * X) + B;
    currentEquation = { question: `Para f(x) = ${A === 1 ? '' : A}x + ${B}, qual valor de x se f(x) = ${C}?`, answer: X };
    mathQuestionEl.innerText = currentEquation.question;
    mathAnswerEl.value = ''; mathFeedbackEl.innerText = '';
    mathModal.classList.remove('hidden');
    mathAnswerEl.focus();
}

function checkMathAnswer() {
    if(parseInt(mathAnswerEl.value) === currentEquation.answer) {
        mathModal.classList.add('hidden');
        player.isStar = true; player.auraTextTimer = 60;
        if (lives < 3) { lives++; livesEl.innerText = lives; }
        setTimeout(() => player.isStar = false, 10000);
        gameState = 'PLAYING';
    } else {
        mathFeedbackEl.style.color = '#ef4444';
        mathFeedbackEl.innerText = "Errado! Foco na função!";
        setTimeout(() => { mathModal.classList.add('hidden'); gameState = 'PLAYING'; }, 2000);
    }
}

mathSubmitBtn.onclick = checkMathAnswer;
mathAnswerEl.onkeyup = (e) => { if(e.key === 'Enter') checkMathAnswer(); };

function checkInteractions() {
    enemies.forEach(e => {
        if(e.active && player.isColliding(player, e)) {
            if(player.isStar) { e.active = false; score += 200; }
            else if(player.vy > 0 && player.y + player.h - player.vy <= e.y + e.h / 2) {
                e.active = false; player.vy = player.jumpForce / 1.6; score += 100;
            } else player.die();
        }
    });

    chalks.forEach(c => {
        if(!c.active) return;
        enemies.forEach(e => { if(e.active && player.isColliding(c, e)) { e.active = false; c.active = false; score += 100; } });
        if(boss && boss.active && player.isColliding(c, boss)) { boss.health--; boss.isHit = 30; c.active = false; }
    });

    if(boss && boss.active && player.isColliding(player, boss)) {
        if(player.isStar) { boss.health--; boss.isHit = 30; player.x -= 80; }
        else if (player.vy > 0 && player.y + player.h - player.vy <= boss.y + boss.h / 4) { 
            boss.health--; boss.isHit = 30; player.vy = player.jumpForce / 1.5; 
        }
        else player.die();
    }

    reports.forEach(r => {
        if(!r.active) return;
        if(player.isColliding(player, r)) { 
            if(!player.isStar) player.die(); 
            r.active = false; 
        }
    });

    collectibles.forEach(b => {
        if(b.active && player.isColliding(player, b)) {
            b.active = false; score += 500; scoreEl.innerText = score;
        }
    });
}

function drawNativeParallax(ctx, camX) {
    // Base opaque sky gradient (Critical to prevent 'multiply' white square bug)
    let grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    grad.addColorStop(0, '#87CEEB');
    grad.addColorStop(1, '#e0f2fe');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Distant clouds/hills
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.beginPath();
    ctx.moveTo(0, canvas.height);
    for(let i = 0; i <= canvas.width + 100; i += 20) {
        let absX = i + camX * 0.2;
        let h = 120 + Math.sin(absX * 0.005) * 40 + Math.cos(absX * 0.01) * 20;
        ctx.lineTo(i - ((camX * 0.2) % 20), canvas.height - h);
    }
    ctx.lineTo(canvas.width, canvas.height);
    ctx.fill();

    // Closer trees/hills
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.beginPath();
    ctx.moveTo(0, canvas.height);
    for(let i = 0; i <= canvas.width + 100; i += 20) {
        let absX = i + camX * 0.5;
        let h = 50 + Math.sin(absX * 0.015) * 25 + Math.cos(absX * 0.02) * 15;
        ctx.lineTo(i - ((camX * 0.5) % 20), canvas.height - h);
    }
    ctx.lineTo(canvas.width, canvas.height);
    ctx.fill();
}

function start() {
    buildMap(); cameraX = 0; score = 0; lives = 3; 
    reports = []; chalks = [];
    player.reset();
    boss = new Boss(135 * TILE_SIZE, 420);
    enemies = [
        new Enemy(800, 100), new Enemy(1500, 400), new Enemy(2200, 300), new Enemy(3000, 400),
        new Enemy(4000, 200), new Enemy(5000, 400),
        new FlyingEnemy(1200, 100), new FlyingEnemy(2500, 150), new FlyingEnemy(3500, 100), new FlyingEnemy(4500, 150)
    ];
    scoreEl.innerText = score; livesEl.innerText = lives;
    gameState = 'PLAYING';
    startScreen.classList.add('hidden');
    gameOverScreen.classList.add('hidden'); 
    victoryScreen.classList.add('hidden');
}

function update() {
    if (gameState === 'PLAYING') {
        player.update();
        enemies.forEach(e => e.update());
        chalks.forEach(c => c.update());
        reports.forEach(r => r.update());
        collectibles.forEach(b => b.update());
        if(boss) boss.update();
        checkInteractions();
        
        drawNativeParallax(ctx, cameraX);

        // Blocks
        blocks.forEach(b => {
            if (b.x - cameraX + b.w > 0 && b.x - cameraX < canvas.width) {
                if (b.type === 'solid') ctx.drawImage(assets.tile, b.x - cameraX, b.y, b.w, b.h);
                else {
                    ctx.fillStyle = b.used ? '#1e293b' : '#f59e0b';
                    ctx.shadowBlur = b.used ? 0 : 20; ctx.shadowColor = '#f59e0b';
                    ctx.beginPath();
                    ctx.roundRect(b.x - cameraX, b.y, b.w, b.h, 8);
                    ctx.fill();
                    ctx.shadowBlur = 0;
                    ctx.fillStyle = '#fff'; ctx.font = '700 24px Outfit'; ctx.textAlign = 'center';
                    ctx.fillText(b.used ? '✔' : 'f(x)', b.x - cameraX + b.w/2, b.y + b.h/2 + 8);
                }
            }
        });
        enemies.forEach(e => e.draw(ctx));
        chalks.forEach(c => c.draw(ctx));
        reports.forEach(r => r.draw(ctx));
        collectibles.forEach(b => b.draw(ctx));
        if(boss) boss.draw(ctx);
        player.draw(ctx);
    }
    requestAnimationFrame(update);
}

startBtn.onclick = start;
restartBtn.onclick = start;
victoryBtn.onclick = start;

// Kickoff
buildMap();
requestAnimationFrame(update);
