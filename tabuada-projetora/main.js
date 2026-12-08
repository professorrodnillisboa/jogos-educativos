// ========================================
// TABUADA PROJETORA — Ciência Makers
// Física manual no rAF + MediaPipe Hands
// ========================================

// ===== CANVAS =====
const canvas  = document.getElementById('game-canvas');
const ctx     = canvas.getContext('2d');
const preview = document.getElementById('camera-preview');
const pCtx    = preview.getContext('2d');
const video   = document.getElementById('webcam');

function resize() {
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
}
resize();
window.addEventListener('resize', resize);

// ===== CONSTANTES FÍSICA =====
const GRAVITY     = 0.18;   // aceleração por frame
const FRICTION    = 0.998;  // amortecimento horizontal suave
const HAND_RADIUS = 72;     // px — zona de captura da mão
const BALL_RADIUS_MIN = 38;
const BALL_RADIUS_MAX = 52;

// ===== ESTADO DO JOGO =====
const STATE = { MENU: 'menu', PLAYING: 'playing', GAMEOVER: 'gameover' };
let state           = STATE.MENU;
let score           = 10;
let mirrorCamera    = true;
let speedMult       = 1.0;
let cameraReady      = false;
let questionInterval = null;
let ballSpawnInterval= null;
let spawnCounter     = 0;
const Q_INTERVAL     = 10000; // ms entre perguntas
const SPAWN_RATE     = 1200;  // ms entre cada bolinha

// Bolinhas — array de objetos simples (física manual)
let balls = [];

// Mãos detectadas pelo MediaPipe
let hands = []; // [{ x, y }, ...]

// Efeitos visuais
let particles    = [];
let floatTexts   = [];
let flashes      = [];

// Pergunta atual
let currentQ = null;

// ===== TABUADA =====
function gerarPergunta() {
    const a = Math.floor(Math.random() * 9) + 2;
    const b = Math.floor(Math.random() * 10) + 1;
    return { a, b, correct: a * b, text: `${a} × ${b} = ?` };
}

function gerarErradas(correct, n = 4) {
    const set = new Set();
    while (set.size < n) {
        let v = correct + Math.floor(Math.random() * 22) - 11;
        if (v < 1) v = 1;
        if (v !== correct) set.add(v);
    }
    return [...set];
}

// ===== SPAWNAR UMA BOLINHA =====
function spawnOneBall() {
    if (!currentQ || state !== STATE.PLAYING) return;
    spawnCounter++;
    // A cada 4 bolinhas, 1 é a resposta correta
    const isCorrect = (spawnCounter % 4 === 0);
    const num = isCorrect ? currentQ.correct : gerarUmaErrada(currentQ.correct);
    const r   = BALL_RADIUS_MIN + Math.random() * (BALL_RADIUS_MAX - BALL_RADIUS_MIN);
    const margin = canvas.width * 0.08;
    const x   = margin + Math.random() * (canvas.width - margin * 2);
    const vy  = (2.5 + Math.random() * 1.5) * speedMult;
    const vx  = (Math.random() - 0.5) * 1.5;
    balls.push({ x, y: -r - 10, vx, vy, r, num, isCorrect, caught: false });
}

function gerarUmaErrada(correct) {
    let v;
    do {
        v = correct + Math.floor(Math.random() * 20) - 10;
        if (v < 1) v = 1;
    } while (v === correct);
    return v;
}

// ===== PRÓXIMA RODADA (só troca a pergunta) =====
function proximaRodada() {
    currentQ = gerarPergunta();
    spawnCounter = 0; // reset para garantir que nova correta aparecerá logo
    document.getElementById('question-text').textContent = currentQ.text;
    // as bolinhas já estão caindo continuamente — não precisa fazer nada mais
}

// ===== INICIAR JOGO =====
function iniciarJogo() {
    score  = 10;
    balls  = [];
    particles  = [];
    floatTexts = [];
    flashes    = [];

    document.getElementById('start-screen').style.display    = 'none';
    document.getElementById('gameover-screen').style.display = 'none';
    document.getElementById('hud').style.display = 'flex';
    preview.style.display = 'block';
    state = STATE.PLAYING;

    atualizarHUD();

    // Primeira pergunta + spawn contínuo de bolinhas
    setTimeout(() => {
        proximaRodada();

        // Bolinhas caem continuamente — uma a cada SPAWN_RATE ms
        if (ballSpawnInterval) clearInterval(ballSpawnInterval);
        ballSpawnInterval = setInterval(spawnOneBall, SPAWN_RATE);

        // Pergunta muda a cada Q_INTERVAL
        if (questionInterval) clearInterval(questionInterval);
        questionInterval = setInterval(() => {
            if (state === STATE.PLAYING) proximaRodada();
        }, Q_INTERVAL);
    }, 800);
}

function gameOver(vitoria = false) {
    state = STATE.GAMEOVER;
    if (questionInterval)  clearInterval(questionInterval);
    if (ballSpawnInterval) clearInterval(ballSpawnInterval);
    document.getElementById('gameover-screen').style.display = 'flex';
    document.getElementById('final-score-text').textContent = vitoria
        ? '🏆 PARABÉNS! Você chegou a 100 pontos!'
        : `💀 Game Over! Seus pontos chegaram a zero.`;
}

