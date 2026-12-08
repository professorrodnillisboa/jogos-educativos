/* ============================================================
   TABULEIRO AMBIENTAL — game.js v2
   Ciência Makers | Prof. Rodnil
   ============================================================ */
'use strict';

const PLAYER_COLORS = ['#4caf50','#42a5f5','#ff7043','#ab47bc'];

// ── ESTADO ─────────────────────────────────────────────────
const G = {
    players: [],
    currentPlayer: 0,
    numPlayers: 2,
    phase: 'INTRO',
    currentQuestion: null,
    serialPort: null,
    serialConnected: false,
    diceValue: 0,
};

// ── ROTAÇÕES DO DADO POR NÚMERO ─────────────────────────────
const DICE_ROTATIONS = {
    1: 'show-1', 2: 'show-2', 3: 'show-3',
    4: 'show-4', 5: 'show-5', 6: 'show-6'
};

// ── INTRO ──────────────────────────────────────────────────
function initIntroScreen() {
    document.querySelectorAll('.player-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.player-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            G.numPlayers = parseInt(btn.dataset.n);
            renderNameFields();
        });
    });
    renderNameFields();
    document.getElementById('btn-start-game').addEventListener('click', startGame);
}

function renderNameFields() {
    const c = document.getElementById('player-names');
    c.innerHTML = '';
    for (let i = 0; i < G.numPlayers; i++) {
        const d = document.createElement('div');
        d.className = 'name-field';
        d.innerHTML = `
            <div class="token-dot" style="background:${PLAYER_COLORS[i]}"></div>
            <input type="text" id="name-p${i}" value="Jogador ${i+1}" maxlength="12">
        `;
        c.appendChild(d);
    }
}

// ── INICIAR JOGO ───────────────────────────────────────────
function startGame() {
    G.players = [];
    for (let i = 0; i < G.numPlayers; i++) {
        const inp = document.getElementById(`name-p${i}`);
        G.players.push({
            id: i,
            name: inp ? inp.value || `Jogador ${i+1}` : `Jogador ${i+1}`,
            color: PLAYER_COLORS[i],
            position: 0,
            score: 0,
        });
    }
    G.currentPlayer = 0;
    G.phase = 'DICE';
    showScreen('screen-game');
    renderHeaderPlayers();
    updateTurnIndicator();
    showView('view-dice');
    resetDiceVisual();
    setStatus('Pressione o dado para começar!');
}

// ── SCREENS & VIEWS ────────────────────────────────────────
function showScreen(id) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(id).classList.add('active');
}

function showView(id) {
    document.querySelectorAll('.game-view').forEach(v => v.classList.add('hidden'));
    document.getElementById(id).classList.remove('hidden');
}

// ── HEADER JOGADORES ───────────────────────────────────────
function renderHeaderPlayers() {
    const c = document.getElementById('header-players');
    c.innerHTML = '';
    G.players.forEach((p, i) => {
        const chip = document.createElement('div');
        chip.className = 'player-chip' + (i === G.currentPlayer ? ' active-chip' : '');
        chip.id = `chip-${i}`;
        chip.style.color = p.color;
        chip.innerHTML = `
            <div class="chip-dot" style="background:${p.color}"></div>
            <span>${p.name}</span>
            <span class="chip-pos">Casa ${p.position === 0 ? '-' : p.position >= 11 ? '🏆' : p.position} · ${p.score}pts</span>
        `;
        c.appendChild(chip);
    });
}

function updateTurnIndicator() {
    const p = G.players[G.currentPlayer];
    document.getElementById('turn-indicator').textContent = `▶ ${p.name}`;
    // Atualiza chips
    document.querySelectorAll('.player-chip').forEach((ch, i) => {
        ch.classList.toggle('active-chip', i === G.currentPlayer);
    });
}

// ── DADO ───────────────────────────────────────────────────
function resetDiceVisual() {
    const dice = document.getElementById('dice-3d');
    dice.className = 'dice-3d show-1';
    document.getElementById('dice-number').textContent = '';
    document.getElementById('dice-instruction').textContent =
        `Vez de ${G.players[G.currentPlayer].name} — Pressione o dado!`;
    document.getElementById('btn-roll').disabled = false;
}

