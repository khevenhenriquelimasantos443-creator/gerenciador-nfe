import { Block, Dimension, RawMessage, Vector3, world } from "@minecraft/server";

/*
 * Dados guardados por bloco (Fases 15+): um JSON numa propriedade do mundo com chave
 * "cl:<tipo>:<dimensão>:x,y,z". Apagar o bloco deve apagar a chave (esquecer()).
 * E um registro de "detalhes" para a linha do "o que estou olhando" (jogador/olhar.ts).
 */
export const chaveDe = (tipo: string, b: { x: number; y: number; z: number; dimension: Dimension }) =>
  `cl:${tipo}:${b.dimension.id}:${b.x},${b.y},${b.z}`;

export function ler<T>(tipo: string, b: Block, padrao: T): T {
  return lerJson(world, chaveDe(tipo, b), padrao);
}

export function gravar<T>(tipo: string, b: Block, d: T | undefined): void {
  gravarJson(world, chaveDe(tipo, b), d);
}

/** Lê pela posição (para blocos que não estão carregados ou já foram quebrados). */
export function lerEm<T>(tipo: string, dim: Dimension, p: Vector3, padrao: T): T {
  return lerJson(world, `cl:${tipo}:${dim.id}:${p.x},${p.y},${p.z}`, padrao);
}

export function gravarEm<T>(tipo: string, dim: Dimension, p: Vector3, d: T | undefined): void {
  gravarJson(world, `cl:${tipo}:${dim.id}:${p.x},${p.y},${p.z}`, d);
}

const detalhes = new Map<string, (b: Block) => RawMessage | undefined>();
/** Registra o detalhe mostrado no "o que estou olhando" para um tipo de bloco. */
export function registrarDetalhe(ids: string | string[], fn: (b: Block) => RawMessage | undefined): void {
  for (const id of Array.isArray(ids) ? ids : [ids]) detalhes.set(id, fn);
}
export const detalheRegistrado = (b: Block) => detalhes.get(b.typeId)?.(b);

/** Tamanho de cada pedaço: 10.000 caracteres, para ficar abaixo de 32 KB mesmo se o limite for em bytes UTF-8 (até 3 bytes por caractere). A leitura usa o número de pedaços gravado, então mundos com pedaços de 30.000 continuam lendo. */
const PEDACO = 10000;

/**
 * 1.64.0: JSON de qualquer tamanho numa propriedade do mundo, de uma entidade ou de um item. Até PEDACO letras é uma
 * propriedade só, como sempre foi; maior, vai em pedaços (nome#0, nome#1... e nome#n com a quantidade). Antes, o que passava
 * de 32.767 letras (Túmulo, corpo, mochila ou baú grande cheios de ferramentas) dava erro e os itens sumiam.
 */
type Alvo = {
  getDynamicProperty(nome: string): boolean | number | string | Vector3 | undefined;
  setDynamicProperty(nome: string, valor?: number | string): void;
};
export function lerJson<T>(alvo: Alvo, nome: string, padrao: T): T {
  let txt = alvo.getDynamicProperty(nome);
  if (typeof txt !== "string") {
    const n = alvo.getDynamicProperty(`${nome}#n`);
    if (typeof n !== "number") return padrao;
    txt = "";
    for (let i = 0; i < n; i++) txt += (alvo.getDynamicProperty(`${nome}#${i}`) as string | undefined) ?? "";
  }
  try {
    return JSON.parse(txt) as T;
  } catch {
    return padrao;
  }
}
export function gravarJson(alvo: Alvo, nome: string, dados: unknown): void {
  const txt = dados === undefined ? undefined : JSON.stringify(dados);
  const antes = alvo.getDynamicProperty(`${nome}#n`);
  const n = txt !== undefined && txt.length > PEDACO ? Math.ceil(txt.length / PEDACO) : 0;
  for (let i = 0; i < n; i++) alvo.setDynamicProperty(`${nome}#${i}`, txt!.slice(i * PEDACO, (i + 1) * PEDACO));
  if (n) alvo.setDynamicProperty(`${nome}#n`, n);
  if (typeof antes === "number") {
    for (let i = n; i < antes; i++) alvo.setDynamicProperty(`${nome}#${i}`, undefined);
    if (!n) alvo.setDynamicProperty(`${nome}#n`, undefined);
  }
  alvo.setDynamicProperty(nome, n ? undefined : txt);
}

/** JSON grande do mundo em pedaços (cada propriedade dinâmica do Bedrock aceita até 32 KB). */
export function lerGrande<T>(nome: string, padrao: T): T {
  const n = (world.getDynamicProperty(`${nome}#n`) as number | undefined);
  if (n === undefined) {
    // formato antigo: uma propriedade só
    const v = world.getDynamicProperty(nome);
    try {
      return typeof v === "string" ? (JSON.parse(v) as T) : padrao;
    } catch {
      return padrao;
    }
  }
  let txt = "";
  for (let i = 0; i < n; i++) txt += (world.getDynamicProperty(`${nome}#${i}`) as string | undefined) ?? "";
  try {
    return txt ? (JSON.parse(txt) as T) : padrao;
  } catch {
    return padrao;
  }
}
export function gravarGrande(nome: string, dados: unknown): void {
  const txt = JSON.stringify(dados);
  const antes = (world.getDynamicProperty(`${nome}#n`) as number | undefined) ?? 0;
  const n = Math.ceil(txt.length / PEDACO);
  for (let i = 0; i < n; i++) world.setDynamicProperty(`${nome}#${i}`, txt.slice(i * PEDACO, (i + 1) * PEDACO));
  for (let i = n; i < antes; i++) world.setDynamicProperty(`${nome}#${i}`, undefined);
  world.setDynamicProperty(`${nome}#n`, n);
  world.setDynamicProperty(nome, undefined);
}