// ===== ATUALIZAR FÍSICA DAS BOLINHAS =====
function updateBalls() {
    for (let i = balls.length - 1; i >= 0; i--) {
        const b = balls[i];
        if (b.caught) { balls.splice(i, 1); continue; }

        // Física simples
        b.vy += GRAVITY;
        b.vx *= FRICTION;
        b.x  += b.vx;
        b.y  += b.vy;

        // Remover se saiu da tela
        if (b.y > canvas.height + 120 || b.x < -120 || b.x > canvas.width + 120) {
            balls.splice(i, 1);
        }
    }
}

// ===== COLISÃO MÃO × BOLINHA =====
function verificarMaos() {
    if (state !== STATE.PLAYING) return;
    for (let i = balls.length - 1; i >= 0; i--) {
        const b = balls[i];
        if (b.caught) continue;
        for (const h of hands) {
            const dist = Math.hypot(b.x - h.x, b.y - h.y);
            if (dist < b.r + HAND_RADIUS) {
                b.caught = true;
                if (b.isCorrect) {
                    score += 10;
                    spawnParticles(b.x, b.y, '#00ff88', '#00ffcc', 24);
                    flashes.push({ color: '#00ff44', alpha: 0.3, decay: 0.045 });
                    floatTexts.push({ x: b.x, y: b.y, text: '+10', color: '#00ff88', life: 1, vy: -2.5 });
                    if (score >= 100) { setTimeout(() => gameOver(true), 400); }
                } else {
                    score -= 5;
                    spawnParticles(b.x, b.y, '#ff4466', '#ff9900', 16);
                    flashes.push({ color: '#ff2244', alpha: 0.3, decay: 0.045 });
                    floatTexts.push({ x: b.x, y: b.y, text: '-5', color: '#ff4466', life: 1, vy: -2.5 });
                    if (score <= 0) { score = 0; setTimeout(() => gameOver(false), 400); }
                }
                atualizarHUD();
                break;
            }
        }
    }
}

// ===== HUD =====
function atualizarHUD() {
    const sv = document.getElementById('score-value');
    sv.textContent = score;
    sv.classList.remove('bump');
    void sv.offsetWidth;
    sv.classList.add('bump');
}

// ===== EFEITOS VISUAIS =====
function spawnParticles(x, y, c1, c2, n) {
    for (let i = 0; i < n; i++) {
        const a = (Math.PI * 2 / n) * i;
        const s = 3 + Math.random() * 5;
        particles.push({
            x, y,
            vx: Math.cos(a) * s, vy: Math.sin(a) * s,
            color: Math.random() > 0.5 ? c1 : c2,
            size: 4 + Math.random() * 5,
            life: 1, decay: 0.022 + Math.random() * 0.015,
        });
    }
}

// ===== DESENHO =====
function drawBg() {
    ctx.fillStyle = '#050a18';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    // Grid de pontos
    ctx.fillStyle = 'rgba(0,212,255,0.04)';
    for (let x = 0; x < canvas.width; x += 40)
        for (let y = 0; y < canvas.height; y += 40) {
            ctx.beginPath();
            ctx.arc(x, y, 1, 0, Math.PI * 2);
            ctx.fill();
        }
}

function drawBalls() {
    for (const b of balls) {
        const { x, y, r } = b;
        ctx.save();
        ctx.translate(x, y);

        // Aura
        const aura = ctx.createRadialGradient(0, 0, r * 0.3, 0, 0, r * 1.8);
        aura.addColorStop(0, 'rgba(0,212,255,0.2)');
        aura.addColorStop(1, 'rgba(0,212,255,0)');
        ctx.fillStyle = aura;
        ctx.beginPath(); ctx.arc(0, 0, r * 1.8, 0, Math.PI * 2); ctx.fill();

        // Corpo
        const grd = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.05, 0, 0, r);
        grd.addColorStop(0, '#dff0ff');
        grd.addColorStop(0.45, '#3aafff');
        grd.addColorStop(1, '#003a99');
        ctx.shadowColor = '#00aaff';
        ctx.shadowBlur  = 18;
        ctx.fillStyle   = grd;
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur  = 0;

        // Brilho
        ctx.fillStyle = 'rgba(255,255,255,0.38)';
        ctx.beginPath();
        ctx.ellipse(-r * 0.22, -r * 0.32, r * 0.32, r * 0.18, -0.4, 0, Math.PI * 2);
        ctx.fill();

        // Número
        ctx.fillStyle    = '#fff';
        ctx.font         = `bold ${Math.round(r * 0.82)}px 'Orbitron', monospace`;
        ctx.textAlign    = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowColor  = '#000';
        ctx.shadowBlur   = 5;
        ctx.fillText(b.num, 0, 0);
        ctx.shadowBlur = 0;
        ctx.restore();
    }
}

