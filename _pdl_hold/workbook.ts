// Conteúdo do workbook PDL "O Líder Diante do Espelho".
// Fonte única usada pelo formulário público (/workbook) e pela visão do pastor.

export type Affirmation = { id: string; text: string };
export type Exercise = {
  title: string;
  intro?: string;
  columns: string[];
  // number = N linhas em branco; string[] = linhas com rótulo fixo na 1ª coluna.
  rows: number | string[];
};
export type Section = {
  n: number;
  title: string;
  reading: string;
  idea: string;
  affirmations: Affirmation[];
  questions: string[];
  exercise: Exercise;
};

export const SCALE = ["Nunca", "Raramente", "Às vezes", "Frequentemente", "Sempre"];

export const INTRO = {
  title: "O Líder Diante do Espelho",
  subtitle: "Workbook de diagnóstico · PDL — Programa de Desenvolvimento de Líderes",
  verse: "“Sonda-me, ó Deus, e conhece o meu coração.” — Salmo 139:23",
  howTo:
    "Este workbook acompanha o estudo “O Líder Diante do Espelho”. Ele não é uma prova, e ninguém vai corrigi-lo. Seu único objetivo é ajudar você a enxergar com honestidade onde está e para onde precisa ir.",
  commitment:
    "O compromisso do espelho: Não mentirei para mim mesmo, mesmo quando a verdade me fizer sentir mal a meu respeito.",
  steps: [
    "Reserve um tempo sem interrupções. Comece com uma breve oração usando o Salmo 139:23–24.",
    "Em cada seção, leia a ideia central e a leitura bíblica indicada.",
    "Pontue as afirmações pensando nos últimos 90 dias, e não no líder que você gostaria de ser.",
    "Responda às perguntas por escrito. Escrever obriga a ser mais honesto do que apenas pensar.",
    "Faça o exercício de cada seção.",
    "No final, confira seu Mapa do Espelho e monte seu plano de 30 dias.",
    "Compartilhe o resultado com seu acompanhante e marque os quatro encontros semanais.",
  ],
  tip: "Depois de responder, peça a alguém que convive com você (cônjuge, colega de equipe ou líder) que pontue as mesmas afirmações sobre você. A diferença entre as duas notas costuma revelar exatamente onde estão os seus pontos cegos.",
};

