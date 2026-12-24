// Catálogo de exercícios e programas de treino.
// Para criar o treino do próximo mês: adicione um novo objeto no fim de PROGRAMS.
// O aplicativo detecta o programa novo e oferece a troca, sem apagar o histórico.

// step  = quanto o peso sobe/desce por toque (kg)
// start = palpite conservador para o primeiro dia, só até existir histórico
// unit  = como contar o peso
// mult  = 2 quando o peso é "de cada halter" (usado no volume total)
export const EXERCISES = {
  'rosca-direta': {
    name: 'Rosca direta', gear: 'Barra W', muscle: 'Bíceps', step: 2, start: 10,
    unit: 'peso total, contando a barra',
    how: ['Em pé, pés na largura do quadril, cotovelos colados no corpo.', 'Suba a barra em 1 segundo até o bíceps contrair todo.', 'Desça devagar, contando 2 ou 3 segundos.'],
    avoid: 'Balançar o tronco para ajudar. Se precisou balançar, está pesado.',
  },
  'rosca-polia': {
    name: 'Rosca na polia baixa', gear: 'Polia com barra', muscle: 'Bíceps', step: 2.5, start: 10,
    unit: 'peso marcado na máquina',
    how: ['Fique a um passo da polia, cotovelos parados ao lado do corpo.', 'Puxe a barra até perto do peito.', 'Volte devagar sem deixar as placas baterem.'],
    avoid: 'Levar os cotovelos para a frente no fim do movimento.',
  },
  'rosca-martelo': {
    name: 'Rosca martelo', gear: 'Halteres', muscle: 'Bíceps e antebraço', step: 1, start: 6, mult: 2,
    unit: 'peso de cada halter',
    how: ['Segure os halteres com as palmas viradas uma para a outra.', 'Suba os dois juntos sem mexer os cotovelos.', 'Desça em 2 ou 3 segundos até esticar o braço.'],
    avoid: 'Girar o punho no meio do caminho.',
  },
  'martelo-corda': {
    name: 'Martelo na polia', gear: 'Polia com corda', muscle: 'Bíceps e antebraço', step: 2.5, start: 10,
    unit: 'peso marcado na máquina',
    how: ['Polia embaixo, segure a corda com os polegares para cima.', 'Suba até a altura do peito com os cotovelos parados.', 'Desça controlando até esticar o braço.'],
    avoid: 'Inclinar o corpo para trás.',
  },
  'rosca-alternada': {
    name: 'Rosca alternada sentado', gear: 'Halteres', muscle: 'Bíceps', step: 1, start: 6, mult: 2,
    unit: 'peso de cada halter',
    how: ['Sente com o banco levemente inclinado e os braços soltos.', 'Suba um braço girando a palma para cima.', 'Desça inteiro antes de subir o outro. 12 repetições são 12 de cada lado.'],
    avoid: 'Tirar as costas do banco para dar impulso.',
  },
  'rosca-scott': {
    name: 'Rosca Scott', gear: 'Máquina', muscle: 'Bíceps', step: 2.5, start: 10,
    unit: 'peso marcado na máquina',
    how: ['Ajuste o banco para a axila encostar no topo do apoio.', 'Suba até o antebraço quase ficar na vertical.', 'Desça devagar até quase esticar o braço.'],
    avoid: 'Soltar o peso no fim da descida, que força o cotovelo.',
  },
  'triceps-corda': {
    name: 'Tríceps na corda', gear: 'Polia alta', muscle: 'Tríceps', step: 2.5, start: 10,
    unit: 'peso marcado na máquina',
    how: ['Cotovelos colados no corpo, tronco um pouco inclinado.', 'Empurre para baixo e abra a corda no final.', 'Volte até o antebraço passar da linha do cotovelo.'],
    avoid: 'Deixar os cotovelos subirem junto com a corda.',
  },
  'triceps-maquina': {
    name: 'Mergulho na máquina', gear: 'Máquina', muscle: 'Tríceps', step: 5, start: 20,
    unit: 'peso marcado na máquina',
    how: ['Sente com as costas apoiadas e os cotovelos apontando para trás.', 'Empurre para baixo até quase esticar os braços.', 'Volte devagar até o cotovelo formar 90 graus.'],
    avoid: 'Encolher os ombros em direção às orelhas.',
  },
  'triceps-barra': {
    name: 'Tríceps na barra', gear: 'Polia alta', muscle: 'Tríceps', step: 2.5, start: 12.5,
    unit: 'peso marcado na máquina',
    how: ['Segure a barra na largura dos ombros, cotovelos no corpo.', 'Empurre até esticar os braços e segure 1 segundo.', 'Suba devagar até a altura do peito.'],
    avoid: 'Empurrar com o peso do corpo em vez do braço.',
  },
  'triceps-frances': {
    name: 'Tríceps francês', gear: 'Um halter, sentado', muscle: 'Tríceps', step: 1, start: 7,
    unit: 'peso do halter',
    how: ['Sentado, segure um halter com as duas mãos acima da cabeça.', 'Desça atrás da cabeça até sentir o tríceps alongar.', 'Suba até esticar os braços, com os cotovelos apontando para a frente.'],
    avoid: 'Arquear a lombar. Mantenha a barriga firme.',
  },
  'frances-polia': {
    name: 'Tríceps francês na polia', gear: 'Polia com corda', muscle: 'Tríceps', step: 2.5, start: 7.5,
    unit: 'peso marcado na máquina',
    how: ['De costas para a polia, segure a corda atrás da cabeça.', 'Estenda os braços para a frente e para cima.', 'Volte devagar até sentir alongar.'],
    avoid: 'Abrir demais os cotovelos.',
  },
  'leg-press': {
    name: 'Leg press', gear: 'Máquina', muscle: 'Pernas e glúteos', step: 5, start: 40,
    unit: 'só as anilhas ou placas',
    how: ['Pés na largura dos ombros, no meio da plataforma.', 'Desça até o joelho chegar perto de 90 graus.', 'Empurre com o pé inteiro sem travar o joelho.'],
    avoid: 'Descer tanto que o quadril descola do banco.',
  },
  extensora: {
    name: 'Cadeira extensora', gear: 'Máquina', muscle: 'Frente da coxa', step: 5, start: 20,
    unit: 'peso marcado na máquina',
    how: ['Joelho alinhado com o eixo da máquina.', 'Estique as pernas em 1 segundo.', 'Desça em 2 ou 3 segundos.'],
    avoid: 'Dar um chute para vencer o começo do movimento.',
  },
  flexora: {
    name: 'Cadeira flexora', gear: 'Máquina', muscle: 'Atrás da coxa', step: 5, start: 20,
    unit: 'peso marcado na máquina',
    how: ['Costas no banco e joelho alinhado com o eixo da máquina.', 'Puxe o rolo para baixo e para trás.', 'Volte devagar até quase esticar.'],
    avoid: 'Levantar o quadril do banco.',
  },
  'mesa-flexora': {
    name: 'Mesa flexora', gear: 'Máquina', muscle: 'Atrás da coxa', step: 5, start: 15,
    unit: 'peso marcado na máquina',
    how: ['Deite de bruços com os joelhos logo fora do banco.', 'Puxe o rolo em direção ao glúteo.', 'Desça devagar.'],
    avoid: 'Tirar o quadril do banco para ajudar.',
  },
  puxada: {
    name: 'Puxada na frente', gear: 'Polia alta', muscle: 'Costas e bíceps', step: 5, start: 25,
    unit: 'peso marcado na máquina',
    how: ['Segure a barra com as palmas viradas para você, na largura dos ombros.', 'Puxe até perto do queixo levando os cotovelos para baixo.', 'Suba devagar até esticar os braços.'],
    avoid: 'Deitar o tronco para trás a cada repetição.',
  },
  remada: {
    name: 'Remada baixa', gear: 'Polia ou máquina', muscle: 'Costas e bíceps', step: 5, start: 25,
    unit: 'peso marcado na máquina',
    how: ['Peito aberto e coluna reta.', 'Puxe até o umbigo juntando as escápulas.', 'Volte devagar esticando os braços.'],
    avoid: 'Balançar o tronco para a frente e para trás.',
  },
  'remada-halter': {
    name: 'Remada com halter', gear: 'Halter e banco', muscle: 'Costas e bíceps', step: 2, start: 10,
    unit: 'peso do halter, um lado por vez',
    how: ['Apoie um joelho e uma mão no banco, costas retas.', 'Puxe o halter em direção ao quadril.', 'Desça devagar. Faça um lado inteiro e depois o outro.'],
    avoid: 'Girar o tronco para levantar o peso.',
  },
  'supino-maquina': {
    name: 'Supino na máquina', gear: 'Máquina', muscle: 'Peito e tríceps', step: 5, start: 20,
    unit: 'peso marcado na máquina',
    how: ['Ajuste o banco para as mãos ficarem na linha do peito.', 'Empurre até quase esticar os braços.', 'Volte devagar até a mão chegar perto do peito.'],
    avoid: 'Tirar as costas do encosto.',
  },
  'supino-halter': {
    name: 'Supino com halteres', gear: 'Halteres e banco', muscle: 'Peito e tríceps', step: 2, start: 10, mult: 2,
    unit: 'peso de cada halter',
    how: ['Deite com os pés firmes no chão.', 'Empurre os halteres para cima do peito.', 'Desça até os cotovelos passarem um pouco da linha do banco.'],
    avoid: 'Abrir os cotovelos em 90 graus. Deixe mais perto do corpo.',
  },
  desenvolvimento: {
    name: 'Desenvolvimento', gear: 'Máquina', muscle: 'Ombros e tríceps', step: 5, start: 15,
    unit: 'peso marcado na máquina',
    how: ['Mãos na altura dos ombros, costas apoiadas.', 'Empurre para cima sem travar o cotovelo.', 'Desça até a altura do queixo.'],
    avoid: 'Arquear a lombar para terminar a repetição.',
  },
  'desenvolvimento-halter': {
    name: 'Desenvolvimento com halteres', gear: 'Halteres, sentado', muscle: 'Ombros e tríceps', step: 1, start: 6, mult: 2,
    unit: 'peso de cada halter',
    how: ['Sentado, halteres na altura das orelhas.', 'Empurre para cima até quase esticar.', 'Desça devagar.'],
    avoid: 'Deixar os punhos dobrarem para trás.',
  },
  'abdominal-maquina': {
    name: 'Abdominal na máquina', gear: 'Máquina', muscle: 'Abdômen', step: 5, start: 15,
    unit: 'peso marcado na máquina',
    how: ['Segure os apoios sem puxar com os braços.', 'Enrole o tronco soltando o ar.', 'Volte devagar.'],
    avoid: 'Puxar com os braços em vez da barriga.',
  },
  'abdominal-polia': {
    name: 'Abdominal na polia', gear: 'Polia com corda', muscle: 'Abdômen', step: 2.5, start: 12.5,
    unit: 'peso marcado na máquina',
    how: ['De joelhos, segure a corda ao lado da cabeça.', 'Enrole o tronco levando os cotovelos em direção às coxas.', 'Volte devagar.'],
    avoid: 'Sentar no calcanhar. O quadril fica parado.',
  },
};

