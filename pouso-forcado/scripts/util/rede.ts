import { Block, Dimension, LocationOutOfWorldBoundariesError, system, world } from "@minecraft/server";
import { ARMAZENAMENTO, ENERGIA, IDS } from "../config.js";
import { BLOCOS_ENERGIA } from "../conteudo/energia.js";
import { DADOS_F17, DADOS_F24, DADOS_F29, DADOS_F39, DADOS_F42, DADOS_F68 } from "../conteudo/gerado.js";
import { definirEstado, lerEstado } from "./blocos.js";
import { gravar, ler } from "./dados.js";
import { limparAoQuebrar, quebrado } from "./explosao.js";

/*
 * Rede de energia: quem precisa (gerador ou máquina) faz uma busca em largura a partir de si, andando pelos cabos e blocos
 * de energia, do mais perto para o mais longe, e usa as baterias e células que achar.
 * A carga fica no estado cl:carga de cada bateria; nas Células de Energia (Fase 17, Thermal Expansion), que guardam muito
 * mais, fica numa propriedade do mundo (util/dados.ts) e vai para o item se a célula for quebrada.
 * 1.64.0:
 * - uma busca só para tudo: a energia passa por dentro das baterias e células, cheias ou vazias, e todas contam na tela da
 *   máquina (antes a tela só via a primeira de cada caminho);
 * - consumir() é tudo ou nada: se a rede não tem o bastante, não tira nada (antes gastava o que havia e a máquina não
 *   trabalhava);
 * - blocos que dividem a mesma energia (canal Ender, frequência do Entrelaçador, Matriz de Indução) contam uma vez só;
 * - as baterias achadas por cada máquina ficam na memória por até 30 s (e são buscadas de novo quando alguém põe ou quebra
 *   um cabo, uma bateria ou um gerador, ou quando a energia não chega): a busca era o maior peso de uma base grande.
 * Custo de uma busca: no máximo ENERGIA.rede.maxBlocos cabos/blocos de energia (×6 vizinhos).
 */
const CARGA = "cl:carga";
// Por onde a energia passa: cabos e os próprios blocos de energia (máquinas não conduzem).
// Células de Energia (Thermal, Fase 17) e Cubos de Energia (Mekanism, 1.3.0): capacidade em E.
// e Bancos de Capacitores (Ender IO, 1.8.0).
export const CELULAS: Readonly<Record<string, number>> = { ...DADOS_F17.celulas, ...DADOS_F24.cubos, ...DADOS_F29.bancos, ...DADOS_F39.celulas, ...DADOS_F42.celulas };
// Powah! (1.18.0): cabos e geradores também passam energia.
const POWAH = DADOS_F39.niveis.flatMap((n) => [`cl:cabo_powah_${n}`, `cl:furnator_${n}`, `cl:magmator_${n}`, `cl:termogerador_${n}`, `cl:painel_solar_${n}`, `cl:reator_${n}`]);
// 1.51.0: os Cabos Universais do Mekanism.
const CONDUTORES = new Set<string>([IDS.cabo, "cl:conduto_energia", "cl:conduto_energia_aprimorado", "cl:conduto_energia_ender", ...POWAH, ...DADOS_F68.cabos, IDS.bateria, IDS.painelSolar, IDS.gerador, IDS.moinho, "cl:dinamo_redstone", "cl:tesseract", ...Object.keys(CELULAS)]);

/*
 * 1.55.0: uma regra só para os braços de todos os cabos de energia (o Cabo, os Condutos do Ender IO, os Cabos do Powah!
 * e os Cabos Universais do Mekanism): liga em outro cabo de qualquer família, em gerador, bateria, célula, em toda máquina
 * que gasta energia (lista feita no build por tools/gerar-energia.mjs, lendo o código de cada máquina) e nos baús que o
 * Terminal alcança pela rede. Antes cada família tinha a sua lista e muitas máquinas ficavam de fora: a energia passava,
 * mas o braço não aparecia.
 */
const LIGA_NO_CABO = new Set<string>([...CONDUTORES, ...BLOCOS_ENERGIA, ...ARMAZENAMENTO.conteineres]);
/** O braço de um cabo de energia aparece encostado neste bloco. */
export const ligaNoCabo = (id: string): boolean => LIGA_NO_CABO.has(id) || especiais.has(id);
// Os cabos feitos antes da 1.55.0 ficaram com os braços da regra velha: na primeira vez que a energia passa por um cabo
// na sessão, ele refaz os braços (uma vez só por cabo, então o custo some depois do primeiro ciclo das máquinas).
let aoPassar: (b: Block) => void = () => {};
const refeitos = new Set<string>();
export function definirAoPassarNoCabo(fn: (b: Block) => void): void {
  aoPassar = fn;
}
function passou(b: Block, k: string): void {
  if (refeitos.has(k)) return;
  refeitos.add(k);
  try {
    aoPassar(b);
  } catch {
    // vizinho num chunk descarregado: fica para a próxima sessão
  }
}