export const SECTIONS: Section[] = [
  {
    n: 1,
    title: "O Dom Sem Governo",
    reading: "Romanos 12:8; Mateus 25:14–30; Lucas 12:48",
    idea:
      "O dom pode levar você mais longe do que o seu caráter consegue sustentar. A influência foi confiada, não possuída, e um dia haverá prestação de contas.",
    affirmations: [
      { id: "s1a1", text: "Tenho consciência de que as pessoas me seguem, e trato isso como responsabilidade." },
      { id: "s1a2", text: "Meu caráter tem crescido no mesmo ritmo que minha influência." },
      { id: "s1a3", text: "Há pessoas com liberdade real para me dizer que estou indo na direção errada." },
      { id: "s1a4", text: "Vejo minha liderança como algo que me foi confiado por Deus, e não como algo que me pertence." },
    ],
    questions: [
      "Em que área o seu dom tem avançado mais rápido do que o seu caráter?",
      "Se as pessoas seguissem exatamente o seu exemplo dos últimos seis meses, para onde elas iriam?",
    ],
    exercise: {
      title: "O Motor e os Freios",
      intro:
        "Liste capacidades que fazem as pessoas seguirem você (o motor) e, ao lado, a área de caráter que precisa crescer para sustentá-las (os freios).",
      columns: ["Meu motor (dom, capacidade)", "Meus freios (caráter que precisa crescer)"],
      rows: 3,
    },
  },
  {
    n: 2,
    title: "O Liderado Mais Difícil",
    reading: "Provérbios 16:32; Provérbios 25:28; 1 Coríntios 9:24–27",
    idea:
      "O único liderado que você realmente pode controlar é você. Quando o líder não governa a si mesmo, tenta controlar os outros para compensar o próprio desequilíbrio.",
    affirmations: [
      { id: "s2a1", text: "Resolvo minhas emoções antes de entrar em reuniões e conversas difíceis." },
      { id: "s2a2", text: "Quando estou ansioso ou inseguro, não descarrego isso sobre a equipe." },
      { id: "s2a3", text: "Governo meus apetites (reconhecimento, conforto, controle), em vez de ser governado por eles." },
      { id: "s2a4", text: "Minha agenda reflete minhas prioridades reais, e não apenas as urgências dos outros." },
    ],
    questions: [
      "Em que situação recente você tentou mudar o comportamento de alguém quando, na verdade, precisava lidar com algo dentro de você?",
      "Como sua equipe percebe que você chegou num dia difícil? O que ela tem de fazer para se proteger do seu humor?",
    ],
    exercise: {
      title: "Os Três Territórios",
      intro: "Avalie de 1 a 10 a altura dos muros em cada território e escreva o que tem entrado por ali.",
      columns: ["Nota (1–10)", "O que tem entrado pelos muros baixos?"],
      rows: ["Emoções", "Apetites", "Agenda"],
    },
  },
  {
    n: 3,
    title: "A Conta Que Alguém Paga",
    reading: "Josué 7:1–12; Gálatas 6:5",
    idea:
      "Minha irresponsabilidade sempre vira responsabilidade de alguém. O que está escondido na tenda do líder enfraquece todo o arraial.",
    affirmations: [
      { id: "s3a1", text: "Minha equipe não precisa compensar áreas que eu deixo de cuidar." },
      { id: "s3a2", text: "Minha família não tem pago o preço do meu excesso de trabalho ou do meu cansaço." },
      { id: "s3a3", text: "Não há nada “escondido na tenda” que eu esteja evitando trazer à luz." },
      { id: "s3a4", text: "Assumo minha parte nos problemas antes de apontar a parte dos outros." },
    ],
    questions: [
      "Quem tem pago a conta das suas irresponsabilidades nos últimos meses?",
      "Se a sua equipe pudesse falar com total liberdade, o que diria que desce de você até ela?",
    ],
    exercise: {
      title: "Quem Está Pagando a Conta?",
      intro: "Identifique situações em que alguém absorveu o que era responsabilidade sua, e o que você fará a respeito.",
      columns: ["O que eu deixei de fazer", "Quem pagou a conta", "Como vou reparar"],
      rows: 3,
    },
  },
  {
    n: 4,
    title: "A Distância Entre Saber e Fazer",
    reading: "Tiago 1:22–25; Mateus 7:24–27; Romanos 7:15–8:4",
    idea:
      "A falha da liderança raramente está no que o líder não sabe; está no que ele sabe e não faz. A distância se fecha com graça, prática e prestação de contas.",
    affirmations: [
      { id: "s4a1", text: "Quando sei o que precisa ser feito, faço em tempo razoável." },
      { id: "s4a2", text: "Não uso o conhecimento como substituto da prática." },
      { id: "s4a3", text: "Pratico os conselhos que costumo dar aos outros." },
      { id: "s4a4", text: "Tenho alguém que acompanha meus compromissos e me pergunta se os cumpri." },
    ],
    questions: [
      "O que você sabe há muito tempo que precisa fazer, mas ainda não fez?",
      "Que conselho você costuma dar aos outros e não pratica?",
    ],
    exercise: {
      title: "Fechando a Distância",
      intro:
        "Marque qual das quatro razões mais mantém a distância aberta em cada item (custo, sensação de progresso, falta de testemunhas, recompensa escondida).",
      columns: ["O que eu sei", "Por que não faço", "Primeiro passo e data"],
      rows: 3,
    },
  },
  {
    n: 5,
    title: "Resultados Não Validam o Caráter",
    reading: "Salmo 73:1–17; Marcos 8:36",
    idea:
      "Ninguém precisa trocar o caráter pelo sucesso. Os que fizeram isso tiveram resultados apesar da falta de caráter, não por causa dela.",
    affirmations: [
      { id: "s5a1", text: "Não justifico atitudes erradas porque “estão funcionando”." },
      { id: "s5a2", text: "Avalio minha liderança também por quem estou me tornando, e não só pelos resultados." },
      { id: "s5a3", text: "Não invejo líderes bem-sucedidos que tratam mal as pessoas." },
      { id: "s5a4", text: "Minha família e minha equipe estão melhores do que quando comecei a liderar." },
    ],
    questions: [
      "Que exemplo de “sucesso sem caráter” mais influenciou sua forma de pensar sobre liderança?",
      "Se seus resultados dobrassem, mas sua família e sua equipe ficassem piores, você consideraria isso sucesso? Seja honesto.",
    ],
    exercise: {
      title: "Duas Colunas",
      intro: "Compare o que você está construindo por fora com o que está construindo por dentro.",
      columns: ["O que estou realizando", "Quem estou me tornando enquanto realizo"],
      rows: 3,
    },
  },
  {
    n: 6,
    title: "O Vendedor Interno",
    reading: "Jeremias 17:9; Gênesis 3:6; 1 Samuel 13:8–14",
    idea:
      "Raramente precisamos nos convencer de uma boa ideia. Sempre que você se pegar fazendo propaganda para si mesmo, pare.",
    affirmations: [
      { id: "s6a1", text: "Percebo quando estou tentando me convencer de algo que, no fundo, sei que não é certo." },
      { id: "s6a2", text: "Evito tomar decisões importantes quando estou cansado, ferido ou eufórico." },
      { id: "s6a3", text: "Meu ego não costuma ditar minhas reações quando sou contrariado." },
      { id: "s6a4", text: "Tenho alguém com liberdade para me perguntar: “Você está se vendendo essa ideia?”" },
    ],
    questions: [
      "Em qual dos cinco estados (cansado, pressionado, ferido, sozinho, bem-sucedido) você tomou suas piores decisões?",
      "Qual decisão que você está tomando agora exige muito esforço de convencimento? O que isso revela?",
    ],
    exercise: {
      title: "O Discurso do Vendedor",
      intro:
        "Escreva as frases que o seu vendedor interno mais usa, em que situação aparecem e qual é a verdade que as desmonta.",
      columns: ["A frase do vendedor", "Quando ela aparece", "A verdade que a desmonta"],
      rows: 3,
    },
  },
  {
    n: 7,
    title: "Não Mentirei para Mim Mesmo",
    reading: "Salmo 51:6; 2 Samuel 12:1–13; 2 Coríntios 7:9–10",
    idea:
      "Pior do que se sentir mal é haver algo errado em você e você não se sentir mal por isso. A verdade que dói hoje é a que cura amanhã.",
    affirmations: [
      { id: "s7a1", text: "Encaro verdades desconfortáveis sobre mim, mesmo quando me fazem sentir mal." },
      { id: "s7a2", text: "Não minimizo, comparo, adio, espiritualizo ou justifico meus erros." },
      { id: "s7a3", text: "Reconheço meus pecados com a mesma facilidade com que vejo os dos outros." },
      { id: "s7a4", text: "Tenho um “Natã” com acesso real à minha vida, e não apenas à minha imagem pública." },
    ],
    questions: [
      "Que verdade sobre você mesmo você tem evitado olhar porque ela faria você se sentir mal?",
      "Quem é o seu Natã? Se não existe, quem poderia ser?",
    ],
    exercise: {
      title: "As Cinco Mentiras",
      intro: "Para cada forma de mentira interior, escreva a frase que você costuma usar e a área em que ela aparece.",
      columns: ["A frase que eu uso", "Em que área"],
      rows: ["Minimizar", "Comparar", "Adiar", "Espiritualizar", "Justificar"],
    },
  },
  {
    n: 8,
    title: "Por Quê? De Verdade?",
    reading: "1 Reis 19:9–13; Jonas 4:4; Provérbios 20:5; Salmo 139:23–24",
    idea:
      "A primeira resposta defende você. A segunda revela você. Admitir o verdadeiro motivo já é um passo em direção a uma decisão melhor.",
    affirmations: [
      { id: "s8a1", text: "Pergunto a mim mesmo “por quê? de verdade?” antes de decisões importantes." },
      { id: "s8a2", text: "Consigo reconhecer quando medo, orgulho ou desejo de aprovação estão dirigindo minhas escolhas." },
      { id: "s8a3", text: "Peço a Deus, com sinceridade, que sonde meu coração." },
      { id: "s8a4", text: "Admito meus verdadeiros motivos, mesmo quando ainda não estou pronto para mudar." },
    ],
    questions: [
      "Se Deus perguntasse a você hoje “que fazes aqui?”, o que você responderia com honestidade?",
      "Que motivo verdadeiro você já sabe, mas ainda não teve coragem de dizer em voz alta?",
    ],
    exercise: {
      title: "As Três Camadas",
      intro: "Escolha duas decisões que você está tomando agora e desça pelas três camadas de motivação.",
      columns: ["Decisão", "Razão oficial", "Razão conveniente", "Razão verdadeira"],
      rows: 3,
    },
  },
  {
    n: 9,
    title: "Seu Nome e Sua História",
    reading: "Provérbios 22:1; 2 Crônicas 26; 2 Timóteo 4:6–8",
    idea:
      "Suas conquistas tornam seu nome conhecido. Sua autoliderança define o que ficará ligado a ele. Somos lembrados pelos momentos finais.",
    affirmations: [
      { id: "s9a1", text: "Invisto tanto em quem estou me tornando quanto no que estou realizando." },
      { id: "s9a2", text: "Minha família recebe o melhor de mim, e não apenas o que sobra." },
      { id: "s9a3", text: "À medida que me fortaleço, continuo dependente de Deus, ao contrário de Uzias." },
      { id: "s9a4", text: "Se minha história terminasse hoje, eu estaria em paz com o que seria lembrado." },
    ],
    questions: [
      "Que mudança, se feita agora, alteraria o que ficará ligado ao seu nome?",
    ],
    exercise: {
      title: "Currículo e Despedida",
      intro:
        "Escreva com sinceridade o que diriam hoje e o que você deseja que digam. A diferença entre as duas colunas é o seu plano de vida.",
      columns: ["Meu currículo (o que realizei)", "O que diriam na minha despedida hoje", "O que eu desejo que digam"],
      rows: 3,
    },
  },
];

