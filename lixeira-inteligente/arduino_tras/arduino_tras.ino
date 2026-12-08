/*
 * ============================================================
 * LIXEIRA INTELIGENTE — Arduino TRÁS (Motores 3 e 4)
 * Ciência Makers | Prof. Rodnil
 *
 * LIGAÇÃO:
 *   L298N      Arduino
 *   IN1    →   Pino 6
 *   IN2    →   Pino 7
 *   IN3    →   Pino 8
 *   IN4    →   Pino 9
 *   GND    →   GND
 *   VCC    →   5V
 *   12V    →   Fonte dos motores
 *
 *   ENA e ENB: deixar o JUMPER no L298N (velocidade máxima)
 * ============================================================
 */

const int IN1 = 6;
const int IN2 = 7;
const int IN3 = 8;
const int IN4 = 9;

void setup() {
    pinMode(IN1, OUTPUT);
    pinMode(IN2, OUTPUT);
    pinMode(IN3, OUTPUT);
    pinMode(IN4, OUTPUT);

    ligarMotores();
}

void loop() {
    // Motores rodam continuamente.
    // Próxima fase: parada pelo LDR.
}

void ligarMotores() {
    // Motor A → frente
    digitalWrite(IN1, HIGH);
    digitalWrite(IN2, LOW);
    // Motor B → frente
    // Se girar ao contrário, troca: IN3=LOW, IN4=HIGH
    digitalWrite(IN3, HIGH);
    digitalWrite(IN4, LOW);
}

void pararMotores() {
    digitalWrite(IN1, LOW);
    digitalWrite(IN2, LOW);
    digitalWrite(IN3, LOW);
    digitalWrite(IN4, LOW);
}
