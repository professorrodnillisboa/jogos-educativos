// Módulos do Matter.js
const { Engine, Render, Runner, Bodies, Composite, Events, Vector, Body } = Matter;

// Configuração do motor
const engine = Engine.create();
engine.gravity.y = 0; // Sem gravidade para o laser
const world = engine.world;

const render = Render.create({
    element: document.getElementById('game-container'),
    engine: engine,
    options: {
        width: window.innerWidth,
        height: window.innerHeight,
        wireframes: false,
        background: 'transparent'
    }
});

Render.run(render);
const runner = Runner.create();
Runner.run(runner, engine);

// ==========================================
// CONFIGURAÇÃO DOS NÍVEIS
// ==========================================

const levels = [
    { 
        id: 1, 
        mission: "Atingir o alvo com 1 reflexão", 
        requiredReflections: 1,
        source: { x: 0.1, y: 0.2, angle: 0 }, // Aponta para a direita (0 radianos)
        target: { x: 0.5, y: 0.8, radius: 40 } // Alvo em baixo
    },
    { 
        id: 2, 
        mission: "Atingir o alvo com 2 reflexões", 
        requiredReflections: 2,
        source: { x: 0.5, y: 0.1, angle: Math.PI / 2 }, // Aponta para baixo (90 graus)
        target: { x: 0.8, y: 0.3, radius: 40 } // Alvo no topo direito
    },
    { 
        id: 3, 
        mission: "Atingir o alvo com 3 reflexões", 
        requiredReflections: 3,
        source: { x: 0.1, y: 0.8, angle: -Math.PI / 2 }, // Aponta para cima (-90 graus)
        target: { x: 0.8, y: 0.8, radius: 40 } // Alvo em baixo na direita
    }
];

let currentLevelIdx = 0;
let laserSource = null;
let targetObject = null;
let currentReflectionsHit = 0;

function setupLevel(idx) {
    const level = levels[idx];
    document.getElementById('level-val').innerText = level.id;
    document.getElementById('mission-text').innerText = level.mission;
    document.getElementById('message').classList.add('hidden');
    
    // Limpar objetos antigos (exceto fitas)
    const bodies = Composite.allBodies(world);
    for (let body of bodies) {
        if (body.label === 'alvo' || body.label === 'fonte') {
            Composite.remove(world, body);
        }
    }

    // Criar Fonte do Laser (usando proporções da tela)
    const sx = level.source.x * window.innerWidth;
    const sy = level.source.y * window.innerHeight;
    laserSource = Bodies.rectangle(sx, sy, 40, 20, {
        isStatic: true,
        label: 'fonte',
        angle: level.source.angle,
        render: { fillStyle: '#333', strokeStyle: '#00f2ff', lineWidth: 2 }
    });

    // Criar Alvo
    const tx = level.target.x * window.innerWidth;
    const ty = level.target.y * window.innerHeight;
    targetObject = Bodies.circle(tx, ty, level.target.radius, {
        isStatic: true,
        isSensor: true,
        label: 'alvo',
        render: {
            fillStyle: 'transparent',
            strokeStyle: '#ff0055',
            lineWidth: 4,
            shadowColor: '#ff0055',
            shadowBlur: 20
        }
    });

    Composite.add(world, [laserSource, targetObject]);
}

setupLevel(currentLevelIdx);

// ==========================================
// MECÂNICA DO LASER
// ==========================================

setInterval(() => {
    if (!laserSource) return;

    const angle = laserSource.angle;
    const force = 15;
    const velocity = { x: Math.cos(angle) * force, y: Math.sin(angle) * force };
    
    // Spawn laser particle
    const laserParticle = Bodies.circle(
        laserSource.position.x + Math.cos(angle) * 30,
        laserSource.position.y + Math.sin(angle) * 30,
        3,
        {
            label: 'laser',
            friction: 0,
            frictionAir: 0,
            restitution: 1, // Reflexão perfeita
            inertia: Infinity,
            render: { 
                fillStyle: '#00f2ff',
                shadowColor: '#00f2ff',
                shadowBlur: 10
            }
        }
    );

    laserParticle.reflections = 0;
    laserParticle.hitBodies = new Set(); // Para não contar a mesma fita duas vezes seguidas
    
    Body.setVelocity(laserParticle, velocity);
    Composite.add(world, laserParticle);

    // Remover após 5 segundos ou se sair da tela
    setTimeout(() => {
        Composite.remove(world, laserParticle);
    }, 5000);
}, 50);