function drawHands() {
    for (const h of hands) {
        ctx.save();
        ctx.strokeStyle = 'rgba(0,255,136,0.9)';
        ctx.lineWidth   = 3;
        ctx.shadowColor = '#00ff88';
        ctx.shadowBlur  = 28;
        ctx.beginPath(); ctx.arc(h.x, h.y, HAND_RADIUS, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = 'rgba(0,255,136,0.25)';
        ctx.beginPath(); ctx.arc(h.x, h.y, HAND_RADIUS * 0.35, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    }
}

function drawParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx; p.y += p.vy; p.vy += 0.12;
        p.life -= p.decay;
        if (p.life <= 0) { particles.splice(i, 1); continue; }
        ctx.save();
        ctx.globalAlpha = p.life;
        ctx.fillStyle   = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur  = 8;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    }
}

function drawFloatTexts() {
    for (let i = floatTexts.length - 1; i >= 0; i--) {
        const t = floatTexts[i];
        t.y += t.vy; t.life -= 0.022;
        if (t.life <= 0) { floatTexts.splice(i, 1); continue; }
        ctx.save();
        ctx.globalAlpha    = t.life;
        ctx.font           = "bold 30px 'Orbitron', monospace";
        ctx.fillStyle      = t.color;
        ctx.textAlign      = 'center';
        ctx.shadowColor    = t.color;
        ctx.shadowBlur     = 16;
        ctx.fillText(t.text, t.x, t.y);
        ctx.restore();
    }
}

function drawFlashes() {
    for (let i = flashes.length - 1; i >= 0; i--) {
        const f = flashes[i];
        ctx.save();
        ctx.globalAlpha = f.alpha;
        ctx.fillStyle   = f.color;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.restore();
        f.alpha -= f.decay;
        if (f.alpha <= 0) flashes.splice(i, 1);
    }
}

function drawPreview() {
    if (!video.readyState || video.readyState < 2) return;
    const pw = preview.width, ph = preview.height;
    pCtx.save();
    if (mirrorCamera) { pCtx.scale(-1, 1); pCtx.drawImage(video, -pw, 0, pw, ph); }
    else pCtx.drawImage(video, 0, 0, pw, ph);
    const sx = pw / canvas.width, sy = ph / canvas.height;
    for (const h of hands) {
        pCtx.strokeStyle = '#00ff88'; pCtx.lineWidth = 2;
        pCtx.beginPath(); pCtx.arc(h.x * sx, h.y * sy, 9, 0, Math.PI * 2); pCtx.stroke();
    }
    pCtx.restore();
}

// ===== GAME LOOP 100% rAF =====
function loop() {
    requestAnimationFrame(loop);

    drawBg();

    if (state === STATE.PLAYING) {
        updateBalls();
        verificarMaos();
    }

    drawBalls();
    drawHands();
    drawParticles();
    drawFloatTexts();
    drawFlashes();
    drawPreview();
}
loop();

// ===== MEDIAPIPE HANDS (leve) =====
const mpHands = new Hands({
    locateFile: f => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${f}`
});
mpHands.setOptions({
    maxNumHands: 2,
    modelComplexity: 1,
    minDetectionConfidence: 0.55,
    minTrackingConfidence: 0.5,
});
mpHands.onResults(results => {
    hands = [];
    if (!results.multiHandLandmarks) return;
    for (const lms of results.multiHandLandmarks) {
        // Centro da palma = média de pontos-chave
        const pts = [0, 5, 9, 13, 17];
        let cx = 0, cy = 0;
        for (const p of pts) { cx += lms[p].x; cy += lms[p].y; }
        cx /= pts.length; cy /= pts.length;
        const x = mirrorCamera ? (1 - cx) * canvas.width : cx * canvas.width;
        const y = cy * canvas.height;
        hands.push({ x, y });
    }
});

// Camera utility do MediaPipe (necessário para inicializar o modelo)
let lastSend = 0;
const camera = new Camera(video, {
    onFrame: async () => {
        const now = Date.now();
        if (now - lastSend > 85) {  // throttle a ~12fps
            lastSend = now;
            await mpHands.send({ image: video });
        }
    },
    width: 1280, height: 720,
});
camera.start().then(() => {
    cameraReady = true;
    const st = document.getElementById('camera-status');
    st.textContent = '✅ Câmera pronta!';
    st.style.animation = 'none';
    st.style.color = '#00ff88';
    const btn = document.getElementById('start-btn');
    btn.disabled    = false;
    btn.textContent = 'INICIAR JOGO';
    preview.width   = 220;
    preview.height  = 140;
}).catch(err => {
    document.getElementById('camera-status').textContent = '❌ Câmera não encontrada.';
    console.error(err);
});

// ===== UI =====
document.getElementById('start-btn').addEventListener('click', () => { if (cameraReady) iniciarJogo(); });
document.getElementById('restart-btn').addEventListener('click', iniciarJogo);
document.getElementById('mirror-check').addEventListener('change', e => { mirrorCamera = e.target.checked; });

const slider = document.getElementById('speed-slider');
slider.addEventListener('input', e => {
    speedMult = parseFloat(e.target.value) * 0.4;
    document.getElementById('speed-val').textContent = e.target.value;
});
speedMult = parseFloat(slider.value) * 0.4;

document.getElementById('hud').style.display = 'none';
