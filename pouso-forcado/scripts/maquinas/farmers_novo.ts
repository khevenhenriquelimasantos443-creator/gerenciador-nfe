import { Block, BlockCustomComponent, BlockStates, Entity, EntityDamageCause, GameMode, ItemStack, Player, system, world } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { iconeDe, nomeDe } from "../catalogo/catalogo.js";
import { DADOS_F53 } from "../conteudo/gerado.js";
import { aviso } from "../jogador/hud.js";
import { registrarAcao } from "../missoes/progresso.js";
import { gravar, ler, lerEm, gravarEm } from "../util/dados.js";
import { avisarErro } from "../util/erros.js";
import { quebrado, semAviso } from "../util/explosao.js";
import { darAoJogador, gastarDaMao } from "../util/inventario.js";
import { carregarItem, comum, ItemSalvo, salvarItem, simples } from "../util/itens.js";
import { abrirUmMenu } from "../util/menus.js";

/*
 * 1.34.0: Farmer's Delight 1.3.0 (o mais novo). Tortas e banquetes em bloco servidos aos pedaços; Composto Orgânico
 * que vira Solo Rico; Solo Rico que acelera o que cresce em cima e encostado (e cogumelo em cima vira colônia); Rede de
 * Segurança (sem dano de queda, quica); Cesto (junta o que cai em cima); bebidas e comidas com os efeitos do mod;
 * presunto dos porcos (com faca); rações para cachorro e cavalo. Tudo por evento ou pelo tick do próprio bloco.
 */
const PORCOES = DADOS_F53.porcoes as unknown as Readonly<Record<string, readonly [string, number, boolean]>>;
// O que fica do banquete servido (as tabelas de saque do mod). Inteiro, ele volta como item; a torta, como o bolo, não volta.
const SOBRAS = DADOS_F53.sobras as unknown as Readonly<Record<string, readonly string[]>>;
const SELVAGENS = new Set<string>(DADOS_F53.selvagens as unknown as string[]);
const FACA = (i?: ItemStack) => !!i?.typeId.startsWith("cl:faca_");

// ---------- Tortas e banquetes ----------
export const porcoesComp: BlockCustomComponent = {
  onPlayerInteract({ player: j, block: b }) {
    if (!j) return;
    const def = PORCOES[b.typeId];
    if (!def) return;
    const [porcao, total, tigela] = def;
    const resta = ler<number>("porcoes", b, total);
    const mao = j.getComponent("minecraft:inventory")?.container?.getItem(j.selectedSlotIndex);
    if (tigela && mao?.typeId !== "minecraft:bowl")
      return aviso(j, { translate: "cl.fd.porcoes", with: { rawtext: [nomeDe(b.typeId), { text: String(resta) }, { translate: "cl.fd.com_tigela" }] } }, 3);
    if (tigela) gastarDaMao(j);
    // A travessa de rolinhos serve um de cada (fatia de alga, salmão, bacalhau).
    const item = b.typeId === "cl:travessa_rolinhos" ? ["cl:fatia_rolo_alga", "cl:rolinho_salmao", "cl:rolinho_bacalhau"][resta % 3] : porcao;
    darAoJogador(j, item, 1);
    j.playSound("random.eat", { volume: 0.4 });
    registrarAcao(j, PORCOES[b.typeId][2] ? "fd2_banquete" : "fd2_torta");
    if (resta <= 1) {
      const { dimension: dim } = b, centro = b.center(), sobras = SOBRAS[b.typeId] ?? [];
      gravar("porcoes", b, undefined);
      semAviso(b);
      b.setType("minecraft:air");
      for (const s of sobras) dim.spawnItem(new ItemStack(s, 1), centro);
    } else gravar("porcoes", b, resta - 1);
  },
};