// Tesseract (1.2.0): a busca também pula para os outros Tesseracts da mesma frequência (scripts/maquinas/energia_extra.ts).
let paresDe: (b: Block) => Block[] = () => [];
export function definirPares(fn: (b: Block) => Block[]): void {
  paresDe = fn;
}

const chave = (b: Block) => `${b.dimension.id}|${b.x},${b.y},${b.z}`;
const PASSOS = [[0, 1, 0], [0, -1, 0], [0, 0, -1], [0, 0, 1], [1, 0, 0], [-1, 0, 0]] as const;
type No = { b: Block; dim: Dimension; d: string; x: number; y: number; z: number; k: string };

/**
 * Anda pela rede a partir de `origem`, do mais perto para o mais longe, e chama `visitar` uma vez para cada bloco encostado
 * nela, até ele devolver true. Os cabos, os geradores, as baterias e as células levam adiante; o resto não.
 * Devolve false se um pedaço da rede estava num chunk descarregado.
 */
function percorrer(origem: Block, visitar: (b: Block) => boolean, maxBlocos: number): boolean {
  const vistos = new Set<string>([chave(origem)]);
  const fila: No[] = [];
  let inteira = true;
  const encostar = (dim: Dimension, d: string, x: number, y: number, z: number): void => {
    const k = `${d}|${x},${y},${z}`;
    if (vistos.has(k)) return;
    vistos.add(k);
    try {
      const b = dim.getBlock({ x, y, z });
      if (b) fila.push({ b, dim, d, x, y, z, k });
      else inteira = false;
    } catch (e) {
      if (!(e instanceof LocationOutOfWorldBoundariesError)) inteira = false;
    }
  };
  const emVolta = (dim: Dimension, d: string, x: number, y: number, z: number): void => {
    for (const [dx, dy, dz] of PASSOS) encostar(dim, d, x + dx, y + dy, z + dz);
  };
  const { dimension, x, y, z } = origem;
  emVolta(dimension, dimension.id, x, y, z);
  let condutores = 0; // só cabos e blocos de energia contam para o limite (o ar em volta não)
  for (let i = 0; i < fila.length; i++) {
    const n = fila[i];
    if (visitar(n.b)) break;
    const id = n.b.typeId;
    if (!CONDUTORES.has(id)) continue;
    passou(n.b, n.k);
    if (++condutores > maxBlocos) break;
    emVolta(n.dim, n.d, n.x, n.y, n.z);
    if (id === "cl:tesseract") for (const p of paresDe(n.b)) encostar(p.dimension, p.dimension.id, p.x, p.y, p.z);
  }
  return inteira;
}

/** Primeiro bloco da rede (vizinhos e o que estiver ligado por cabos) que satisfaz `quer`. */
export function procurarNaRede(origem: Block, quer: (b: Block) => boolean): Block | undefined {
  let achado: Block | undefined;
  percorrer(origem, (b) => {
    if (!quer(b)) return false;
    achado = b;
    return true;
  }, ENERGIA.rede.maxBlocos);
  return achado;
}

/** Todos os blocos da rede que satisfazem `quer` (até `max`), andando por até `maxBlocos` condutores. */
export function coletarNaRede(origem: Block, quer: (b: Block) => boolean, max: number, maxBlocos: number): Block[] {
  const achados: Block[] = [];
  percorrer(origem, (b) => {
    if (quer(b)) achados.push(b);
    return achados.length >= max;
  }, maxBlocos);
  return achados;
}