// Detectar colisões para contar reflexões
Events.on(engine, 'collisionStart', (event) => {
    event.pairs.forEach(pair => {
        const { bodyA, bodyB } = pair;
        let laser = bodyA.label === 'laser' ? bodyA : (bodyB.label === 'laser' ? bodyB : null);
        let other = laser === bodyA ? bodyB : bodyA;

        if (laser && other.label === 'fita') {
            if (!laser.hitBodies.has(other.id)) {
                laser.reflections++;
                laser.hitBodies.add(other.id);
                // Atualizar UI com o valor mais alto das partículas ativas
                currentReflectionsHit = Math.max(currentReflectionsHit, laser.reflections);
                document.getElementById('current-reflections').innerText = currentReflectionsHit;
            }
        }

        if (laser && other.label === 'alvo') {
            const level = levels[currentLevelIdx];
            if (laser.reflections === level.requiredReflections) {
                victory();
            }
        }
    });
});

function victory() {
    const msg = document.getElementById('message');
    if (msg.classList.contains('hidden')) {
        msg.classList.remove('hidden');
        setTimeout(() => {
            currentLevelIdx = (currentLevelIdx + 1) % levels.length;
            currentReflectionsHit = 0;
            document.getElementById('current-reflections').innerText = "0";
            setupLevel(currentLevelIdx);
        }, 3000);
    }
}

// Limpar partículas fora da tela
Events.on(engine, 'afterUpdate', () => {
    const bodies = Composite.allBodies(world);
    for (let body of bodies) {
        if (body.label === 'laser' && (
            body.position.x < 0 || body.position.x > window.innerWidth ||
            body.position.y < 0 || body.position.y > window.innerHeight
        )) {
            Composite.remove(world, body);
        }
    }
});

// ==========================================
// VISÃO COMPUTACIONAL (Cópia Otimizada)
// ==========================================

const video = document.getElementById('webcam');
const cvCanvas = document.getElementById('cv-canvas');
const ctx = cvCanvas.getContext('2d');

navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: 1280, height: 720 } })
    .then(stream => { video.srcObject = stream; })
    .catch(err => { console.error("Câmera OFF: ", err); });

let blocosDeFita = [];
let bufferImagemAnterior = null;

function getOrientedBoundingBox(points) {
    if (points.length < 5) return null;
    let cx = 0, cy = 0;
    for (let p of points) { cx += p.x; cy += p.y; }
    cx /= points.length; cy /= points.length;

    let ixx = 0, iyy = 0, ixy = 0;
    for (let p of points) {
        let dx = p.x - cx; let dy = p.y - cy;
        ixx += dx * dx; iyy += dy * dy; ixy += dx * dy;
    }
    ixx /= points.length; iyy /= points.length; ixy /= points.length;

    let trace = ixx + iyy;
    let det = ixx * iyy - ixy * ixy;
    let gap = Math.sqrt(Math.max(0, trace * trace - 4 * det));
    let lambda1 = (trace + gap) / 2;
    let vx = ixy; let vy = lambda1 - ixx;
    if (Math.abs(vx) < 0.0001 && Math.abs(vy) < 0.0001) { vx = 1; vy = 0; }
    let angle = Math.atan2(vy, vx);

    let minU = Infinity, maxU = -Infinity, minV = Infinity, maxV = -Infinity;
    for (let p of points) {
        let dx = p.x - cx; let dy = p.y - cy;
        let u = dx * Math.cos(-angle) - dy * Math.sin(-angle);
        let v = dx * Math.sin(-angle) + dy * Math.cos(-angle);
        minU = Math.min(minU, u); maxU = Math.max(maxU, u);
        minV = Math.min(minV, v); maxV = Math.max(maxV, v);
    }
    return { cx, cy, width: maxU - minU, height: maxV - minV, angle };
}

