// Lições diárias: conteúdos curtos sobre hábitos e nutrição.
// Uma lição nova é liberada por dia, contando a partir do cadastro.
// Os textos são educativos e gerais — não substituem orientação profissional.

export type Licao = {
  id: string;
  titulo: string;
  resumo: string;
  paragrafos: string[];
  /** Ação simples para praticar hoje. */
  desafio: string;
  icone: string;
};

export const LICOES: Licao[] = [
  {
    id: 'prato-equilibrado',
    titulo: 'O prato equilibrado',
    resumo: 'Metade vegetais, um quarto proteína, um quarto carboidrato.',
    icone: 'restaurant',
    paragrafos: [
      'Um jeito simples de montar refeições sem contar tudo é dividir o prato: metade com verduras e legumes, um quarto com uma fonte de proteína (feijão, ovo, frango, carne, peixe) e um quarto com carboidrato (arroz, batata, mandioca, macarrão).',
      'O tradicional arroz com feijão já resolve boa parte disso: os dois juntos formam uma proteína de boa qualidade e trazem fibras. Completar com salada e uma carne ou ovo fecha a conta.',
    ],
    desafio: 'No almoço de hoje, encha metade do prato com salada ou legumes antes de servir o resto.',
  },
  {
    id: 'proteina',
    titulo: 'Proteína em todas as refeições',
    resumo: 'Ela aumenta a saciedade e protege os músculos.',
    icone: 'barbell',
    paragrafos: [
      'A proteína é o nutriente que mais dá sensação de saciedade. Distribuir ao longo do dia, em vez de concentrar tudo no jantar, ajuda a controlar a fome e a manter a massa muscular, principalmente quando você está comendo menos para emagrecer.',
      'Boas fontes do dia a dia: ovos, iogurte natural, queijo branco, feijão, lentilha, frango, peixe e carnes magras.',
    ],
    desafio: 'Inclua uma fonte de proteína no café da manhã, como um ovo ou um iogurte.',
  },
  {
    id: 'agua',
    titulo: 'Água ao longo do dia',
    resumo: 'Sede às vezes parece fome.',
    icone: 'water',
    paragrafos: [
      'A necessidade de água varia com o peso, o clima e a atividade física. Uma referência comum é cerca de 35 ml por kg de peso por dia, contando também a água dos alimentos e de outras bebidas.',
      'Deixar uma garrafa à vista e beber um copo a cada refeição facilita. A cor da urina é um bom sinal: clara indica boa hidratação.',
    ],
    desafio: 'Registre no app cada copo de água que você beber hoje.',
  },
  {
    id: 'fibras',
    titulo: 'Fibras: as aliadas silenciosas',
    resumo: 'Saciedade, intestino em dia e açúcar no sangue mais estável.',
    icone: 'leaf',
    paragrafos: [
      'Fibras estão em feijões, frutas com casca, verduras, legumes, aveia e grãos integrais. Elas deixam a digestão mais lenta, o que prolonga a saciedade e ajuda a evitar picos de glicose.',
      'A maioria das pessoas come menos fibra do que precisa. Aumente aos poucos e beba mais água junto, para o intestino se acostumar.',
    ],
    desafio: 'Troque o suco por uma fruta inteira hoje.',
  },
  {
    id: 'rotulos',
    titulo: 'Como ler um rótulo',
    resumo: 'A lista de ingredientes vem em ordem de quantidade.',
    icone: 'reader',
    paragrafos: [
      'Os ingredientes aparecem do maior para o menor. Se açúcar, farinha refinada ou gordura vegetal estão entre os primeiros, o produto é feito principalmente disso.',
      'No Brasil, a lupa preta na frente da embalagem avisa quando há muito açúcar adicionado, gordura saturada ou sódio. Na tabela, compare sempre pela coluna de 100 g, não pela porção, que muda de marca para marca.',
    ],
    desafio: 'Leia o rótulo de um produto que você compra sempre e veja os três primeiros ingredientes.',
  },
  {
    id: 'ultraprocessados',
    titulo: 'Comida de verdade x ultraprocessados',
    resumo: 'Quanto menos processado, melhor.',
    icone: 'nutrition',
    paragrafos: [
      'O Guia Alimentar para a População Brasileira recomenda basear a alimentação em alimentos in natura ou minimamente processados (arroz, feijão, frutas, legumes, carnes, ovos, leite) e limitar os ultraprocessados.',
      'Ultraprocessados são formulações industriais com muitos aditivos: refrigerantes, salgadinhos de pacote, biscoitos recheados, macarrão instantâneo, embutidos. Costumam ter muitas calorias, açúcar, sal e gordura, e pouca saciedade.',
    ],
    desafio: 'Troque um ultraprocessado do seu dia por uma opção caseira ou in natura.',
  },
  {
    id: 'acucar',
    titulo: 'O açúcar escondido',
    resumo: 'Ele aparece com muitos nomes.',
    icone: 'cube',
    paragrafos: [
      'A Organização Mundial da Saúde recomenda que o açúcar adicionado fique abaixo de 10% das calorias do dia — e de preferência abaixo de 5%. Uma lata de refrigerante já pode passar da metade desse limite.',
      'No rótulo, ele também aparece como xarope de glicose, maltodextrina, açúcar invertido, dextrose e mel. Bebidas adoçadas são a maior fonte para a maioria das pessoas.',
    ],
    desafio: 'Passe o dia sem bebidas adoçadas, trocando por água ou café sem açúcar.',
  },
  {
    id: 'sodio',
    titulo: 'Sal e sódio',
    resumo: 'O excesso vem mais dos industrializados do que do saleiro.',
    icone: 'flask',
    paragrafos: [
      'A recomendação da OMS é consumir menos de 5 g de sal por dia, o que dá cerca de 2.000 mg de sódio. Embutidos, temperos prontos, salgadinhos, molhos e fast-food concentram boa parte do sódio que comemos.',
      'Ervas, alho, cebola, limão e pimenta dão sabor com pouco sal. O paladar se adapta em algumas semanas.',
    ],
    desafio: 'Cozinhe hoje sem tempero pronto em cubo ou sachê.',
  },
  {
    id: 'comer-devagar',
    titulo: 'Coma devagar',
    resumo: 'A saciedade demora alguns minutos para chegar.',
    icone: 'time',
    paragrafos: [
      'O corpo leva um tempo para avisar o cérebro de que você já comeu o suficiente. Quem come muito rápido tende a passar do ponto antes de perceber.',
      'Mastigar bem, apoiar os talheres entre as garfadas e comer sem a tela na frente ajudam a perceber a fome e a saciedade.',
    ],
    desafio: 'Faça uma refeição hoje sem celular nem TV, prestando atenção na comida.',
  },
  {
    id: 'porcoes',
    titulo: 'Porções com a mão',
    resumo: 'Uma régua que você leva para todo lugar.',
    icone: 'hand-left',
    paragrafos: [
      'Sem balança, a mão ajuda a estimar: a palma (sem os dedos) é mais ou menos uma porção de carne; o punho fechado, uma porção de arroz ou macarrão; o polegar, uma porção de gordura como azeite ou manteiga.',
      'Não é exato, mas é consistente — e a consistência é o que faz diferença no fim do mês. Use a foto do app para conferir e ajustar.',
    ],
    desafio: 'Antes de comer, compare a porção de carne com a palma da sua mão.',
  },
  {
    id: 'planejamento',
    titulo: 'Planejar é metade do caminho',
    resumo: 'Decidir com fome costuma dar errado.',
    icone: 'calendar',
    paragrafos: [
      'Escolhas feitas com muita fome ou pressa tendem a ser as menos equilibradas. Ter um plano para a semana, mesmo simples, reduz as decisões de última hora.',
      'Cozinhar uma base no fim de semana (arroz, feijão, uma proteína, legumes assados) e montar marmitas facilita os dias corridos. O plano alimentar do app pode servir de ponto de partida.',
    ],
    desafio: 'Abra o plano alimentar e escolha os almoços dos próximos três dias.',
  },
  {
    id: 'lanches',
    titulo: 'Lanches que sustentam',
    resumo: 'Combine fibra com proteína.',
    icone: 'cafe',
    paragrafos: [
      'Lanches só com carboidrato refinado (biscoito, pão branco puro) passam rápido e a fome volta logo. Juntar uma fibra com uma proteína segura mais tempo.',
      'Exemplos: fruta com iogurte natural, pão integral com ovo, castanhas com uma fruta, queijo branco com tomate.',
    ],
    desafio: 'Prepare um lanche da tarde com uma fruta e uma proteína.',
  },
  {
    id: 'sono',
    titulo: 'Sono e fome',
    resumo: 'Dormir mal aumenta a vontade de comer.',
    icone: 'moon',
    paragrafos: [
      'Noites mal dormidas alteram hormônios ligados à fome e à saciedade e aumentam a vontade de comer alimentos mais calóricos no dia seguinte.',
      'Para a maioria dos adultos, 7 a 9 horas por noite é o recomendado. Horários regulares e menos tela antes de deitar ajudam.',
    ],
    desafio: 'Hoje, desligue as telas 30 minutos antes de dormir.',
  },
  {
    id: 'carboidrato',
    titulo: 'Carboidrato não é vilão',
    resumo: 'O tipo e a quantidade importam mais.',
    icone: 'flame',
    paragrafos: [
      'Carboidratos são a principal fonte de energia do corpo. O problema costuma ser o excesso de refinados e açúcar, não o arroz com feijão.',
      'Prefira versões integrais e com fibras, ajuste a quantidade à sua meta e combine com proteína e vegetais, que deixam a digestão mais lenta.',
    ],
    desafio: 'Experimente trocar o arroz branco pelo integral em uma refeição.',
  },
  {
    id: 'gorduras',
    titulo: 'Gorduras boas',
    resumo: 'Pouca quantidade, muita energia.',
    icone: 'water-outline',
    paragrafos: [
      'Gordura tem 9 kcal por grama — mais que o dobro de carboidratos e proteínas (4 kcal por grama). Por isso pequenas quantidades de óleo, manteiga ou queijo somam muitas calorias.',
      'Prefira fontes como azeite, abacate, castanhas e peixes, e meça o óleo de cozinha com colher em vez de despejar direto da garrafa.',
    ],
    desafio: 'Meça com uma colher o óleo que usar para cozinhar hoje.',
  },
  {
    id: 'balanca',
    titulo: 'A balança oscila',
    resumo: 'Observe a tendência, não o dia.',
    icone: 'scale',
    paragrafos: [
      'O peso varia de um dia para o outro por causa de água, sal, intestino e ciclo menstrual. Uma alta de um dia raramente é gordura.',
      'Pese-se sempre nas mesmas condições (de manhã, em jejum, depois do banheiro) e acompanhe a média das semanas no gráfico do app.',
    ],
    desafio: 'Registre seu peso amanhã de manhã, nas mesmas condições de sempre.',
  },
  {
    id: 'consistencia',
    titulo: 'Consistência vale mais que perfeição',
    resumo: 'Um dia fora do plano não estraga nada.',
    icone: 'trending-up',
    paragrafos: [
      'O resultado vem do que você faz na maior parte dos dias, não de um dia perfeito. Uma refeição exagerada não desfaz uma semana boa.',
      'Depois de um deslize, a melhor estratégia é simplesmente voltar ao normal na próxima refeição, sem compensar com jejum longo ou culpa.',
    ],
    desafio: 'Registre todas as refeições de hoje, inclusive as que fugiram do plano.',
  },
  {
    id: 'fome-emocional',
    titulo: 'Fome física ou emocional?',
    resumo: 'Nem toda vontade de comer é fome.',
    icone: 'heart',
    paragrafos: [
      'A fome física aparece aos poucos e qualquer comida resolve. A emocional surge de repente, pede um alimento específico (geralmente doce ou gorduroso) e costuma vir com tédio, estresse ou ansiedade.',
      'Quando a vontade bater, espere dez minutos, beba água e pergunte o que você está sentindo. Às vezes é só cansaço.',
    ],
    desafio: 'Na próxima vontade de beliscar, espere 10 minutos antes de decidir.',
  },
  {
    id: 'alcool',
    titulo: 'Bebidas alcoólicas',
    resumo: 'Calorias que não matam a fome.',
    icone: 'beer',
    paragrafos: [
      'O álcool tem cerca de 7 kcal por grama e não dá saciedade. Além disso, costuma vir acompanhado de petiscos e diminui a atenção ao que se come.',
      'Se for beber, alterne com água, prefira doses menores e registre no app para enxergar o impacto na meta do dia.',
    ],
    desafio: 'Se for beber esta semana, intercale cada dose com um copo de água.',
  },
  {
    id: 'frutas',
    titulo: 'Fruta inteira é melhor que suco',
    resumo: 'O suco perde as fibras e concentra o açúcar.',
    icone: 'happy',
    paragrafos: [
      'Para fazer um copo de suco de laranja são necessárias várias laranjas. Você bebe o açúcar de todas elas em segundos, sem as fibras que dariam saciedade.',
      'Comer a fruta inteira, com bagaço e casca quando possível, sacia mais com menos calorias.',
    ],
    desafio: 'Coma duas frutas inteiras hoje.',
  },
  {
    id: 'cafe-da-manha',
    titulo: 'Café da manhã é obrigatório?',
    resumo: 'Depende de você.',
    icone: 'sunny',
    paragrafos: [
      'Não existe uma regra única. Algumas pessoas se sentem melhor comendo cedo; outras não sentem fome e preferem esperar. O que conta é o total do dia e a qualidade das refeições.',
      'Se você toma café, inclua proteína e fibra. Se pula, cuidado para não chegar ao almoço com fome excessiva e exagerar.',
    ],
    desafio: 'Observe hoje como sua fome se comporta até o almoço.',
  },
];