// ---------- Composto e Solo Rico ----------
const ESTADOS_IDADE = ["growth", "age", "cl:idade", "cl:estagio", "minecraft:growth"];
/** Uma etapa a mais de crescimento (como um pouco de farinha de osso). */
function crescer(b: Block | undefined): void {
  if (!b || b.isAir) return;
  for (const nome of ESTADOS_IDADE) {
    let v: unknown;
    try {
      v = b.permutation.getState(nome as never);
    } catch {
      continue;
    }
    if (typeof v !== "number") continue;
    const max = Math.max(...((BlockStates.get(nome)?.validValues as number[] | undefined) ?? [v]));
    if (v < max)
      try {
        b.setPermutation(b.permutation.withState(nome as never, (v + 1) as never));
      } catch {
        // estado com outro limite
      }
    return;
  }
}
export const soloComp: BlockCustomComponent = {
  onTick({ block: b }) {
    if (b.typeId === "cl:composto_organico") {
      // Vira Solo Rico depois de 4 vezes (mais rápido com água ou cogumelo encostado).
      let ajuda = 0;
      for (const v of [b.north(), b.south(), b.east(), b.west(), b.above()]) if (v && /water|mushroom/.test(v.typeId)) ajuda++;
      const n = ler<number>("composto", b, 0) + 1 + ajuda;
      if (n >= 4) {
        gravar("composto", b, undefined);
        b.setType("cl:solo_rico");
        const j = b.dimension.getPlayers({ location: b.center(), maxDistance: 16, closest: 1 })[0];
        if (j) registrarAcao(j, "fd2_solo");
      } else gravar("composto", b, n);
      return;
    }
    const cima = b.above();
    if (cima?.typeId === "minecraft:brown_mushroom") return void cima.setType("cl:colonia_cogumelo_marrom");
    if (cima?.typeId === "minecraft:red_mushroom") return void cima.setType("cl:colonia_cogumelo_vermelho");
    crescer(cima);
    // As plantações encostadas (na terra arada do lado) também.
    for (const v of [b.north(), b.south(), b.east(), b.west()]) if (v?.typeId === "minecraft:farmland") crescer(v.above());
  },
  onPlayerInteract({ player: j, block: b }) {
    if (j) aviso(j, b.typeId === "cl:composto_organico" ? "cl.fd.composto" : "cl.fd.solo", 4);
  },
};

// ---------- Rede de Segurança ----------
export const redeComp: BlockCustomComponent = {
  onEntityFallOn({ entity }) {
    if (!entity || entity.isSneaking) return;
    try {
      const v = entity.getVelocity();
      entity.applyKnockback({ x: v.x, z: v.z }, Math.min(1, Math.abs(v.y) * 0.8 + 0.3));
    } catch {
      // sem física
    }
  },
};

// ---------- Cesto ----------
const CESTO_MAX = 27;
const CESTOS: ReadonlySet<string> = new Set(["cl:cesto", "cl:cesto_bambu"]);
/** Soma `n` itens comuns nas pilhas iguais e, se preciso, em pilhas novas (1.64.0: cada item solto ocupava uma pilha inteira). */
function somar(lista: ItemSalvo[], t: string, n: number): boolean {
  const max = new ItemStack(t, 1).maxAmount, iguais = lista.filter((p) => p.t === t && p.n < max && simples(p));
  if (iguais.reduce((s, p) => s + max - p.n, 0) + (CESTO_MAX - lista.length) * max < n) return false;
  for (const p of iguais) {
    const q = Math.min(max - p.n, n);
    p.n += q;
    n -= q;
  }
  for (; n > 0; n -= max) lista.push({ t, n: Math.min(n, max) });
  return true;
}
/** Cestos de antes da 1.64.0, cheios de pilhas de 1: junta as iguais. */
function juntar(lista: ItemSalvo[]): ItemSalvo[] {
  const nova: ItemSalvo[] = [];
  for (const p of lista) if (!simples(p) || !somar(nova, p.t, p.n)) nova.push(p);
  return nova;
}
export const cestoComp: BlockCustomComponent = {
  onTick({ block: b }) {
    let itens;
    try {
      itens = b.dimension.getEntities({ type: "minecraft:item", location: { x: b.x + 0.5, y: b.y + 1.2, z: b.z + 0.5 }, maxDistance: 1.2 });
    } catch {
      return;
    }
    if (!itens.length) return;
    let lista = lerEm<ItemSalvo[]>("cesto", b.dimension, b.location, []);
    if (lista.length >= CESTO_MAX) lista = juntar(lista);
    // 1.64.0: primeiro grava, depois tira do chão; o que não puder ser guardado inteiro fica no chão.
    const levados: Entity[] = [];
    for (const e of itens) {
      try {
        const i = e.getComponent("minecraft:item")?.itemStack;
        if (!i) continue;
        if (comum(i)) {
          if (somar(lista, i.typeId, i.amount)) levados.push(e);
          continue;
        }
        const s = lista.length < CESTO_MAX ? salvarItem(i, b) : null;
        if (!s) continue;
        lista.push(s);
        levados.push(e);
      } catch (erro) {
        avisarErro("cesto", erro);
      }
    }
    if (!levados.length) return;
    gravarEm("cesto", b.dimension, b.location, lista);
    for (const e of levados) e.remove();
  },
  onPlayerInteract({ player: j, block: b }) {
    if (j) abrirUmMenu(j, () => abrirCesto(j, b));
  },
};
async function abrirCesto(j: Player, b: Block): Promise<void> {
  const lista = lerEm<ItemSalvo[]>("cesto", b.dimension, b.location, []);
  const f = new ActionFormData().title({ translate: `tile.${b.typeId}.name` }).body({ translate: "cl.fd.cesto", with: [String(lista.length)] });
  for (const s of lista) f.button({ rawtext: [nomeDe(s.t), { text: ` §8x${s.n}` }] }, iconeDe(s.t));
  const r = await f.show(j);
  if (r.canceled || r.selection === undefined) return;
  // 1.64.0: com o menu aberto o Cesto continua juntando e outro jogador pode ter tirado: só vale se ainda é o mesmo item.
  const agora = lerEm<ItemSalvo[]>("cesto", b.dimension, b.location, []);
  const s = agora[r.selection], visto = lista[r.selection];
  if (!s || !visto || (simples(s) && simples(visto) ? s.t !== visto.t : JSON.stringify(s) !== JSON.stringify(visto))) return;
  agora.splice(r.selection, 1);
  gravarEm("cesto", b.dimension, b.location, agora.length ? agora : undefined);
  const it = carregarItem(s, b);
  if (it) darAoJogador(j, it);
}

