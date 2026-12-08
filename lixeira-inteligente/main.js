/* ============================================================
   LIXEIRA INTELIGENTE — main.js  (v2 — scan contínuo)
   Ciência Makers | Prof. Rodnil

   LÓGICA:
   - Câmera inicia automaticamente ao abrir a página
   - COCO-SSD escaneia a cada ~400ms (sem parar)
   - Quando detecta objeto no frame → classifica na hora
   - Quando não detecta nada → mostra "Aguardando..."
   - Arduino é OPCIONAL — funciona 100% sem ele
   - Se Arduino conectado: envia "R" ou "N" automaticamente
   ============================================================ */

'use strict';

// ── CONFIGURAÇÕES ──────────────────────────────────────────
const CFG = {
    SCAN_INTERVAL_MS:  400,    // Escaneia a cada 400ms
    MIN_CONFIDENCE:    0.45,   // Confiança mínima para considerar a detecção
    IDLE_AFTER_MS:     2000,   // Volta ao "aguardando" se nada detectado por 2s
    SERIAL_BAUD:       9600,
};

// ── MAPA DE CLASSIFICAÇÃO ──────────────────────────────────
// true  = reciclável   false = não reciclável
const RECYCLABLE = {
    'bottle': true, 'wine glass': true, 'cup': true, 'bowl': true,
    'vase': true, 'book': true, 'scissors': true, 'cell phone': true,
    'laptop': true, 'keyboard': true, 'mouse': true, 'remote': true,
    'tv': true, 'fork': true, 'knife': true, 'spoon': true,
    'banana': false, 'apple': false, 'orange': false, 'broccoli': false,
    'carrot': false, 'hot dog': false, 'pizza': false, 'sandwich': false,
    'cake': false, 'donut': false, 'handbag': false, 'backpack': false,
};

const PT = {
    'bottle':'Garrafa','wine glass':'Taça/Vidro','cup':'Copo','bowl':'Tigela',
    'vase':'Vaso','book':'Livro/Papel','scissors':'Tesoura','cell phone':'Celular',
    'laptop':'Notebook','keyboard':'Teclado','mouse':'Mouse','remote':'Controle',
    'tv':'Televisão','fork':'Garfo','knife':'Faca','spoon':'Colher',
    'banana':'Banana','apple':'Maçã','orange':'Laranja','broccoli':'Brócolis',
    'carrot':'Cenoura','hot dog':'Hot dog','pizza':'Pizza','sandwich':'Sanduíche',
    'cake':'Bolo','donut':'Rosquinha','handbag':'Bolsa','backpack':'Mochila',
};

// ── ESTADO GLOBAL ──────────────────────────────────────────
const S = {
    model: null,
    cameraOn: false,
    stream: null,
    scanTimer: null,
    idleTimer: null,
    lastDetection: null,    // último objeto detectado
    lastIsRecyclable: null,
    isIdle: true,
    serialPort: null,
    serialConnected: false,
    counts: { recycle: 0, trash: 0, total: 0, servo: 0 },
};

// ── DOM ────────────────────────────────────────────────────
const $video    = document.getElementById('webcam');
const $canvas   = document.getElementById('overlay-canvas');
const $ctx      = $canvas.getContext('2d');
const $modelSt  = document.getElementById('model-status');
const $serialSt = document.getElementById('serial-status');
const $badge    = document.getElementById('live-badge');
const $badgeIco = document.getElementById('badge-icon');
const $badgeLbl = document.getElementById('badge-label');
const $scanRing = document.getElementById('scan-ring');
const $decCard  = document.getElementById('decision-card');
const $decIco   = document.getElementById('decision-icon');
const $decLbl   = document.getElementById('decision-label');
const $decObj   = document.getElementById('decision-object');
const $decConf  = document.getElementById('decision-confidence');
const $servoInf = document.getElementById('servo-info');
const $detList  = document.getElementById('detections-list');
const $serialLog= document.getElementById('serial-log');
const $histList = document.getElementById('history-list');
const $btnCam   = document.getElementById('btn-camera');
const $cntR     = document.getElementById('cnt-recycle');
const $cntT     = document.getElementById('cnt-trash');
const $cntTot   = document.getElementById('cnt-total');
const $cntSrv   = document.getElementById('cnt-servo');

