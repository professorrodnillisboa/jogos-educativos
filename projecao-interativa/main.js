// Módulos do Matter.js
const Engine = Matter.Engine,
      Render = Matter.Render,
      Runner = Matter.Runner,
      Bodies = Matter.Bodies,
      Composite = Matter.Composite;

// Configuração do motor de física
const engine = Engine.create();
const world = engine.world;

// Configuração do Renderizador (Canvas)
const render = Render.create({
    element: document.getElementById('game-container'),
    engine: engine,
    options: {
        width: window.innerWidth,
        height: window.innerHeight,
        wireframes: false, // Queremos ver formas preenchidas, não linhas
        background: 'transparent' // Deixa o fundo preto do CSS aparecer
    }
});

Render.run(render);
const runner = Runner.create();
Runner.run(runner, engine);

// Limpar as bolinhas que caem para fora da tela
Matter.Events.on(engine, 'afterUpdate', function() {
    const bodies = Composite.allBodies(world);
    for (let body of bodies) {
        if (body.label === 'bolinha' && body.position.y > window.innerHeight + 100) {
            Composite.remove(world, body);
        }
    }
});

// Criar bolinhas caindo do topo constantemente
setInterval(() => {
    const x = Math.random() * window.innerWidth;
    const radius = 8 + Math.random() * 8; 
    
    const bolinha = Bodies.circle(x, -50, radius, {
        label: 'bolinha',
        restitution: 0.9,
        friction: 0.005,
        render: {
            fillStyle: '#ffffff',
            shadowColor: '#fff',
            shadowBlur: 10
        }
    });
    
    Composite.add(world, bolinha);
}, 200);

// ==========================================
// CONFIGURAÇÃO DA CÂMERA E VISÃO COMPUTACIONAL
// ==========================================

const video = document.getElementById('webcam');
const cvCanvas = document.getElementById('cv-canvas');
const ctx = cvCanvas.getContext('2d');

navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: 1280, height: 720 } })
    .then(stream => {
        video.srcObject = stream;
        console.log("Câmera conectada com sucesso.");
    })
    .catch(err => {
        console.error("Erro na câmera: ", err);
    });

let blocosDeFita = [];
let bufferImagemAnterior = null;

// Função matemática avançada para encontrar a "Caixa Delimitadora Orientada"
function getOrientedBoundingBox(points) {
    if (points.length === 0) return null;
    let cx = 0, cy = 0;
    for (let p of points) { cx += p.x; cy += p.y; }
    cx /= points.length;
    cy /= points.length;

    let ixx = 0, iyy = 0, ixy = 0;
    for (let p of points) {
        let dx = p.x - cx;
        let dy = p.y - cy;
        ixx += dx * dx;
        iyy += dy * dy;
        ixy += dx * dy;
    }
    ixx /= points.length;
    iyy /= points.length;
    ixy /= points.length;

    let trace = ixx + iyy;
    let det = ixx * iyy - ixy * ixy;
    let gap = Math.sqrt(Math.max(0, trace * trace - 4 * det));
    let lambda1 = (trace + gap) / 2;

    let vx = ixy;
    let vy = lambda1 - ixx;
    if (Math.abs(vx) < 0.0001 && Math.abs(vy) < 0.0001) {
        vx = 1; vy = 0;
    }
    let mag = Math.sqrt(vx*vx + vy*vy);
    vx /= mag; vy /= mag;

    let angle = Math.atan2(vy, vx);

    let minU = Infinity, maxU = -Infinity;
    let minV = Infinity, maxV = -Infinity;
    for (let p of points) {
        let dx = p.x - cx;
        let dy = p.y - cy;
        let u = dx * Math.cos(-angle) - dy * Math.sin(-angle);
        let v = dx * Math.sin(-angle) + dy * Math.cos(-angle);
        minU = Math.min(minU, u);
        maxU = Math.max(maxU, u);
        minV = Math.min(minV, v);
        maxV = Math.max(maxV, v);
    }

    let width = maxU - minU;
    let height = maxV - minV;
    
    // Garantir uma espessura mínima
    if (width < 10) width = 10;
    if (height < 10) height = 10;

    let centerU = (minU + maxU) / 2;
    let centerV = (minV + maxV) / 2;
    
    let finalCx = cx + centerU * Math.cos(angle) - centerV * Math.sin(angle);
    let finalCy = cy + centerU * Math.sin(angle) + centerV * Math.cos(angle);

    return { cx: finalCx, cy: finalCy, width, height, angle };
}

