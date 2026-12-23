import { Player, system, world } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { PROPS } from "./config.js";
import { contar, dar } from "./inventario.js";

/*
 * Diário da Expedição: missões em ordem. A atual aparece no Diário; ao completar, vem a recompensa e a próxima.
 * Tipos:
 *   ter      ter `qtd` do item no inventário (conferido a cada 2 s)
 *   comer    comer o item `qtd` vezes
 *   colocar  colocar o bloco `qtd` vezes
 *   diario   abrir o Diário
 */
type Objetivo =
  | { tipo: "ter"; item: string; qtd: number }
  | { tipo: "comer"; item: string; qtd: number }
  | { tipo: "colocar"; bloco: string; qtd: number }
  | { tipo: "diario" };
type Missao = { id: string; objetivo: Objetivo; recompensa: Array<{ item: string; quantidade: number }> };

export const MISSOES: ReadonlyArray<Missao> = [
  { id: "chegada", objetivo: { tipo: "diario" }, recompensa: [{ item: "minecraft:torch", quantidade: 8 }] },
  { id: "acai", objetivo: { tipo: "ter", item: "am:acai", qtd: 5 }, recompensa: [{ item: "minecraft:bowl", quantidade: 2 }] },
  { id: "mandioca", objetivo: { tipo: "ter", item: "am:mandioca", qtd: 4 }, recompensa: [{ item: "minecraft:coal", quantidade: 4 }] },
  { id: "farinha", objetivo: { tipo: "ter", item: "am:farinha", qtd: 12 }, recompensa: [{ item: "minecraft:iron_ingot", quantidade: 2 }] },
  { id: "acai_farinha", objetivo: { tipo: "comer", item: "am:acai_com_farinha", qtd: 1 }, recompensa: [{ item: "am:guarana", quantidade: 2 }] },
  { id: "castanha", objetivo: { tipo: "ter", item: "am:castanha", qtd: 3 }, recompensa: [{ item: "minecraft:cocoa_beans", quantidade: 4 }] },
  { id: "guarana", objetivo: { tipo: "comer", item: "am:guarana", qtd: 1 }, recompensa: [{ item: "minecraft:jungle_sapling", quantidade: 4 }] },
  { id: "replantar", objetivo: { tipo: "colocar", bloco: "minecraft:jungle_sapling", qtd: 4 }, recompensa: [{ item: "minecraft:bone_meal", quantidade: 8 }] },
];

type Estado = { feitas: string[]; contagem: Record<string, number> };

function ler(j: Player): Estado {
  try {
    const v = j.getDynamicProperty(PROPS.missoes);
    if (typeof v === "string") return JSON.parse(v) as Estado;
  } catch {
    // estado estragado: recomeça
  }
  return { feitas: [], contagem: {} };
}
const gravar = (j: Player, e: Estado) => j.setDynamicProperty(PROPS.missoes, JSON.stringify(e));

export const atual = (j: Player): Missao | undefined => {
  const e = ler(j);
  return MISSOES.find((m) => !e.feitas.includes(m.id));
};

function progresso(j: Player, m: Missao, e: Estado): number {
  const o = m.objetivo;
  if (o.tipo === "ter") return Math.min(o.qtd, contar(j, o.item));
  if (o.tipo === "diario") return e.contagem[m.id] ?? 0;
  return Math.min(o.qtd, e.contagem[m.id] ?? 0);
}
const alvo = (m: Missao): number => (m.objetivo.tipo === "diario" ? 1 : m.objetivo.qtd);

function conferir(j: Player): void {
  const e = ler(j);
  const m = MISSOES.find((x) => !e.feitas.includes(x.id));
  if (!m || progresso(j, m, e) < alvo(m)) return;
  e.feitas.push(m.id);
  gravar(j, e);
  for (const r of m.recompensa) dar(j, r.item, r.quantidade);
  j.playSound("random.levelup");
  j.sendMessage({ translate: "am.missao.feita", with: { rawtext: [{ translate: `am.missao.${m.id}` }] } });
  const prox = MISSOES.find((x) => !e.feitas.includes(x.id));
  if (prox) j.sendMessage({ translate: "am.missao.proxima", with: { rawtext: [{ translate: `am.missao.${prox.id}` }] } });
  else j.sendMessage({ translate: "am.missao.todas" });
}

/** Soma 1 na missão atual se ela for deste tipo e deste item/bloco. */
function somar(j: Player, tipo: Objetivo["tipo"], id?: string): void {
  const m = atual(j);
  if (!m || m.objetivo.tipo !== tipo) return;
  const o = m.objetivo;
  if ((o.tipo === "comer" && o.item !== id) || (o.tipo === "colocar" && o.bloco !== id)) return;
  const e = ler(j);
  e.contagem[m.id] = (e.contagem[m.id] ?? 0) + 1;
  gravar(j, e);
  conferir(j);
}

export function abrirDiario(j: Player): void {
  somar(j, "diario");
  const e = ler(j);
  const m = MISSOES.find((x) => !e.feitas.includes(x.id));
  const corpo = m
    ? { rawtext: [
        { translate: "am.diario.atual" }, { text: "\n\n§l" }, { translate: `am.missao.${m.id}` }, { text: "§r\n" },
        { translate: `am.missao.${m.id}.dica` }, { text: `\n\n§7${progresso(j, m, e)} / ${alvo(m)}§r\n\n` },
        { translate: "am.diario.feitas", with: [String(e.feitas.length), String(MISSOES.length)] },
      ] }
    : { rawtext: [{ translate: "am.missao.todas" }] };
  new ActionFormData().title({ translate: "item.am:diario.name" }).body(corpo).button({ translate: "am.diario.fechar" }).show(j).catch(() => undefined);
}

export function registrarMissoes(): void {
  world.afterEvents.itemUse.subscribe(({ source, itemStack }) => {
    if (itemStack.typeId === "am:diario") system.run(() => abrirDiario(source));
  });
  world.afterEvents.itemCompleteUse.subscribe(({ source, itemStack }) => somar(source, "comer", itemStack.typeId));
  world.afterEvents.playerPlaceBlock.subscribe(({ player, block }) => somar(player, "colocar", block.typeId));
  // As missões de "ter" são conferidas a cada 2 s.
  system.runInterval(() => {
    for (const j of world.getPlayers()) if (atual(j)?.objetivo.tipo === "ter") conferir(j);
  }, 40);
}