// ── CARREGAR MODELO ────────────────────────────────────────
async function loadModel() {
    logSerial('⏳ Carregando modelo COCO-SSD...', 'yellow');
    $modelSt.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Carregando IA...';
    try {
        S.model = await cocoSsd.load({ base: 'mobilenet_v2' });
        $modelSt.innerHTML = '<i class="fa-solid fa-brain"></i> IA Pronta ✓';
        $modelSt.classList.add('ready');
        logSerial('✅ Modelo COCO-SSD pronto!', 'green');
        // Inicia câmera automaticamente após o modelo carregar
        startCamera();
    } catch (e) {
        $modelSt.innerHTML = '❌ Erro no modelo';
        $modelSt.classList.add('error');
        logSerial('❌ Falha ao carregar modelo: ' + e.message, 'red');
    }
}

// ── CÂMERA ────────────────────────────────────────────────
async function startCamera() {
    if (S.cameraOn) return;
    logSerial('📷 Iniciando câmera...', 'yellow');
    try {
        S.stream = await navigator.mediaDevices.getUserMedia({
            video: {
                facingMode: 'environment',
                width: { ideal: 1280 }, height: { ideal: 720 }
            }
        });
        $video.srcObject = S.stream;
        await new Promise(r => $video.onloadedmetadata = r);
        await $video.play();
        S.cameraOn = true;

        $btnCam.innerHTML = '<i class="fa-solid fa-circle-check"></i> Câmera Ativa';
        $btnCam.disabled = true;
        $btnCam.style.background = '#00e676';

        window.addEventListener('resize', resizeCanvas);
        resizeCanvas();
        logSerial('✅ Câmera ativa! Scan contínuo iniciado.', 'green');

        // INICIA SCAN CONTÍNUO
        startContinuousScan();

    } catch (e) {
        logSerial('❌ Câmera: ' + e.message, 'red');
        $btnCam.disabled = false;
    }
}

function resizeCanvas() {
    const r = $video.getBoundingClientRect();
    $canvas.width  = r.width;
    $canvas.height = r.height;
}

// ── SCAN CONTÍNUO ─────────────────────────────────────────
// Roda a cada CFG.SCAN_INTERVAL_MS. Não trava a UI.
function startContinuousScan() {
    if (S.scanTimer) clearInterval(S.scanTimer);
    S.scanTimer = setInterval(runScan, CFG.SCAN_INTERVAL_MS);
}

async function runScan() {
    if (!S.model || !S.cameraOn || $video.readyState < 2) return;

    try {
        // Pulsa o anel de scan visualmente
        pulseScanRing();

        const preds = await S.model.detect($video);

        // Filtra só predições acima do mínimo de confiança
        const valid = preds.filter(p => p.score >= CFG.MIN_CONFIDENCE);

        drawDetections(valid);
        updateDetectionList(valid);

        if (valid.length === 0) {
            // Nada detectado — agenda idle
            scheduleIdle();
        } else {
            // Tem objeto! Pega o mais confiante
            const best = valid.reduce((a, b) => a.score > b.score ? a : b);
            handleDetection(best);
            clearIdleTimer();
        }

    } catch (e) { /* ignora erros de frame isolado */ }
}