function scan() {
    cvCanvas.width = window.innerWidth;
    cvCanvas.height = window.innerHeight;
    ctx.drawImage(video, 0, 0, cvCanvas.width, cvCanvas.height);
    const imageData = ctx.getImageData(0, 0, cvCanvas.width, cvCanvas.height);
    const data = imageData.data;

    const step = 6; // Mais rápido
    const cols = Math.floor(cvCanvas.width / step);
    const rows = Math.floor(cvCanvas.height / step);
    const visited = new Uint8Array(cols * rows);
    const arrayFitas = [];

    for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
            let idx = y * cols + x;
            if (visited[idx]) continue;
            
            let i = (y * step * cvCanvas.width + x * step) * 4;
            let brilho = (data[i] + data[i+1] + data[i+2]) / 3;

            if (brilho > 180) {
                let points = [];
                let stack = [{x, y}];
                visited[idx] = 1;
                while(stack.length > 0) {
                    let c = stack.pop();
                    points.push({x: c.x * step, y: c.y * step});
                    [{x:c.x+1,y:c.y},{x:c.x-1,y:c.y},{x:c.x,y:c.y+1},{x:c.x,y:c.y-1}].forEach(n => {
                        if (n.x >= 0 && n.x < cols && n.y >= 0 && n.y < rows) {
                            let ni = n.y * cols + n.x;
                            if (!visited[ni]) {
                                visited[ni] = 1;
                                let pi = (n.y * step * cvCanvas.width + n.x * step) * 4;
                                if ((data[pi]+data[pi+1]+data[pi+2])/3 > 180) stack.push(n);
                            }
                        }
                    });
                }
                if (points.length > 15) arrayFitas.push(points);
            }
        }
    }

    // Atualizar física
    for (let b of blocosDeFita) Composite.remove(world, b);
    blocosDeFita = [];

    for (let pts of arrayFitas) {
        let obb = getOrientedBoundingBox(pts);
        if (obb) {
            const fita = Bodies.rectangle(obb.cx, obb.cy, obb.width, obb.height, {
                isStatic: true, angle: obb.angle, label: 'fita',
                render: { 
                    fillStyle: 'rgba(0, 242, 255, 0.2)', 
                    strokeStyle: '#00f2ff', 
                    lineWidth: 2 
                }
            });
            blocosDeFita.push(fita);
            Composite.add(world, fita);
        }
    }
}

// Atualizar obstáculos a cada 2 segundos (2000ms) conforme solicitado
setInterval(scan, 2000);

window.addEventListener('resize', () => {
    render.canvas.width = window.innerWidth;
    render.canvas.height = window.innerHeight;
});

// ==========================================
// LÓGICA DO TRANSFERIDOR VIRTUAL (SVG Dinâmico)
// ==========================================

const protractorBtn = document.getElementById('toggle-protractor');
const protractorContainer = document.getElementById('protractor-container');
const protractor = document.getElementById('protractor');
const rotateHandle = document.getElementById('rotate-handle');