function rollDice() {
    if (G.phase !== 'DICE') return;
    G.phase = 'ROLLING';
    document.getElementById('btn-roll').disabled = true;
    document.getElementById('dice-instruction').textContent = 'Rolando...';

    const dice = document.getElementById('dice-3d');
    dice.className = 'dice-3d rolling';

    // Rolagem por 1.4s, depois mostra resultado
    setTimeout(() => {
        G.diceValue = Math.floor(Math.random() * 6) + 1;
        dice.classList.remove('rolling');
        dice.className = `dice-3d ${DICE_ROTATIONS[G.diceValue]}`;

        document.getElementById('dice-number').textContent = G.diceValue;
        document.getElementById('dice-instruction').textContent =
            `Mova ${G.diceValue} casa${G.diceValue > 1 ? 's' : ''} no tabuleiro físico!`;

        G.phase = 'WAITING_MOVE';
        setStatus(`Dado: ${G.diceValue}! Mova a peça ${G.diceValue} casa${G.diceValue > 1 ? 's' : ''}.`);
    }, 1400);
}

// ── LDR DETECTADO ──────────────────────────────────────────
function ldrDetected(square) {
    if (G.phase !== 'WAITING_MOVE') return;
    if (square < 1 || square > 10) return;

    const p = G.players[G.currentPlayer];
    p.position = square;
    renderHeaderPlayers();
    updateTurnIndicator();

    if (p.position >= 11) { endGame(); return; }

    G.currentQuestion = getRandomQuestion();
    showQuiz(G.currentQuestion);
    G.phase = 'QUESTION';
    setStatus(`${p.name} na casa ${square} — responda a pergunta!`);
}

// ── QUIZ ───────────────────────────────────────────────────
function showQuiz(q) {
    showView('view-question');
    document.getElementById('quiz-topic').textContent = '📚 ' + q.topic.toUpperCase();
    document.getElementById('quiz-question').textContent = q.question;
    ['A','B','C','D'].forEach(o => {
        const btn = document.getElementById(`opt-${o}`);
        btn.className = 'opt-btn';
        btn.disabled = false;
        document.getElementById(`text-${o}`).textContent = q.options[o];
    });
}

// ── RESPOSTA ───────────────────────────────────────────────
function answer(opt) {
    if (G.phase !== 'QUESTION') return;
    G.phase = 'FEEDBACK';

    const q = G.currentQuestion;
    const p = G.players[G.currentPlayer];
    const correct = (opt === q.correct);

    // Feedback visual nas opções
    ['A','B','C','D'].forEach(o => {
        const btn = document.getElementById(`opt-${o}`);
        btn.disabled = true;
        if (o === q.correct) btn.classList.add('correct');
        else if (o === opt) btn.classList.add('wrong');
    });

    // Pausa para ver as cores, depois mostra feedback
    setTimeout(() => {
        showFeedback(correct, q, p);
        if (correct) {
            p.score += 10;
            p.position = Math.min(p.position + q.advance, 11);
            sendToArduino('CORRECT');
        } else {
            p.position = Math.max(p.position - q.retreat, 0);
            sendToArduino('WRONG');
        }
        renderHeaderPlayers();
        if (p.position >= 11) setTimeout(endGame, 2500);
    }, 700);
}

function showFeedback(correct, q, p) {
    const view = document.getElementById('view-feedback');
    view.className = 'game-view ' + (correct ? 'correct' : 'wrong');
    showView('view-feedback');

    document.getElementById('feedback-icon').textContent   = correct ? '🎉' : '😬';
    document.getElementById('feedback-title').textContent  = correct ? 'CORRETO!' : 'ERRADO!';
    document.getElementById('feedback-msg').textContent    = correct
        ? `Parabéns! Você acertou!`
        : `A resposta correta era ${q.correct}: "${q.options[q.correct]}"`;
    document.getElementById('feedback-move').textContent   = correct
        ? `✅ Avance ${q.advance} casa${q.advance > 1 ? 's' : ''} no tabuleiro!`
        : `❌ Volte ${q.retreat} casa${q.retreat > 1 ? 's' : ''} no tabuleiro!`;
}

