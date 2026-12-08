/**
 * Equações Aquáticas - Game Engine
 */

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const finalScoreEl = document.getElementById('final-score');
const gameOverEl = document.getElementById('game-over');
const overlayEl = document.getElementById('overlay');
const problemEl = document.getElementById('problem');
const problemDisplay = document.getElementById('equation-display');

// Load Assets
const fishImg = new Image();
fishImg.src = 'assets/fish.png';
const bgImg = new Image();
bgImg.src = 'assets/bg.png';

let assetsLoaded = 0;
fishImg.onload = () => assetsLoaded++;
bgImg.onload = () => assetsLoaded++;

// Game Constants
const GRAVITY = 0.4;
const JUMP_FORCE = -8;
const PIPE_SPEED = 3.5;
const PIPE_SPAWN_INTERVAL = 2000; // ms
const PIPE_WIDTH = 80;
const PORTAL_SIZE = 120;

let gameState = 'START'; // START, COUNTDOWN, PLAYING, GAMEOVER
let score = 0;
let fish = {
    x: 100,
    y: 0,
    velocity: 0,
    width: 60,
    height: 45,
    rotation: 0,
    targetY: 0 // For floating effect
};

let pipes = [];
let currentEquation = { problem: '', answer: 0 };
let lastPipeTime = 0;
let backgroundX = 0;

function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    fish.y = canvas.height / 2;
}

window.addEventListener('resize', resize);
resize();

// --- Logic: Equations ---
function generateEquation() {
    const x = Math.floor(Math.random() * 10) + 1; // 1 to 10
    const a = Math.floor(Math.random() * 5) + 1; // 1 to 5
    const b = Math.floor(Math.random() * 10);     // 0 to 9
    const c = a * x + b;
    
    currentEquation = {
        problem: `${a}x + ${b} = ${c}`,
        answer: x
    };
    
    problemEl.innerText = currentEquation.problem;
    problemDisplay.classList.remove('hidden');
}

function spawnPipe() {
    const gapPosition = Math.random() * (canvas.height - 300) + 150;
    const isCorrectOnTop = Math.random() > 0.5;
    
    let wrongAnswer = currentEquation.answer + (Math.random() > 0.5 ? 1 : -1);
    if (wrongAnswer < 0) wrongAnswer = currentEquation.answer + 2;

    pipes.push({
        x: canvas.width,
        gapY: gapPosition,
        passed: false,
        topValue: isCorrectOnTop ? currentEquation.answer : wrongAnswer,
        bottomValue: isCorrectOnTop ? wrongAnswer : currentEquation.answer,
        isTopCorrect: isCorrectOnTop
    });
}