// Gerar SVG do Transferidor
function createProtractorSVG() {
    const size = 400;
    const cx = size / 2;
    const cy = size / 2;
    const radius = 180;
    
    let svg = `<svg class="protractor-svg" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
        <defs>
            <filter id="neon-glow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="2" result="blur" />
                <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                </feMerge>
            </filter>
        </defs>
        <g filter="url(#neon-glow)">
            <!-- Fundo semi-transparente -->
            <path d="M ${cx - radius},${cy} A ${radius},${radius} 0 0,1 ${cx + radius},${cy} Z" fill="rgba(0, 20, 40, 0.5)" stroke="#00f2ff" stroke-width="2"/>
            <!-- Linha base horizontal -->
            <line x1="${cx - radius}" y1="${cy}" x2="${cx + radius}" y2="${cy}" stroke="#00f2ff" stroke-width="2"/>
            <!-- Ponto central (Origem) -->
            <circle cx="${cx}" cy="${cy}" r="5" fill="#ff0055" />
            <circle cx="${cx}" cy="${cy}" r="15" fill="none" stroke="#00f2ff" stroke-width="1" />
            <line x1="${cx}" y1="${cy-20}" x2="${cx}" y2="${cy+20}" stroke="#00f2ff" stroke-width="1" />
            <line x1="${cx-20}" y1="${cy}" x2="${cx+20}" y2="${cy}" stroke="#00f2ff" stroke-width="1" />
    `;

    // Desenhar marcações (0 a 180 graus)
    for (let angle = 0; angle <= 180; angle++) {
        const rad = (180 - angle) * Math.PI / 180; // Inverter para 0 ficar na direita
        const isMajor = angle % 10 === 0;
        const isMid = angle % 5 === 0;
        
        let tickLength = 5;
        let strokeWidth = 1;
        
        if (isMajor) { tickLength = 15; strokeWidth = 2; }
        else if (isMid) { tickLength = 10; }

        const x1 = cx + Math.cos(rad) * radius;
        const y1 = cy - Math.sin(rad) * radius;
        const x2 = cx + Math.cos(rad) * (radius - tickLength);
        const y2 = cy - Math.sin(rad) * (radius - tickLength);

        svg += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#00f2ff" stroke-width="${strokeWidth}"/>`;

        // Adicionar texto nos ângulos principais
        if (isMajor) {
            const textRad = radius - 28;
            const tx = cx + Math.cos(rad) * textRad;
            const ty = cy - Math.sin(rad) * textRad;
            // Rotacionar o texto para facilitar a leitura
            let textRotation = -(180 - angle);
            if(angle > 90) textRotation += 180;
            if(angle < 90) textRotation += 180;

            svg += `<text x="${tx}" y="${ty}" class="prot-text" transform="rotate(${90 - angle}, ${tx}, ${ty})">${angle}</text>`;
        }
    }

    svg += `</g></svg>`;
    return svg;
}

// Injetar o SVG no DOM antes da alça de rotação
protractor.insertAdjacentHTML('afterbegin', createProtractorSVG());

let isDragging = false;
let isRotating = false;
let startX, startY;
let currentX = 0, currentY = 0;
let rotation = 0;

protractorBtn.addEventListener('click', () => {
    protractorContainer.classList.toggle('hidden');
    protractorBtn.innerText = protractorContainer.classList.contains('hidden') ? 'MOSTRAR TRANSFERIDOR' : 'ESCONDER TRANSFERIDOR';
});

// Arrastar o transferidor
protractor.addEventListener('mousedown', (e) => {
    if (e.target === rotateHandle) return;
    isDragging = true;
    startX = e.clientX - currentX;
    startY = e.clientY - currentY;
});

// Girar o transferidor
rotateHandle.addEventListener('mousedown', (e) => {
    isRotating = true;
    e.stopPropagation();
});

window.addEventListener('mousemove', (e) => {
    if (isDragging) {
        currentX = e.clientX - startX;
        currentY = e.clientY - startY;
        updateProtractorTransform();
    } else if (isRotating) {
        const rect = protractor.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        const angle = Math.atan2(e.clientY - centerY, e.clientX - centerX);
        rotation = angle + Math.PI / 2; // Compensar o handle no topo
        updateProtractorTransform();
    }
});

window.addEventListener('mouseup', () => {
    isDragging = false;
    isRotating = false;
});

function updateProtractorTransform() {
    protractorContainer.style.transform = `translate(calc(-50% + ${currentX}px), calc(-50% + ${currentY}px)) rotate(${rotation}rad)`;
}