// ---------- Efeitos das comidas e bebidas novas ----------
const RUINS = new Set(["poison", "wither", "nausea", "blindness", "hunger", "slowness", "weakness", "mining_fatigue", "darkness"]);
function tirarUmEfeito(j: Player, soRuim: boolean): void {
  const lista = j.getEffects().filter((e) => !soRuim || RUINS.has(e.typeId.replace("minecraft:", "")));
  const e = lista[Math.floor(Math.random() * lista.length)];
  if (e) j.removeEffect(e.typeId);
}
// O Creme de Baga Brilhante dá Brilho (glowing) no mod; o Bedrock não tem esse efeito, então aqui ele só alimenta.
const COMER: Readonly<Record<string, (j: Player) => void>> = {
  "cl:sidra_maca": (j) => j.addEffect("absorption", 1200, { amplifier: 0 }),
  "cl:chocolate_quente": (j) => tirarUmEfeito(j, true),
  "cl:garrafa_leite": (j) => tirarUmEfeito(j, false),
  "cl:suco_melancia": (j) => {
    const h = j.getComponent("minecraft:health");
    if (h) h.setCurrentValue(Math.min(h.effectiveMax, h.currentValue + 2));
  },
  "cl:picole_melancia": (j) => j.extinguishFire(),
  "cl:fatia_bolo": (j) => j.addEffect("speed", 400, { amplifier: 0, showParticles: false }),
  "cl:fatia_torta_maca": (j) => j.addEffect("speed", 600, { amplifier: 0, showParticles: false }),
  "cl:fatia_cheesecake": (j) => j.addEffect("speed", 600, { amplifier: 0, showParticles: false }),
  "cl:fatia_torta_chocolate": (j) => j.addEffect("speed", 600, { amplifier: 0, showParticles: false }),
  "cl:fatia_torta_abobora": (j) => j.addEffect("speed", 600, { amplifier: 0, showParticles: false }),
  "cl:salada_nether": (j) => Math.random() < 0.3 && j.addEffect("nausea", 240, { amplifier: 0 }),
};