/** Quantas lições estão liberadas, contando 1 por dia desde o cadastro. */
export function licoesLiberadas(cadastroISO: string | null | undefined, hoje: Date = new Date()): number {
  if (!cadastroISO) return 1;
  const inicio = new Date(cadastroISO);
  const a = Date.UTC(inicio.getFullYear(), inicio.getMonth(), inicio.getDate());
  const b = Date.UTC(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
  const dias = Math.max(0, Math.floor((b - a) / 86_400_000));
  return Math.min(LICOES.length, dias + 1);
}

/** Dificuldades do questionário → lições mais úteis para quem marcou. */
export const LICOES_POR_DIFICULDADE: Record<string, string[]> = {
  'Belisco entre as refeições': ['lanches', 'fome-emocional'],
  'Vontade de doce': ['acucar', 'fome-emocional'],
  'Falta de tempo para cozinhar': ['planejamento', 'lanches'],
  'Como fora com frequência': ['porcoes', 'prato-equilibrado'],
  'Fome à noite': ['proteina', 'sono'],
  'Ansiedade ou comer emocional': ['fome-emocional', 'comer-devagar'],
  'Refrigerante e bebidas doces': ['acucar', 'frutas'],
  'Bebida alcoólica': ['alcool'],
  'Bebo pouca água': ['agua'],
  'Durmo mal': ['sono'],
  'Falta de constância': ['consistencia', 'balanca'],
};

/** Ordem das lições para esta pessoa: primeiro as ligadas às dificuldades dela. */
export function ordemDasLicoes(dificuldades: string[]): Licao[] {
  const prioridade = [...new Set(dificuldades.flatMap((d) => LICOES_POR_DIFICULDADE[d] ?? []))];
  const primeiras = prioridade.flatMap((id) => LICOES.filter((l) => l.id === id));
  return [...primeiras, ...LICOES.filter((l) => !prioridade.includes(l.id))];
}