// ── PRÓXIMO TURNO ──────────────────────────────────────────
function nextTurn() {
    G.currentPlayer = (G.currentPlayer + 1) % G.numPlayers;
    G.phase = 'DICE';
    document.getElementById('view-feedback').className = 'game-view hidden';
    showView('view-dice');
    renderHeaderPlayers();
    updateTurnIndicator();
    resetDiceVisual();
    setStatus(`Vez de ${G.players[G.currentPlayer].name}!`);
}

// ── FIM ────────────────────────────────────────────────────
function endGame() {
    G.phase = 'OVER';
    const sorted = [...G.players].sort((a,b) =>
        b.position !== a.position ? b.position - a.position : b.score - a.score
    );
    const w = sorted[0];
    document.getElementById('winner-title').textContent = '🏆 ' + w.name + ' venceu!';
    document.getElementById('winner-name').textContent  = 'Parabéns por defender o meio ambiente!';
    document.getElementById('final-scores').innerHTML = sorted.map((p,i) => `
        <div class="final-card" style="border-color:${p.color}">
            <div style="color:${p.color};font-weight:900">${['🥇','🥈','🥉'][i]||'·'} ${p.name}</div>
            <div style="font-size:0.8rem;color:#5a8a61">Casa ${p.position} · ${p.score}pts</div>
        </div>`).join('');
    showScreen('screen-gameover');
}

function restartGame() { G.phase = 'INTRO'; showScreen('screen-intro'); initIntroScreen(); }

// ── STATUS ─────────────────────────────────────────────────
function setStatus(msg) { document.getElementById('status-text').textContent = msg; }

// ── WEB SERIAL ─────────────────────────────────────────────
async function connectSerial() {
    if (!('serial' in navigator)) { setStatus('❌ Use Chrome ou Edge!'); return; }
    try {
        G.serialPort = await navigator.serial.requestPort();
        await G.serialPort.open({ baudRate: 9600 });
        G.serialConnected = true;
        ['serial-status','btn-serial-intro'].forEach(id => {
            const el = document.getElementById(id);
            if (el) { el.classList.add('connected'); el.innerHTML = '<i class="fa-solid fa-usb"></i> Arduino ✓'; }
        });
        readSerialLoop();
    } catch(e) { setStatus('❌ ' + e.message); }
}

async function readSerialLoop() {
    const decoder = new TextDecoderStream();
    G.serialPort.readable.pipeTo(decoder.writable);
    const reader = decoder.readable.getReader();
    let buf = '';
    try {
        while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            buf += value;
            const lines = buf.split('\n');
            buf = lines.pop();
            lines.forEach(l => {
                const msg = l.trim().toUpperCase();
                if (!msg || msg.startsWith('[LDR]')) return; // ignora debug
                handleSerial(msg);
            });
        }
    } catch(e) {
        G.serialConnected = false;
        setStatus('⚠️ Arduino desconectado.');
        document.getElementById('serial-status')?.classList.remove('connected');
    }
}

function handleSerial(msg) {
    if      (msg === 'START')    { 
        if (G.phase === 'INTRO') startGame(); 
        else if (G.phase === 'FEEDBACK') nextTurn();
    }
    else if (msg === 'END')      { endGame(); }
    else if (msg === 'DICE')     { rollDice(); }
    else if (msg.startsWith('LDR:')) {
        const n = parseInt(msg.split(':')[1]);
        if (!isNaN(n)) ldrDetected(n);
    }
    else if (msg.startsWith('ANSWER:')) {
        const opt = msg.split(':')[1];
        if ('ABCD'.includes(opt)) {
            document.querySelectorAll('.opt-btn').forEach(b => b.classList.remove('arduino-hover'));
            const btn = document.getElementById(`opt-${opt}`);
            if (btn) { btn.classList.add('arduino-hover'); setTimeout(() => answer(opt), 350); }
        }
    }
}

async function sendToArduino(cmd) {
    if (!G.serialConnected || !G.serialPort?.writable) return;
    try {
        const w = G.serialPort.writable.getWriter();
        await w.write(new TextEncoder().encode(cmd + '\n'));
        w.releaseLock();
    } catch(e) {}
}

// ── INIT ───────────────────────────────────────────────────
initIntroScreen();