export const PROGRAMS = [
  {
    id: 'mes-1-bracos',
    name: 'Mês 1: braços',
    goal: 'Pegar rotina, dar base para bíceps e tríceps e gastar energia com um pouco de cardio.',
    weeksTotal: 4,
    perWeek: 2,
    weeks: [
      { name: 'Aprender', reps: 12, cardio: 10, tip: 'Termine cada série sentindo que faria mais 3 ou 4 repetições.' },
      { name: 'Firmar', reps: 12, cardio: 12, tip: 'Termine sentindo que faria mais 2 ou 3 repetições.' },
      { name: 'Subir peso', reps: 10, cardio: 12, tip: 'Menos repetições, um pouco mais de peso.' },
      { name: 'Consolidar', reps: 10, cardio: 15, tip: 'As últimas séries devem ser difíceis, mas com boa forma.' },
    ],
    // Dias "main" se alternam e contam para as 4 semanas. O bônus é livre.
    days: [
      { id: 'A', name: 'Bíceps em foco', main: true, slots: [
        ['rosca-direta', 'rosca-polia'], ['leg-press', 'extensora'], ['triceps-corda', 'triceps-maquina'],
        ['puxada', 'remada'], ['rosca-martelo', 'martelo-corda'] ] },
      { id: 'B', name: 'Tríceps em foco', main: true, slots: [
        ['triceps-barra', 'triceps-maquina'], ['flexora', 'mesa-flexora'], ['rosca-alternada', 'rosca-scott'],
        ['supino-maquina', 'supino-halter'], ['triceps-frances', 'frances-polia'] ] },
      { id: 'C', name: 'Bônus: corpo e cardio', main: false, cardioExtra: 10, slots: [
        ['remada', 'remada-halter'], ['desenvolvimento', 'desenvolvimento-halter'], ['abdominal-maquina', 'abdominal-polia'] ] },
    ],
  },
];

export const CARDIO = ['Esteira inclinada', 'Bicicleta', 'Elíptico', 'Remo', 'Escada'];
