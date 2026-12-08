/**
 * MediaPipe Handler for Equações Aquáticas - Final Ultra-Safe Version
 */

// Global state
window.handInfo = {
    detected: false,
    x: 0,
    y: 0,
    lastY: 0,
    isJumping: false
};

const videoElement = document.getElementById('input-video');
const canvasElement = document.getElementById('output-canvas');
const canvasCtx = (canvasElement) ? canvasElement.getContext('2d') : null;
const statusMsg = document.getElementById('status-msg');
const startBtn = document.getElementById('start-btn');
const debugLog = document.getElementById('debug-log');

function log(msg) {
    if (debugLog) debugLog.innerText = "Log: " + msg;
    console.log("GAME_DEBUG: " + msg);
}

log("Scripts carregados. Verificando...");

function onResults(results) {
    if (!canvasCtx) return;
    canvasCtx.save();
    canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);
    canvasCtx.drawImage(results.image, 0, 0, canvasElement.width, canvasElement.height);
    
    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
        window.handInfo.detected = true;
        const landmarks = results.multiHandLandmarks[0];
        const indexTip = landmarks[8];
        const currentY = indexTip.y;
        
        if (window.handInfo.lastY && window.handInfo.lastY - currentY > 0.04) {
            window.handInfo.isJumping = true;
            setTimeout(() => { window.handInfo.isJumping = false; }, 100);
        }
        
        window.handInfo.x = indexTip.x;
        window.handInfo.lastY = currentY;

        if (window.drawConnectors) {
            drawConnectors(canvasCtx, landmarks, HAND_CONNECTIONS, {color: '#00d2ff', lineWidth: 2});
            drawLandmarks(canvasCtx, landmarks, {color: '#ff9d00', lineWidth: 1, radius: 2});
        }
    }
    canvasCtx.restore();
}

// MediaPipe initialization with timeout
setTimeout(() => {
    log("Iniciando Verificação MediaPipe...");
    const MP_Hands = window.Hands || (typeof Hands !== 'undefined' ? Hands : null);
    
    if (!MP_Hands) {
        log("MediaPipe não encontrado. Usando Teclado.");
        if (statusMsg) statusMsg.innerText = "Modo: Apenas Teclado (Espaço)";
    } else {
        log("Hands encontrado. Criando instância...");
        try {
            const hands = new MP_Hands({
                locateFile: (file) => `https://unpkg.com/@mediapipe/hands/${file}`
            });

            hands.setOptions({ maxNumHands: 1, modelComplexity: 1 });
            hands.onResults(onResults);

            const MP_Camera = window.Camera || (typeof Camera !== 'undefined' ? Camera : null);
            if (MP_Camera) {
                log("Camera Utils OK. Iniciando sensor...");
                const camera = new MP_Camera(videoElement, {
                    onFrame: async () => { if (hands) await hands.send({image: videoElement}); },
                    width: 640, height: 480
                });
                camera.start().then(() => log("Câmera Online.")).catch(e => log("Câmera Negada/Off."));
            } else {
                log("Camera Utils Falhou.");
            }
        } catch (err) {
            log("Erro ao iniciar MP: " + err.message);
        }
    }
}, 2000);

// Export for game.js
window.getHandJumpInfo = () => {
    const jump = window.handInfo.isJumping;
    if (jump) window.handInfo.isJumping = false; // Reset after reading
    return jump;
};