// --- Game Loop ---
function update(time) {
    if (gameState === 'START') {
        // Floating effect on start screen
        fish.y = (canvas.height / 2) + Math.sin(time / 500) * 20;
        backgroundX -= 1;
        if (backgroundX <= -canvas.width) backgroundX = 0;
        return;
    }
    
    if (gameState === 'COUNTDOWN') {
        backgroundX -= 1;
        if (backgroundX <= -canvas.width) backgroundX = 0;
        return;
    }

    if (gameState !== 'PLAYING') return;

    // Hand Jump Detection
    if (window.getHandJumpInfo && window.getHandJumpInfo()) {
        fish.velocity = JUMP_FORCE;
    }

    // Fish Physics
    fish.velocity += GRAVITY;
    fish.y += fish.velocity;
    fish.rotation = Math.min(Math.PI / 4, Math.max(-Math.PI / 4, fish.velocity * 0.1));

    // Bounds Check
    if (fish.y + fish.height > canvas.height || fish.y < 0) {
        endGame();
    }

    // Pipe Management
    if (time - lastPipeTime > PIPE_SPAWN_INTERVAL) {
        spawnPipe();
        lastPipeTime = time;
    }

    pipes.forEach((pipe, index) => {
        pipe.x -= PIPE_SPEED;

        // Collision Detection
        const hitBoxBuffer = 10;
        if (
            fish.x + fish.width - hitBoxBuffer > pipe.x &&
            fish.x + hitBoxBuffer < pipe.x + PIPE_WIDTH
        ) {
            // Check if fish is NOT in the gap (hitting the portals/walls)
            const inTopPortal = fish.y < pipe.gapY - 60 && fish.y > pipe.gapY - 180;
            const inBottomPortal = fish.y > pipe.gapY + 60 && fish.y < pipe.gapY + 180;

            if (inTopPortal || inBottomPortal) {
                // Potential pass - wait for x transition
            } else {
                endGame();
            }
        }

        // Score Detection
        if (!pipe.passed && pipe.x < fish.x) {
            const passedTop = fish.y < pipe.gapY;
            if ((passedTop && pipe.isTopCorrect) || (!passedTop && !pipe.isTopCorrect)) {
                score++;
                scoreEl.innerText = score;
                generateEquation();
                // Flash green
                document.body.classList.add('correct-flash');
                setTimeout(() => document.body.classList.remove('correct-flash'), 500);
            } else {
                endGame();
            }
            pipe.passed = true;
        }

        // Remove old pipes
        if (pipe.x + PIPE_WIDTH < 0) {
            pipes.splice(index, 1);
        }
    });

    backgroundX -= PIPE_SPEED * 0.5;
    if (backgroundX <= -canvas.width) backgroundX = 0;
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw Background
    if (bgImg.complete && bgImg.naturalWidth !== 0) {
        ctx.drawImage(bgImg, backgroundX, 0, canvas.width, canvas.height);
        ctx.drawImage(bgImg, backgroundX + canvas.width, 0, canvas.width, canvas.height);
    } else {
        ctx.fillStyle = '#0a4d8c';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    // Draw Pipes/Portals
    pipes.forEach(pipe => {
        drawPortal(pipe.x, pipe.gapY - 120, pipe.topValue);
        drawPortal(pipe.x, pipe.gapY + 120, pipe.bottomValue);
    });

    // Draw Fish
    ctx.save();
    ctx.translate(fish.x + fish.width / 2, fish.y + fish.height / 2);
    ctx.rotate(fish.rotation);
    
    if (fishImg.complete && fishImg.naturalWidth !== 0) {
        ctx.drawImage(fishImg, -fish.width / 2, -fish.height / 2, fish.width, fish.height);
    } else {
        // Fallback fish (Orange Rectangle)
        ctx.fillStyle = '#ff9d00';
        ctx.fillRect(-fish.width / 2, -fish.height / 2, fish.width, fish.height);
    }
    ctx.restore();

    requestAnimationFrame((time) => {
        update(time);
        draw();
    });
}

function drawPortal(x, y, value) {
    // Portal Circle
    const grad = ctx.createRadialGradient(x + 40, y, 10, x + 40, y, 60);
    grad.addColorStop(0, 'rgba(0, 210, 255, 0.8)');
    grad.addColorStop(1, 'rgba(0, 210, 255, 0.2)');
    
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x + 40, y, 60, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Answer Text
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 30px Outfit';
    ctx.textAlign = 'center';
    ctx.fillText(value, x + 40, y + 10);
}

function startGame() {
    overlayEl.classList.add('hidden');
    gameOverEl.classList.add('hidden');
    
    // Countdown sequence
    gameState = 'COUNTDOWN';
    const countdownEl = document.getElementById('countdown');
    const countdownText = document.getElementById('countdown-text');
    countdownEl.classList.remove('hidden');
    
    let count = 3;
    countdownText.innerText = count;
    
    const interval = setInterval(() => {
        count--;
        if (count > 0) {
            countdownText.innerText = count;
        } else if (count === 0) {
            countdownText.innerText = "JÁ!";
        } else {
            clearInterval(interval);
            countdownEl.classList.add('hidden');
            
            // Actually start the physics
            gameState = 'PLAYING';
            score = 0;
            scoreEl.innerText = '0';
            pipes = [];
            fish.y = canvas.height / 2;
            fish.velocity = 0;
            lastPipeTime = performance.now();
            generateEquation();
        }
    }, 1000);
}

function endGame() {
    gameState = 'GAMEOVER';
    finalScoreEl.innerText = score;
    gameOverEl.classList.remove('hidden');
}

// Controls
document.getElementById('start-btn').onclick = startGame;
document.getElementById('restart-btn').onclick = startGame;

// Spacebar fallback
window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && gameState === 'PLAYING') {
        fish.velocity = JUMP_FORCE;
    }
});

draw();