// Perguntas padrão que aparecem no fim de cada seção.
export const SECTION_REFLECTIONS = [
  { suffix: "showing", kind: "open" as const, label: "O que Deus está me mostrando nesta área" },
  { suffix: "next", kind: "open" as const, label: "Meu próximo passo concreto" },
  { suffix: "until", kind: "short" as const, label: "Até quando" },
  { suffix: "who", kind: "short" as const, label: "Quem vai me acompanhar" },
];

export const MAP_INFO = {
  classify:
    "17 a 20 = Força · 12 a 16 = Atenção · 4 a 11 = Prioridade",
  totalBands: [
    { range: "150 a 180", text: "Autoliderança madura. Você tem dito a verdade a si mesmo. Seu próximo passo é ajudar outros líderes a construir essa honestidade." },
    { range: "120 a 149", text: "Base sólida, com pontos cegos. Concentre-se nas seções marcadas como Atenção e peça uma avaliação externa sobre elas." },
    { range: "90 a 119", text: "Distância perigosa entre saber e fazer. Escolha uma única seção de Prioridade e trabalhe nela pelos próximos 30 dias, com acompanhamento semanal." },
    { range: "36 a 89", text: "Hora de parar e olhar no espelho com ajuda. Converse com um pastor ou mentor antes de assumir novas responsabilidades." },
  ],
  questions: [
    "Quais são minhas duas maiores forças? Como posso usá-las para servir outros?",
    "Quais são minhas duas maiores prioridades? O que elas têm em comum?",
    "Se eu pedisse a alguém próximo para pontuar este workbook sobre mim, em qual seção a nota dele seria mais baixa que a minha?",
  ],
};