// ── LIDA COM DETECÇÃO ─────────────────────────────────────
function handleDetection(pred) {
    const isRecyclable = RECYCLABLE[pred.class];  // pode ser true, false, ou undefined
    const name = PT[pred.class] || pred.class;
    const conf = Math.round(pred.score * 100);

    // Evita repetir o mesmo resultado se o objeto não mudou
    const isSame = S.lastDetection === pred.class && S.lastIsRecyclable === isRecyclable;
    S.lastDetection = pred.class;
    S.lastIsRecyclable = isRecyclable;
    S.isIdle = false;

    // Atualiza badge ao vivo
    updateBadge(pred.class, isRecyclable);

    // Atualiza decisão
    showDecision(isRecyclable, pred.class, pred.score);

    // Só contabiliza e envia ao Arduino se mudou
    if (!isSame) {
        addHistory(isRecyclable, pred.class, conf);
        sendCommandIfConnected(isRecyclable);
    }
}

// ── IDLE — quando nada é detectado por IDLE_AFTER_MS ──────
function scheduleIdle() {
    if (S.idleTimer) return; // já agendado
    S.idleTimer = setTimeout(() => {
        if (S.isIdle) return;
        S.isIdle = true;
        S.lastDetection = null;
        S.lastIsRecyclable = null;
        resetToIdle();
    }, CFG.IDLE_AFTER_MS);
}

function clearIdleTimer() {
    if (S.idleTimer) {
        clearTimeout(S.idleTimer);
        S.idleTimer = null;
    }
}

function resetToIdle() {
    $badge.className = 'live-badge';
    $badgeIco.textContent = '🔍';
    $badgeLbl.textContent = 'Aguardando objeto...';

    $decCard.className = 'decision-card';
    $decIco.textContent = '🔍';
    $decLbl.textContent = 'AGUARDANDO';
    $decObj.textContent = 'Nenhum objeto na esteira';
    $decConf.textContent = '';
    $servoInf.textContent = '';

    $detList.innerHTML = '<div class="no-detect">Esteira limpa — aguardando...</div>';
    $ctx.clearRect(0, 0, $canvas.width, $canvas.height);
}

// ── BADGE AO VIVO ─────────────────────────────────────────
function updateBadge(cls, isRecyclable) {
    const name = PT[cls] || cls;
    if (isRecyclable === true) {
        $badge.className = 'live-badge recycle';
        $badgeIco.textContent = '♻️';
        $badgeLbl.textContent = name + ' — RECICLÁVEL';
    } else if (isRecyclable === false) {
        $badge.className = 'live-badge trash';
        $badgeIco.textContent = '🗑️';
        $badgeLbl.textContent = name + ' — REJEITO';
    } else {
        $badge.className = 'live-badge unknown';
        $badgeIco.textContent = '❓';
        $badgeLbl.textContent = name + ' — INDEFINIDO';
    }
}

// ── DECISÃO ───────────────────────────────────────────────
function showDecision(isRecyclable, cls, score) {
    const name = PT[cls] || cls;
    $decObj.textContent = name;
    $decConf.textContent = `Confiança: ${Math.round(score * 100)}%`;
    $decCard.className = 'decision-card';

    if (isRecyclable === true) {
        $decCard.classList.add('recycle');
        $decIco.textContent = '♻️';
        $decLbl.textContent = 'RECICLÁVEL';
        $servoInf.textContent = '⚙️ Servo → 60° (desvia para reciclagem)';
    } else if (isRecyclable === false) {
        $decCard.classList.add('trash');
        $decIco.textContent = '🗑️';
        $decLbl.textContent = 'NÃO RECICLÁVEL';
        $servoInf.textContent = '⚙️ Servo mantém posição (passa direto)';
    } else {
        $decCard.classList.add('unknown');
        $decIco.textContent = '❓';
        $decLbl.textContent = 'INDEFINIDO';
        $servoInf.textContent = '⚠️ Objeto não catalogado → passa direto';
    }
}