function escanearParedeDinamico() {
    cvCanvas.width = window.innerWidth;
    cvCanvas.height = window.innerHeight;

    ctx.drawImage(video, 0, 0, cvCanvas.width, cvCanvas.height);
    const imageData = ctx.getImageData(0, 0, cvCanvas.width, cvCanvas.height);
    const data = imageData.data;

    // Se é a primeira vez rodando, inicializamos o buffer para não comparar com o vazio
    if (!bufferImagemAnterior || bufferImagemAnterior.length !== data.length) {
        bufferImagemAnterior = new Uint8Array(data.length);
        bufferImagemAnterior.set(data);
        return;
    }

    const dataAnterior = bufferImagemAnterior;

    const step = 4; // Lemos de 4 em 4 pixels
    const cols = Math.floor(cvCanvas.width / step);
    const rows = Math.floor(cvCanvas.height / step);
    const visited = new Uint8Array(cols * rows);
    
    const brilhoMinimo = 180;
    const arrayFitas = [];

    function getIndex(gx, gy) { return gy * cols + gx; }

    // Algoritmo "Flood Fill" COM FILTRO DE MOVIMENTO
    for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
            if (visited[getIndex(x, y)]) continue;
            
            let px = x * step;
            let py = y * step;
            let i = (py * cvCanvas.width + px) * 4;
            
            // Calculamos o brilho de AGORA e o brilho do frame de MEIO SEGUNDO ATRÁS
            let brilhoAtual = (data[i] + data[i+1] + data[i+2]) / 3;
            let brilhoPassado = (dataAnterior[i] + dataAnterior[i+1] + dataAnterior[i+2]) / 3;
            
            // A MÁGICA: As bolinhas estão caindo (se movem). A fita crepe está parada.
            // Portanto, se o pixel é branco AGORA E ERA branco meio segundo atrás, É FITA!
            if (brilhoAtual > brilhoMinimo && brilhoPassado > brilhoMinimo) {
                let points = [];
                let stack = [{x, y}];
                visited[getIndex(x, y)] = 1;
                
                while (stack.length > 0) {
                    let curr = stack.pop();
                    points.push({x: curr.x * step, y: curr.y * step});
                    
                    let neighbors = [
                        {x: curr.x+1, y: curr.y}, {x: curr.x-1, y: curr.y},
                        {x: curr.x, y: curr.y+1}, {x: curr.x, y: curr.y-1}
                    ];
                    
                    for (let n of neighbors) {
                        if (n.x >= 0 && n.x < cols && n.y >= 0 && n.y < rows) {
                            let ni = getIndex(n.x, n.y);
                            if (!visited[ni]) {
                                visited[ni] = 1;
                                let npx = n.x * step;
                                let npy = n.y * step;
                                let pi = (npy * cvCanvas.width + npx) * 4;
                                
                                let nBrilhoAtual = (data[pi] + data[pi+1] + data[pi+2]) / 3;
                                let nBrilhoPassado = (dataAnterior[pi] + dataAnterior[pi+1] + dataAnterior[pi+2]) / 3;
                                
                                if (nBrilhoAtual > brilhoMinimo && nBrilhoPassado > brilhoMinimo) {
                                    stack.push(n);
                                }
                            }
                        }
                    }
                }
                
                if (points.length > 20) {
                    arrayFitas.push(points);
                }
            } else {
                visited[getIndex(x, y)] = 1;
            }
        }
    }

    // Salvar frame atual para ser o "passado" da próxima execução (otimizado na memória)
    bufferImagemAnterior.set(data);

    // Substituir física de forma imperceptível
    for (let bloco of blocosDeFita) {
        Composite.remove(world, bloco);
    }
    blocosDeFita = [];

    for (let points of arrayFitas) {
        let obb = getOrientedBoundingBox(points);
        if (!obb) continue;
        
        const blocoFita = Bodies.rectangle(obb.cx, obb.cy, obb.width + step, obb.height + step, {
            isStatic: true,
            angle: obb.angle,
            label: 'fita',
            render: {
                visible: false // Torna a parede invisível, criando a ilusão mágica
            }
        });
        
        blocosDeFita.push(blocoFita);
        Composite.add(world, blocoFita);
    }
}

// Rodar o scanner de forma 100% autônoma a cada 500ms (Meio segundo)
setInterval(escanearParedeDinamico, 500);

// Mantivemos o ESPAÇO caso você queira forçar um scan instantâneo
window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
        escanearParedeDinamico();
    }
});

// Ajustar o canvas se a janela mudar de tamanho
window.addEventListener('resize', () => {
    render.canvas.width = window.innerWidth;
    render.canvas.height = window.innerHeight;
    render.options.width = window.innerWidth;
    render.options.height = window.innerHeight;
});