export const PLANO = {
  intro:
    "Escolha no máximo três compromissos, ligados às seções que você marcou como Prioridade. Menos compromissos cumpridos valem mais do que muitos abandonados.",
  columns: ["Seção", "Compromisso concreto", "Como vou medir", "Prazo"],
  rows: 3,
};

export const PACTO = {
  intro:
    "Diante de Deus, comprometo-me a não mentir para mim mesmo, a assumir a minha parte e a fechar a distância entre o que sei e o que faço.",
  blanks: [
    { id: "pacto_parar", label: "Nos próximos 30 dias, vou parar de me convencer de que…" },
    { id: "pacto_verdade", label: "A verdade é que…" },
    { id: "pacto_farei", label: "Por isso, farei…" },
    { id: "pacto_quem", label: "…e pedi a quem me acompanhe", short: true },
  ],
  signatures: [
    { id: "assinatura_lider", label: "Assinatura do líder (nome)" },
    { id: "assinatura_acompanhante", label: "Assinatura do acompanhante (nome)" },
  ],
};

export const WEEKS = [
  {
    id: "w1",
    title: "Semana 1 · O Espelho",
    questions: [
      "O que eu disse que faria e fiz? O que não fiz, e por quê de verdade?",
      "Que verdade desconfortável sobre mim apareceu nesta semana?",
    ],
  },
  {
    id: "w2",
    title: "Semana 2 · O Vendedor",
    questions: [
      "Em que momento o meu vendedor interno falou mais alto? Quem venceu?",
      "Qual dos três territórios (emoções, apetites, agenda) esteve mais desprotegido?",
    ],
  },
  {
    id: "w3",
    title: "Semana 3 · A Conta",
    questions: [
      "Alguém pagou a conta de alguma irresponsabilidade minha? O que fiz a respeito?",
      "Em que situação parei e perguntei o que um líder fiel faria? O que aconteceu?",
    ],
  },
  {
    id: "w4",
    title: "Semana 4 · O Nome",
    questions: [
      "O que mudou em mim nestes 30 dias? O que ainda não mudou?",
      "Se esta semana fosse a última, o que ficaria ligado ao meu nome? Qual é o meu próximo compromisso?",
    ],
  },
];