// ── DESENHAR DETECÇÕES ────────────────────────────────────
function drawDetections(preds) {
    $ctx.clearRect(0, 0, $canvas.width, $canvas.height);
    if (!preds.length) return;

    const sx = $canvas.width  / $video.videoWidth;
    const sy = $canvas.height / $video.videoHeight;

    preds.forEach(pred => {
        const [x, y, w, h] = pred.bbox;
        const isR  = RECYCLABLE[pred.class];
        const color = isR === true  ? '#00e676' :
                      isR === false ? '#ff5252' : '#ffd740';
        const cx = x * sx, cy = y * sy, cw = w * sx, ch = h * sy;

        // Sombra neon
        $ctx.shadowColor = color;
        $ctx.shadowBlur  = 12;
        $ctx.strokeStyle = color;
        $ctx.lineWidth   = 2.5;
        $ctx.strokeRect(cx, cy, cw, ch);
        $ctx.shadowBlur  = 0;

        // Cantos destacados
        drawCorners($ctx, cx, cy, cw, ch, color);

        // Label
        const label = `${PT[pred.class] || pred.class}  ${Math.round(pred.score * 100)}%`;
        $ctx.font = 'bold 13px Inter, sans-serif';
        const tw = $ctx.measureText(label).width + 14;
        $ctx.fillStyle = color + 'dd';
        roundRect($ctx, cx, cy - 24, tw, 22, 5);
        $ctx.fillStyle = '#000';
        $ctx.fillText(label, cx + 7, cy - 8);
    });
}

function drawCorners(ctx, x, y, w, h, color) {
    const L = 16;
    ctx.strokeStyle = color;
    ctx.lineWidth   = 3;
    ctx.shadowColor = color;
    ctx.shadowBlur  = 6;
    [[x,y,1,1],[x+w,y,-1,1],[x,y+h,1,-1],[x+w,y+h,-1,-1]].forEach(([px,py,dx,dy]) => {
        ctx.beginPath();
        ctx.moveTo(px + dx*L, py);
        ctx.lineTo(px, py);
        ctx.lineTo(px, py + dy*L);
        ctx.stroke();
    });
    ctx.shadowBlur = 0;
}

function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x+r, y);
    ctx.lineTo(x+w-r, y);
    ctx.quadraticCurveTo(x+w, y, x+w, y+r);
    ctx.lineTo(x+w, y+h-r);
    ctx.quadraticCurveTo(x+w, y+h, x+w-r, y+h);
    ctx.lineTo(x+r, y+h);
    ctx.quadraticCurveTo(x, y+h, x, y+h-r);
    ctx.lineTo(x, y+r);
    ctx.quadraticCurveTo(x, y, x+r, y);
    ctx.closePath();
    ctx.fill();
}

// ── LISTA DE DETECÇÕES ────────────────────────────────────
function updateDetectionList(preds) {
    if (!preds.length) {
        $detList.innerHTML = '<div class="no-detect">Nenhum objeto no frame</div>';
        return;
    }
    $detList.innerHTML = preds.map(p => {
        const isR = RECYCLABLE[p.class];
        const cls = isR === true ? 'recycle' : isR === false ? 'trash' : 'unknown';
        const name = PT[p.class] || p.class;
        const icon = isR === true ? '♻️' : isR === false ? '🗑️' : '❓';
        return `<div class="detect-item ${cls}">
            <span>${icon}</span>
            <span class="d-label">${name}</span>
            <span class="d-conf">${Math.round(p.score * 100)}%</span>
        </div>`;
    }).join('');
}

// ── HISTÓRICO ─────────────────────────────────────────────
function addHistory(isRecyclable, cls, conf) {
    const name = PT[cls] || cls;
    const time = new Date().toLocaleTimeString('pt-BR', { hour:'2-digit', minute:'2-digit', second:'2-digit' });

    S.counts.total++;
    if (isRecyclable === true) {
        S.counts.recycle++;
        S.counts.servo++;
    } else {
        S.counts.trash++;
    }

    $cntR.textContent   = S.counts.recycle;
    $cntT.textContent   = S.counts.trash;
    $cntTot.textContent = S.counts.total;
    $cntSrv.textContent = S.counts.servo;

    const el = document.createElement('div');
    el.className = 'hist-item';
    const icon = isRecyclable === true ? '♻️' : isRecyclable === false ? '🗑️' : '❓';
    el.innerHTML = `
        <span class="hist-time">${time}</span>
        <span class="hist-obj">${name}</span>
        <span class="hist-conf">${conf}%</span>
        <span class="hist-tag ${isRecyclable === true ? 'r' : 'n'}">${icon}</span>
    `;
    $histList.prepend(el);

    // Máximo 50 itens no histórico
    while ($histList.children.length > 50) {
        $histList.removeChild($histList.lastChild);
    }
}

