/*
 * ============================================================
 * LIXEIRA INTELIGENTE — Arduino FRENTE (Motores 1 e 2)
 * Ciência Makers | Prof. Rodnil
 *
 * LIGAÇÃO:
 *   L298N      Arduino
 *   IN1    →   Pino 4
 *   IN2    →   Pino 5
 *   IN3    →   Pino 6
 *   IN4    →   Pino 7
 *   GND    →   GND
 *   VCC    →   5V
 *   12V    →   Fonte dos motores
 *
 *   ENA e ENB: deixar o JUMPER no L298N (velocidade máxima)
 * ============================================================
 */

const int IN1 = 4;
const int IN2 = 5;
const int IN3 = 6;
const int IN4 = 7;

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
    digitalWrite(IN3, HIGH);
    digitalWrite(IN4, LOW);
}

void pararMotores() {
    digitalWrite(IN1, LOW);
    digitalWrite(IN2, LOW);
    digitalWrite(IN3, LOW);
    digitalWrite(IN4, LOW);
}