export const PRAYER = {
  title: "Oração do Espelho",
  lines: [
    "Senhor, sonda-me e conhece o meu coração. Prova-me e conhece os meus pensamentos.",
    "Tu desejas a verdade no íntimo. Livra-me de mentir para mim mesmo.",
    "Silencia o vendedor que mora em mim e dá-me coragem para ouvir o que precisa ser ouvido.",
    "Perdoa-me pelo que sei e não fiz. Dá-me força para praticar a tua Palavra, e não apenas ouvi-la.",
    "Que o dom que me confiaste seja governado por um caráter formado por ti.",
    "E que, no fim, o meu nome esteja ligado à fidelidade. Em nome de Jesus, amém.",
  ],
  quote: "“Toda grande liderança começa no espelho.”",
};

// ---- helpers de pontuação (usados no formulário e na visão do pastor) ----

export function sectionSubtotal(answers: Record<string, unknown>, n: number): number {
  let sum = 0;
  for (let i = 1; i <= 4; i++) {
    const v = Number(answers[`s${n}a${i}`]);
    if (v >= 1 && v <= 5) sum += v;
  }
  return sum;
}

export function totalScore(answers: Record<string, unknown>): number {
  let t = 0;
  for (const s of SECTIONS) t += sectionSubtotal(answers, s.n);
  return t;
}

export function classifySection(subtotal: number): "Força" | "Atenção" | "Prioridade" {
  if (subtotal >= 17) return "Força";
  if (subtotal >= 12) return "Atenção";
  return "Prioridade";
}