function clearHistory() {
    $histList.innerHTML = '';
    S.counts = { recycle:0, trash:0, total:0, servo:0 };
    $cntR.textContent = $cntT.textContent = $cntTot.textContent = $cntSrv.textContent = 0;
}

// ── ANEL DE SCAN PULSANTE ─────────────────────────────────
function pulseScanRing() {
    if (!$scanRing) return;
    $scanRing.classList.remove('pulse');
    void $scanRing.offsetWidth; // reflow
    $scanRing.classList.add('pulse');
}

// ── SERIAL (OPCIONAL) ─────────────────────────────────────
async function connectSerial() {
    if (!('serial' in navigator)) {
        logSerial('❌ Web Serial só funciona no Chrome/Edge.', 'red');
        return;
    }
    try {
        S.serialPort = await navigator.serial.requestPort();
        await S.serialPort.open({ baudRate: CFG.SERIAL_BAUD });
        S.serialConnected = true;
        $serialSt.innerHTML = '<i class="fa-solid fa-usb"></i> Arduino ✓';
        $serialSt.className = 'status-pill connected';
        logSerial('✅ Arduino conectado (9600 baud).', 'green');
        readSerialLoop();
    } catch (e) {
        logSerial('❌ Serial: ' + e.message, 'red');
    }
}

async function readSerialLoop() {
    const decoder = new TextDecoderStream();
    S.serialPort.readable.pipeTo(decoder.writable);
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
                if (msg) logSerial(`← ${msg}`, 'blue');
            });
        }
    } catch (e) {
        S.serialConnected = false;
        $serialSt.innerHTML = '<i class="fa-solid fa-usb"></i> Conectar Arduino';
        $serialSt.className = 'status-pill';
        logSerial('⚠️ Serial desconectado.', 'red');
    }
}

async function sendCommandIfConnected(isRecyclable) {
    if (!S.serialConnected || !S.serialPort?.writable) return;
    const cmd = isRecyclable === true ? 'R' : 'N';
    try {
        const w = S.serialPort.writable.getWriter();
        await w.write(new TextEncoder().encode(cmd + '\n'));
        w.releaseLock();
        logSerial(`→ Arduino: ${cmd}`, cmd === 'R' ? 'green' : 'red');
    } catch (e) { logSerial('❌ Falha envio: ' + e.message, 'red'); }
}

async function sendManual() {
    const input = document.getElementById('manual-cmd');
    const cmd = input.value.trim();
    if (!cmd) return;
    await sendCommandIfConnected(cmd === 'R');
    input.value = '';
}

// ── LOG SERIAL ────────────────────────────────────────────
function logSerial(msg, color = 'default') {
    const colors = { green:'#00e676', red:'#ff5252', yellow:'#ffd740', blue:'#40c4ff', default:'#64748b' };
    const div = document.createElement('div');
    div.style.color = colors[color] || colors.default;
    div.textContent = `[${new Date().toLocaleTimeString('pt-BR')}] ${msg}`;
    $serialLog.appendChild(div);
    $serialLog.scrollTop = $serialLog.scrollHeight;
    while ($serialLog.children.length > 150) $serialLog.removeChild($serialLog.firstChild);
}

// ── INIT ──────────────────────────────────────────────────
loadModel(); // Carrega modelo → inicia câmera automaticamente
