/*
 * ============================================================
 * TABULEIRO AMBIENTAL — Arduino Mega
 * Ciência Makers | Prof. Rodnil
 *
 * HARDWARE:
 *   - 10 Módulos LDR (digital) → Pinos 22 a 31
 *   - Botão START → Pino 32
 *   - Botão END   → Pino 33
 *   - Botão DADO  → Pino 34
 *   - Botão A     → Pino 35
 *   - Botão B     → Pino 36
 *   - Botão C     → Pino 37
 *   - Botão D     → Pino 38
 *   - LED Verde (acerto) → Pino 13
 *   - LED Vermelho (erro) → Pino 12
 *
 * LIGAÇÃO LDR (módulo com saída digital):
 *   OUT do módulo → pino Arduino
 *   VCC → 5V Arduino
 *   GND → GND Arduino
 *   Ajuste o potenciômetro do módulo até o LED piscar
 *   quando a peça cobrir o sensor.
 *
 * LDR lógica: LOW = peça em cima (bloqueando luz)
 * Botões: INPUT_PULLUP → LOW = pressionado
 *
 * PROTOCOLO SERIAL (9600 baud):
 *   Arduino → PC : LDR:N | START | END | DICE | ANSWER:X
 *   PC → Arduino : CORRECT | WRONG
 * ============================================================
 */

// ── PINOS ──────────────────────────────────────────────────
const int LDR_PINS[10] = {22,23,24,25,26,27,28,29,30,31};
const int BTN_START = 32;
const int BTN_END   = 33;
const int BTN_DICE  = 34;
const int BTN_A     = 35;
const int BTN_B     = 36;
const int BTN_C     = 37;
const int BTN_D     = 38;
const int LED_OK    = 13;
const int LED_FAIL  = 12;

// ── DEBOUNCE ───────────────────────────────────────────────
const unsigned long DEBOUNCE_BTN = 200;  // ms botões
const unsigned long DEBOUNCE_LDR = 1500; // ms LDR (evita leituras repetidas)

unsigned long lastBtnTime[7] = {0};      // START,END,DICE,A,B,C,D
unsigned long lastLdrTime    = 0;
int    lastLdrSquare         = -1;

// ── ESTADO DOS BOTÕES (para detectar borda de descida) ─────
bool prevBtn[7] = {HIGH,HIGH,HIGH,HIGH,HIGH,HIGH,HIGH};
int  btnPins[7] = {BTN_START, BTN_END, BTN_DICE, BTN_A, BTN_B, BTN_C, BTN_D};

// ── SERIAL: buffer de entrada ──────────────────────────────
String serialBuf = "";

// ── DEBUG: impressão periódica dos LDRs ──────────────────────
unsigned long lastDebugTime = 0;
const unsigned long DEBUG_INTERVAL = 500; // imprime a cada 500ms

// ── SETUP ──────────────────────────────────────────────────
void setup() {
    Serial.begin(9600);

    // LDRs
    for (int i = 0; i < 10; i++) {
        pinMode(LDR_PINS[i], INPUT_PULLUP);
    }

    // Botões
    for (int i = 0; i < 7; i++) {
        pinMode(btnPins[i], INPUT_PULLUP);
    }

    // LEDs
    pinMode(LED_OK,   OUTPUT);
    pinMode(LED_FAIL, OUTPUT);

    // Confirma inicialização
    digitalWrite(LED_OK,   HIGH); delay(150);
    digitalWrite(LED_OK,   LOW);
    digitalWrite(LED_FAIL, HIGH); delay(150);
    digitalWrite(LED_FAIL, LOW);

    Serial.println("READY");
}

// ── LOOP ───────────────────────────────────────────────────
void loop() {
    readButtons();
    readLDRs();
    readSerial();
    printLDRStatus(); // debug: mostra estado dos LDRs no monitor serial
}

// ── DEBUG: imprime estado de todos os LDRs ────────────────
// Formato: [LDR] 01:LUZ  02:LUZ  03:ESCURO  04:LUZ ...
void printLDRStatus() {
    unsigned long now = millis();
    if (now - lastDebugTime < DEBUG_INTERVAL) return;
    lastDebugTime = now;

    Serial.print("[LDR] ");
    for (int i = 0; i < 10; i++) {
        int val = digitalRead(LDR_PINS[i]);
        Serial.print(i + 1);
        Serial.print(":");
        // HIGH = peça bloqueando = ESCURO | LOW = luz passando = LUZ
        if (val == HIGH) {
            Serial.print("ESCURO");
        } else {
            Serial.print("LUZ   ");
        }
        if (i < 9) Serial.print("  ");
    }
    Serial.println();
}

// ── LER BOTÕES ─────────────────────────────────────────────
void readButtons() {
    unsigned long now = millis();

    // índice: 0=START, 1=END, 2=DICE, 3=A, 4=B, 5=C, 6=D
    const char* commands[] = {"START","END","DICE","ANSWER:A","ANSWER:B","ANSWER:C","ANSWER:D"};

    for (int i = 0; i < 7; i++) {
        bool cur = digitalRead(btnPins[i]);
        if (prevBtn[i] == HIGH && cur == LOW) {     // borda de descida
            if (now - lastBtnTime[i] > DEBOUNCE_BTN) {
                lastBtnTime[i] = now;
                Serial.println(commands[i]);
            }
        }
        prevBtn[i] = cur;
    }
}

// ── LER LDRs ───────────────────────────────────────────────
void readLDRs() {
    unsigned long now = millis();
    if (now - lastLdrTime < DEBOUNCE_LDR) return;

    for (int i = 0; i < 10; i++) {
        int val = digitalRead(LDR_PINS[i]);
        // HIGH = peça bloqueando a luz (lógica invertida do módulo)
        if (val == HIGH) {
            int square = i + 1; // casas 1 a 10
            if (square != lastLdrSquare) {
                lastLdrSquare = square;
                lastLdrTime   = now;
                Serial.print("LDR:");
                Serial.println(square);
            }
            return; // detecta só uma casa por vez
        }
    }
    // Nenhum LDR ativado → reseta memória
    if (lastLdrSquare != -1) {
        lastLdrSquare = -1;
    }
}

// ── LER SERIAL (PC → Arduino) ──────────────────────────────
void readSerial() {
    while (Serial.available() > 0) {
        char c = Serial.read();
        if (c == '\n') {
            serialBuf.trim();
            processPC(serialBuf);
            serialBuf = "";
        } else {
            serialBuf += c;
        }
    }
}

// ── PROCESSAR COMANDO DO PC ────────────────────────────────
void processPC(String cmd) {
    cmd.toUpperCase();
    if (cmd == "CORRECT") {
        digitalWrite(LED_OK, HIGH);
        delay(800);
        digitalWrite(LED_OK, LOW);
    } else if (cmd == "WRONG") {
        for (int i = 0; i < 3; i++) {
            digitalWrite(LED_FAIL, HIGH); delay(150);
            digitalWrite(LED_FAIL, LOW);  delay(100);
        }
    }
}