// Rações: quem come cada uma e os efeitos (DogFoodItem e HorseFeedItem do mod). Só bicho domado.
const RACOES: Readonly<Record<string, { bichos: readonly string[]; efeitos: readonly (readonly [string, number])[] }>> = {
  "cl:racao_cachorro": { bichos: ["minecraft:wolf"], efeitos: [["speed", 0], ["strength", 0], ["resistance", 0]] },
  "cl:racao_cavalo": { bichos: ["minecraft:horse", "minecraft:donkey", "minecraft:mule"], efeitos: [["speed", 1], ["jump_boost", 0]] },
};
export const aceitaRacao = (id: string, alvo: Entity): boolean => !!RACOES[id]?.bichos.includes(alvo.typeId) && alvo.hasComponent("minecraft:is_tamed");
export function darRacao(j: Player, alvo: Entity, id: string): void {
  alvo.getComponent("minecraft:health")?.resetToMaxValue();
  for (const [ef, amplifier] of RACOES[id].efeitos) alvo.addEffect(ef, 6000, { amplifier });
  gastarDaMao(j);
  if (id === "cl:racao_cachorro" && j.getGameMode() !== GameMode.Creative) darAoJogador(j, "minecraft:bowl"); // a tigela volta
  aviso(j, { translate: "cl.fd.racao", with: { rawtext: [{ translate: `entity.${alvo.typeId.replace("minecraft:", "")}.name` }] } }, 3);
}

export function registrarFarmersNovo(): void {
  world.afterEvents.itemCompleteUse.subscribe(({ itemStack, source: j }) => {
    const f = COMER[itemStack.typeId];
    if (f)
      try {
        f(j);
      } catch {
        // efeito com outro nome
      }
  });
  // Presunto: porco ou hoglin abatido com faca.
  world.afterEvents.entityDie.subscribe(({ deadEntity, damageSource }) => {
    const j = damageSource.damagingEntity;
    if (!(j instanceof Player) || !["minecraft:pig", "minecraft:hoglin"].includes(deadEntity.typeId)) return;
    const mao = j.getComponent("minecraft:inventory")?.container?.getItem(j.selectedSlotIndex);
    if (FACA(mao)) deadEntity.dimension.spawnItem(new ItemStack("cl:presunto", 1), deadEntity.location);
  });
  // Rações: cachorro domado e cavalo ganham vida e força (5 min, como no mod).
  world.beforeEvents.playerInteractWithEntity.subscribe((ev) => {
    const id = ev.itemStack?.typeId, { target: alvo, player: j } = ev;
    if (!id || !aceitaRacao(id, alvo)) return;
    ev.cancel = true;
    system.run(() => {
      if (alvo.isValid) darRacao(j, alvo, id);
    });
  });
  // Rede de Segurança: cair nela não machuca.
  world.beforeEvents.entityHurt.subscribe(
    (ev) => {
      const l = ev.hurtEntity.location;
      try {
        const b = ev.hurtEntity.dimension.getBlock({ x: Math.floor(l.x), y: Math.floor(l.y - 0.3), z: Math.floor(l.z) });
        if (b?.typeId === "cl:rede_seguranca") ev.cancel = true;
      } catch {
        // fora do mundo
      }
    },
    { allowedDamageCauses: [EntityDamageCause.fall] },
  );
  // Plantas selvagens: a missão de achar uma.
  world.afterEvents.playerBreakBlock.subscribe(({ player, brokenBlockPermutation }) => {
    if (SELVAGENS.has(brokenBlockPermutation.type.id)) registrarAcao(player, "fd2_selvagem");
  });
  // 1.64.0: quebrar o Cesto solta o que ele juntou (antes, sumia tudo). Torta ou banquete quebrado e composto não deixam a
  // conta antiga para o próximo bloco posto no lugar.
  quebrado(({ player, block: b, dimension: dim, brokenBlockPermutation }) => {
    const id = brokenBlockPermutation.type.id;
    if (CESTOS.has(id)) {
      const lista = lerEm<ItemSalvo[]>("cesto", dim, b.location, []);
      gravarEm("cesto", dim, b.location, undefined);
      for (const s of lista) {
        const i = carregarItem(s, b);
        if (i) dim.spawnItem(i, b.center());
      }
    } else if (id in PORCOES) {
      const total = PORCOES[id][1], inteiro = lerEm<number>("porcoes", dim, b.location, total) >= total;
      gravarEm("porcoes", dim, b.location, undefined);
      if (SOBRAS[id] && player.getGameMode() !== GameMode.Creative) for (const s of inteiro ? [id] : SOBRAS[id]) dim.spawnItem(new ItemStack(s, 1), b.center());
    }
    if (id === "cl:composto_organico") gravarEm("composto", dim, b.location, undefined);
  });
}