// ---------- Quem guarda energia ----------
type Armazem = {
  carga(b: Block): number;
  capacidade(b: Block): number;
  mudar(b: Block, delta: number): void;
  /** Quanto pode sair e entrar agora, quando há um limite além da carga e do espaço (Provedor da Matriz de Indução). */
  sai?(b: Block): number;
  entra?(b: Block): number;
  /** Blocos com a mesma chave são a mesma energia (canal, frequência, matriz): contam uma vez só por rede. */
  chave?(b: Block): string | undefined;
  /** Só guarda unidades inteiras (a bateria: um estado de 0 a 15). */
  inteiro?: boolean;
};
const arredondar = (n: number): number => Math.round(n * 1e6) / 1e6; // sem 0,30000000000000004 na carga salva
const BATERIA: Armazem = {
  carga: (b) => lerEstado<number>(b, CARGA),
  capacidade: () => ENERGIA.bateriaMax,
  mudar: (b, d) => definirEstado(b, CARGA, Math.max(0, Math.min(ENERGIA.bateriaMax, Math.round(lerEstado<number>(b, CARGA) + d)))),
  inteiro: true,
};
const CELULA: Armazem = {
  carga: (b) => ler<number>("celula", b, 0),
  capacidade: (b) => CELULAS[b.typeId],
  mudar: (b, d) => gravar("celula", b, Math.max(0, arredondar(ler<number>("celula", b, 0) + d))),
};
// Armazéns com regra própria (1.19.0: a rede Ender do Powah!, onde a carga é a do canal e não a do bloco).
const especiais = new Map<string, Armazem>();
export function registrarArmazem(ids: readonly string[], a: Armazem): void {
  for (const id of ids) especiais.set(id, a);
}
/** Todos os blocos que guardam energia (o teste de carga confere se o pistão não os move). */
export const blocosArmazem = (): string[] => [...new Set([IDS.bateria, ...Object.keys(CELULAS), ...especiais.keys()])];
const armazemDe = (id: string): Armazem | undefined => especiais.get(id) ?? (id === IDS.bateria ? BATERIA : CELULAS[id] !== undefined ? CELULA : undefined);
export const capacidadeDe = (b: Block): number => armazemDe(b.typeId)?.capacidade(b) ?? 0;
export const cargaDe = (b: Block): number => armazemDe(b.typeId)?.carga(b) ?? 0;

// ---------- A lista de baterias de cada máquina ----------
const VALE = 600, REFAZ = 200; // ticks: quanto a lista vale, e a idade mínima para buscar de novo quando a energia não chega
type Busca = { lista: Block[]; versao: number; em: number; ate: number };
const buscas = new Map<string, Busca>();
let versao = 0;
/** Um cabo, bateria ou gerador apareceu, sumiu ou mudou de ligação: as máquinas procuram de novo. */
export const redeMudou = (): void => void versao++;

function armazensDe(origem: Block): Block[] {
  const k = chave(origem), agora = system.currentTick;
  const antes = buscas.get(k);
  if (antes && antes.versao === versao && agora < antes.ate) return antes.lista;
  const lista: Block[] = [];
  const inteira = percorrer(origem, (b) => {
    if (armazemDe(b.typeId)) lista.push(b);
    return false;
  }, ENERGIA.rede.maxBlocos);
  if (buscas.size > 2000) buscas.clear(); // máquinas que já não existem
  // Rede cortada por um chunk descarregado: a lista só vale neste tick.
  buscas.set(k, { lista, versao, em: agora, ate: agora + (inteira ? VALE : 1) });
  return lista;
}
/** Joga fora a lista velha desta máquina; devolve se vale a pena procurar de novo. */
function buscarDeNovo(origem: Block): boolean {
  const k = chave(origem), b = buscas.get(k);
  if (!b || system.currentTick - b.em < REFAZ) return false;
  buscas.delete(k);
  return true;
}
/** Chama `fn` para cada armazém da rede, do mais perto para o mais longe, até ele devolver true. */
function cadaArmazem(origem: Block, fn: (b: Block, a: Armazem) => boolean): boolean {
  const canais = new Set<string>();
  for (const b of armazensDe(origem)) {
    const a = b.isValid ? armazemDe(b.typeId) : undefined;
    if (!a) continue; // descarregou ou virou outro bloco
    const c = a.chave?.(b);
    if (c !== undefined) {
      if (canais.has(c)) continue;
      canais.add(c);
    }
    if (fn(b, a)) return true;
  }
  return false;
}

/** A carga e a capacidade somadas das baterias e células ligadas a este bloco (para a tela da máquina). */
export function energiaDaRede(origem: Block): { carga: number; capacidade: number; armazens: number } {
  let carga = 0, capacidade = 0, armazens = 0;
  cadaArmazem(origem, (b, a) => {
    carga += a.carga(b);
    capacidade += a.capacidade(b);
    armazens++;
    return false;
  });
  return { carga, capacidade, armazens };
}

