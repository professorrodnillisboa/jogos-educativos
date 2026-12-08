// ============================================================
// TABULEIRO AMBIENTAL — Banco de Perguntas
// 35 questões de Educação Ambiental | Ciência Makers
// ============================================================

const QUESTIONS = [
  {
    id: 1, topic: "Reciclagem",
    question: "Qual dos seguintes materiais NÃO é adequado para reciclagem?",
    options: { A: "Garrafa PET", B: "Papel sujo de gordura", C: "Lata de alumínio", D: "Jornal" },
    correct: "B", advance: 3, retreat: 2
  },
  {
    id: 2, topic: "Clima",
    question: "O efeito estufa é causado principalmente pelo acúmulo de qual gás?",
    options: { A: "Oxigênio", B: "Nitrogênio", C: "Dióxido de carbono (CO₂)", D: "Argônio" },
    correct: "C", advance: 3, retreat: 2
  },
  {
    id: 3, topic: "Desmatamento",
    question: "Qual é a principal causa do desmatamento na Amazônia?",
    options: { A: "Agricultura e pecuária", B: "Construção de usinas", C: "Mineração de ouro", D: "Expansão urbana" },
    correct: "A", advance: 2, retreat: 2
  },
  {
    id: 4, topic: "Água",
    question: "Quantos litros de água são necessários para produzir 1 kg de carne bovina?",
    options: { A: "500 litros", B: "2.000 litros", C: "15.000 litros", D: "50.000 litros" },
    correct: "C", advance: 4, retreat: 2
  },
  {
    id: 5, topic: "Sustentabilidade",
    question: "O que é pegada ecológica?",
    options: { A: "Rastro de animais em extinção", B: "Área para sustentar o consumo de uma pessoa", C: "Quantidade de lixo por dia", D: "Tamanho das reservas ambientais" },
    correct: "B", advance: 3, retreat: 2
  },
  {
    id: 6, topic: "Energia",
    question: "O que é energia fotovoltaica?",
    options: { A: "Energia da água", B: "Energia do vento", C: "Energia solar convertida em eletricidade", D: "Energia do petróleo" },
    correct: "C", advance: 3, retreat: 2
  },
  {
    id: 7, topic: "Biodiversidade",
    question: "O que significa biodiversidade?",
    options: { A: "Diversidade de bactérias no solo", B: "Variedade de seres vivos em um ecossistema", C: "Quantidade de plantas em floresta", D: "Número de animais domésticos" },
    correct: "B", advance: 2, retreat: 1
  },
  {
    id: 8, topic: "Reciclagem",
    question: "No Brasil, qual é a cor da lixeira para coleta de PLÁSTICO?",
    options: { A: "Azul", B: "Amarela", C: "Vermelha", D: "Verde" },
    correct: "C", advance: 3, retreat: 2
  },
  {
    id: 9, topic: "Sustentabilidade",
    question: "O que significa a sigla '3R' da sustentabilidade?",
    options: { A: "Recuar, Resistir, Reconstruir", B: "Reduzir, Reutilizar, Reciclar", C: "Renovar, Recuperar, Recompor", D: "Reflorestar, Reciclar, Reutilizar" },
    correct: "B", advance: 3, retreat: 2
  },
  {
    id: 10, topic: "Ozônio",
    question: "A camada de ozônio protege a Terra de:",
    options: { A: "Raios ultravioleta do sol", B: "Meteoros", C: "Chuvas ácidas", D: "Tempestades magnéticas" },
    correct: "A", advance: 3, retreat: 2
  },
  {
    id: 11, topic: "Desertificação",
    question: "O que é desertificação?",
    options: { A: "Construção de desertos artificiais", B: "Transformação de áreas em desertos por ação humana ou climática", C: "Irrigação de regiões áridas", D: "Plantio de cactáceas" },
    correct: "B", advance: 3, retreat: 2
  },
  {
    id: 12, topic: "Biomas",
    question: "Quantos biomas existem oficialmente no Brasil?",
    options: { A: "3", B: "5", C: "6", D: "8" },
    correct: "C", advance: 3, retreat: 2
  },
  {
    id: 13, topic: "Poluição",
    question: "O que é eutrofização?",
    options: { A: "Fertilização artificial do solo", B: "Excesso de nutrientes em rios causando proliferação de algas", C: "Tratamento de água potável", D: "Processo de desertificação" },
    correct: "B", advance: 4, retreat: 2
  },
  {
    id: 14, topic: "Resíduos",
    question: "Qual material demora mais para se decompor no meio ambiente?",
    options: { A: "Papel (6 meses)", B: "Vidro (4.000 anos)", C: "Borracha (500 anos)", D: "Alumínio (200 anos)" },
    correct: "B", advance: 3, retreat: 2
  },
  {
    id: 15, topic: "Biodiversidade",
    question: "O que é uma espécie endêmica?",
    options: { A: "Espécie que existe em todo o mundo", B: "Espécie exclusiva de uma região", C: "Espécie em extinção", D: "Espécie invasora" },
    correct: "B", advance: 3, retreat: 2
  },
  {
    id: 16, topic: "Clima",
    question: "O Acordo de Paris tem como objetivo principal:",
    options: { A: "Reduzir desmatamento e emissões de carbono", B: "Proibir exploração mineral", C: "Eliminar combustíveis fósseis até 2025", D: "Criar reservas oceânicas" },
    correct: "A", advance: 3, retreat: 2
  },
  {
    id: 17, topic: "Agricultura",
    question: "O que é agrofloresta?",
    options: { A: "Plantio de eucalipto para papel", B: "Sistema que integra culturas agrícolas com árvores nativas", C: "Agricultura em estufa", D: "Plantio em solo arenoso" },
    correct: "B", advance: 3, retreat: 2
  },
  {
    id: 18, topic: "Biodiversidade",
    question: "Qual é a principal causa da extinção de espécies animais?",
    options: { A: "Caça furtiva", B: "Destruição e fragmentação de habitats", C: "Doenças introduzidas", D: "Poluição sonora" },
    correct: "B", advance: 3, retreat: 2
  },
  {
    id: 19, topic: "Economia",
    question: "O que é economia circular?",
    options: { A: "Exportação e importação equilibradas", B: "Sistema onde resíduos se tornam novos recursos", C: "Rotatividade de trabalhadores", D: "Comércio entre países vizinhos" },
    correct: "B", advance: 3, retreat: 2
  },
  {
    id: 20, topic: "Energia",
    question: "O que é biogás?",
    options: { A: "Gás extraído de vulcões", B: "Gás produzido pela decomposição de matéria orgânica", C: "Mistura de oxigênio e nitrogênio", D: "Gás natural inerte" },
    correct: "B", advance: 3, retreat: 2
  },
  {
    id: 21, topic: "Consumo",
    question: "Qual atitude representa consumo consciente?",
    options: { A: "Comprar produtos com excesso de embalagem", B: "Preferir produtos locais e da época", C: "Usar sacolas plásticas descartáveis", D: "Renovar eletrônicos todo ano" },
    correct: "B", advance: 2, retreat: 2
  },
  {
    id: 22, topic: "Oceanos",
    question: "Por que o derretimento das calotas polares é preocupante?",
    options: { A: "Reduz navegação nos polos", B: "Eleva o nível do mar e ameaça regiões costeiras", C: "Diminui a temperatura global", D: "Afeta apenas os animais polares" },
    correct: "B", advance: 3, retreat: 2
  },
  {
    id: 23, topic: "Floresta",
    question: "O que é manejo florestal sustentável?",
    options: { A: "Corte total da floresta para replantio", B: "Exploração controlada que mantém o equilíbrio da floresta", C: "Preservação total sem qualquer uso", D: "Transformação em área agrícola" },
    correct: "B", advance: 3, retreat: 2
  },
  {
    id: 24, topic: "Água",
    question: "Qual é a principal fonte de poluição dos rios brasileiros?",
    options: { A: "Chuva ácida", B: "Derramamento de petróleo", C: "Esgoto sem tratamento", D: "Fertilizantes agrícolas" },
    correct: "C", advance: 3, retreat: 2
  },
  {
    id: 25, topic: "Compostagem",
    question: "O que é compostagem?",
    options: { A: "Reciclagem de plástico", B: "Decomposição de matéria orgânica para produzir adubo", C: "Purificação da água", D: "Tratamento de esgoto químico" },
    correct: "B", advance: 2, retreat: 1
  },
  {
    id: 26, topic: "Biomas",
    question: "Qual é o maior bioma do Brasil?",
    options: { A: "Cerrado", B: "Amazônia", C: "Mata Atlântica", D: "Caatinga" },
    correct: "B", advance: 2, retreat: 1
  },
  {
    id: 27, topic: "Clima",
    question: "O aquecimento global causa qual efeito nos oceanos?",
    options: { A: "Diminuição da salinidade", B: "Acidificação e aumento da temperatura", C: "Aumento da biodiversidade", D: "Redução das correntes marítimas" },
    correct: "B", advance: 3, retreat: 2
  },
  {
    id: 28, topic: "Energia",
    question: "Qual vantagem da energia solar em relação ao carvão mineral?",
    options: { A: "Produz mais energia por m²", B: "Não emite gases do efeito estufa durante operação", C: "Funciona em qualquer condição climática", D: "É mais barata inicialmente" },
    correct: "B", advance: 3, retreat: 2
  },
  {
    id: 29, topic: "Resíduos",
    question: "O lixo eletrônico (e-lixo) é perigoso porque:",
    options: { A: "Ocupa muito espaço nos aterros", B: "Contém metais pesados tóxicos como chumbo e mercúrio", C: "Não pode ser reciclado", D: "Libera gases na atmosfera" },
    correct: "B", advance: 4, retreat: 2
  },
  {
    id: 30, topic: "Água",
    question: "Qual porcentagem da água da Terra é potável e acessível?",
    options: { A: "30%", B: "10%", C: "3%", D: "Menos de 1%" },
    correct: "D", advance: 4, retreat: 2
  },
  {
    id: 31, topic: "Poluição",
    question: "O que causa a chuva ácida?",
    options: { A: "Excesso de CO₂", B: "Emissão de SO₂ e NO₂ por indústrias e veículos", C: "Desmatamento de florestas", D: "Queimadas na Amazônia" },
    correct: "B", advance: 3, retreat: 2
  },
  {
    id: 32, topic: "Biodiversidade",
    question: "O que são corredores ecológicos?",
    options: { A: "Rodovias ecologicamente corretas", B: "Faixas de vegetação que conectam fragmentos florestais", C: "Áreas de proteção ambiental urbana", D: "Jardins botânicos conectados" },
    correct: "B", advance: 4, retreat: 2
  },
  {
    id: 33, topic: "Consumo",
    question: "O que é 'pegada hídrica' de um produto?",
    options: { A: "Quantidade de água usada para produzi-lo", B: "Impacto do produto nos rios", C: "Poluição gerada durante a produção", D: "Distância percorrida até o consumidor" },
    correct: "A", advance: 3, retreat: 2
  },
  {
    id: 34, topic: "Legislação",
    question: "A Política Nacional de Resíduos Sólidos (Lei 12.305/2010) estabelece que:",
    options: { A: "O lixo é responsabilidade somente do governo", B: "Empresas, governo e cidadãos têm responsabilidade compartilhada", C: "Aterros são a única solução para resíduos", D: "Reciclagem é opcional para indústrias" },
    correct: "B", advance: 4, retreat: 2
  },
  {
    id: 35, topic: "Sustentabilidade",
    question: "Desenvolvimento sustentável significa:",
    options: { A: "Crescimento econômico sem limites", B: "Satisfazer necessidades atuais sem comprometer gerações futuras", C: "Preservação total sem uso dos recursos", D: "Industrialização com tecnologia verde" },
    correct: "B", advance: 3, retreat: 2
  }
];

// Retorna pergunta aleatória (sem repetir as últimas N)
const usedQuestions = [];
function getRandomQuestion() {
  const available = QUESTIONS.filter(q => !usedQuestions.includes(q.id));
  if (available.length === 0) usedQuestions.length = 0; // reset quando acabar
  const q = available[Math.floor(Math.random() * available.length)];
  usedQuestions.push(q.id);
  if (usedQuestions.length > 10) usedQuestions.shift();
  return q;
}