const POUCO = 1e-6;
const espacoEm = (b: Block, a: Armazem): number => {
  const n = Math.max(0, a.entra ? a.entra(b) : a.capacidade(b) - a.carga(b));
  return a.inteiro ? Math.floor(n + POUCO) : n;
};
/** Quanta energia ainda cabe na rede, contando até `ate`. */
export function espacoNaRede(origem: Block, ate: number): number {
  let n = 0;
  const somar = () => cadaArmazem(origem, (b, a) => (n += espacoEm(b, a)) >= ate - POUCO);
  if (!somar() && buscarDeNovo(origem)) {
    n = 0;
    somar();
  }
  return Math.min(ate, n);
}
/** Cabe pelo menos 1 E na rede? Gerador que queima combustível só acende se couber (a rede cheia não gasta nada, como nos mods). */
export const redeAceita = (origem: Block): boolean => espacoNaRede(origem, 1) >= 1 - POUCO;

/** Manda até `unidades` para baterias/células com espaço. Retorna quantas foram guardadas. */
export function gerar(origem: Block, unidades: number): number {
  let falta = unidades;
  const dar = () =>
    cadaArmazem(origem, (b, a) => {
      let n = Math.min(falta, espacoEm(b, a));
      if (a.inteiro) n = Math.floor(n + POUCO);
      if (n > 0) {
        a.mudar(b, n);
        falta -= n;
      }
      return falta <= POUCO;
    });
  if (unidades > 0 && !dar() && buscarDeNovo(origem)) dar();
  return falta <= POUCO ? unidades : unidades - falta;
}

/**
 * Manda `unidades` inteiras por várias saídas (as Tomadas de um reator ou turbina): divide entre elas e oferece às outras o
 * que uma não aceitou. Retorna quantas foram guardadas. 1.64.0: antes cada saída levava uma parte do que faltava, e com 2 ou
 * mais Tomadas de 25% a 33% da energia se perdia.
 */
export function gerarPor(saidas: readonly Block[], unidades: number): number {
  const total = Math.floor(unidades + POUCO);
  let falta = total;
  for (let volta = 0; volta < 2; volta++)
    for (let i = 0; i < saidas.length && falta > 0; i++) falta -= gerar(saidas[i], volta ? falta : Math.ceil(falta / (saidas.length - i)));
  return total - falta;
}

type Parte = { b: Block; a: Armazem; n: number };
/** De onde tirar `unidades` (número inteiro), do mais perto para o mais longe; se não houver tudo, o que houver em unidades inteiras. */
function planejar(origem: Block, unidades: number): { total: number; partes: Parte[] } {
  const partes: Parte[] = [];
  let soma = 0;
  cadaArmazem(origem, (b, a) => {
    const falta = unidades - soma, tem = Math.max(0, a.sai ? a.sai(b) : a.carga(b));
    const n = Math.min(a.inteiro ? Math.ceil(falta - POUCO) : falta, tem);
    if (n > 0) {
      partes.push({ b, a, n });
      soma += n;
    }
    return soma >= unidades - POUCO;
  });
  const total = soma >= unidades - POUCO ? unidades : Math.floor(soma + POUCO);
  // As baterias só dão unidades inteiras: a fração que sobrou na soma volta para as células.
  let sobra = soma - total;
  for (const p of partes) {
    if (sobra <= POUCO) break;
    if (p.a.inteiro) continue;
    const x = Math.min(sobra, p.n);
    p.n -= x;
    sobra -= x;
  }
  return { total, partes };
}
function tirarAte(origem: Block, unidades: number, soTudo: boolean): number {
  if (unidades <= 0) return 0;
  let p = planejar(origem, unidades);
  if (p.total < unidades && buscarDeNovo(origem)) p = planejar(origem, unidades);
  if (p.total <= 0 || (soTudo && p.total < unidades)) return 0;
  for (const { b, a, n } of p.partes) if (n > 0) a.mudar(b, -n);
  return p.total;
}
/** Tira `unidades` (1 por padrão) de baterias/células com carga. Tudo ou nada: retorna true se conseguiu. */
export const consumir = (origem: Block, unidades = 1): boolean => unidades <= 0 || tirarAte(origem, unidades, true) > 0;
/** Tira até `max` unidades inteiras, o que houver. Retorna quantas vieram. */
export const retirar = (origem: Block, max: number): number => tirarAte(origem, Math.floor(max + POUCO), false);

export function registrarRede(): void {
  limparAoQuebrar(BLOCOS_ENERGIA, ["ce", "resto"]); // o troco de energia de cada máquina some com ela
  const mudou = (id: string) => {
    if (CONDUTORES.has(id) || armazemDe(id)) redeMudou();
  };
  world.afterEvents.playerPlaceBlock.subscribe(({ block }) => mudou(block.typeId));
  quebrado(({ brokenBlockPermutation }) => mudou(brokenBlockPermutation.type.id));
}
