import { Block, BlockCustomComponent, BlockVolume, Entity, GameMode, ItemStack, Player, system, Vector3, world } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { registrarNoCatalogo, Receita } from "../catalogo/catalogo.js";
import { DADOS_F39 } from "../conteudo/gerado.js";
import { aviso } from "../jogador/hud.js";
import { registrarAcao } from "../missoes/progresso.js";
import { gravar, gravarEm, ler, lerEm, registrarDetalhe, lerGrande, gravarGrande } from "../util/dados.js";
import { rf, rfPorTick } from "../util/energia.js";
import { darAoJogador, emPilhas, gastarDaMao, itemNaMao } from "../util/inventario.js";
import { levarNoItem, registrarNoProprio, resumoDe } from "../util/item_guarda.js";
import { contar, entrada, entregar, gastarCE, primeiro, produzir, saida, tirar } from "../util/maquina.js";
import { gerar, redeAceita, registrarArmazem, retirar } from "../util/rede.js";
import { toqueNovo } from "../util/toque.js";
import { cargaDoItem, itemCelula } from "./energia_extra.js";
import { ceuAberto, solAlto } from "./mekanism_extra.js";
import { limparAoQuebrar, quebrado, semAviso } from "../util/explosao.js";

/*
 * Powah! (1.18.0), com os números do código do mod (owmii/Powah): 7 níveis de cada gerador, célula e cabo.
 * - Furnator: queima combustível de fornalha (o baú em cima ou toque com ele): 30 RF por tick de queima, gerando no
 *   ritmo do nível (15 a 4.800 RF/t).
 * - Magmator: lava (balde: 100.000 RF), no mesmo ritmo do Furnator.
 * - Termogerador: calor embaixo (lava 1.000, magma 800, Bloco de Cristal Ardente 2.800) × água; gera nível × calor /
 *   1.000 e gasta 1 mB de água por tick (tanque de 4 baldes; uma fonte de água encostada não acaba).
 * - Painel Solar: de dia, com céu aberto.
 * - Células e cabos entram na rede de energia (util/rede.ts e os condutos em condutos.ts).
 * - Orbe Energizador: até 6 itens dentro; as Hastes Energizadoras a até 4 blocos, ligadas à energia, mandam RF para
 *   ele no ritmo do nível delas (10 a 3.000 RF/t) até a receita ficar pronta (aço energizado, cristais).
 * Os geradores rodam a cada 5 s (o ciclo da rede); o Orbe, a cada segundo.
 * 1.64.0: com a rede cheia nada é queimado (antes o combustível ia embora sem guardar energia); quebrar o Furnator, o
 * Magmator e o Termogerador leva o que têm dentro no item, e o Orbe solta os itens.
 */
const D = DADOS_F39;
const nivelDe = (id: string): number => D.niveis.indexOf(id.slice(id.lastIndexOf("_") + 1) as never);
const nomeNivel = (id: string): string => `cl.pw.nivel.${id.slice(id.lastIndexOf("_") + 1)}`;
const QUEIMA: Readonly<Record<string, number>> = D.queima;
function queimaDe(id: string): number {
  if (QUEIMA[id]) return QUEIMA[id];
  if (id.endsWith("_planks")) return QUEIMA["#planks"];
  if (id.endsWith("_log") || id.endsWith("_wood") || id.endsWith("_stem")) return QUEIMA["#logs"];
  return 0;
}
const CALOR: Readonly<Record<string, number>> = D.calor;
const TANQUE = 4000; // mB de água do Termogerador
const MAX_GUARDA = 64 * 12; // E de combustível guardado no Furnator (64 carvões)

const ultimo = new Map<string, number>(); // E/ciclo gerados por último (para o toque e o "o que estou olhando")
const chave = (b: Block) => `${b.dimension.id}|${b.x},${b.y},${b.z}`;
const agora = (b: Block): string => {
  const n = ultimo.get(chave(b)) ?? 0;
  return n > 0 ? rfPorTick(n) : "—";
};
/** Gera `n` E (a fração fica guardada entre os ciclos); devolve quanto a rede aproveitou (0 = cheia ou sem bateria). */
function gerarAgora(b: Block, n: number): number {
  ultimo.set(chave(b), n);
  return produzir(b, n);
}
const redondo = (n: number): number | undefined => Math.round(n * 1e6) / 1e6 || undefined; // para gravar (0 = nada)
function creditar(b: Block, acao: "pw_termo"): void {
  const j = b.dimension.getPlayers({ location: b.center(), maxDistance: 16, closest: 1 })[0];
  if (j) registrarAcao(j, acao);
}
const status = (j: Player | undefined, chaveTexto: string, b: Block, extra: string) =>
  j && aviso(j, { translate: chaveTexto, with: { rawtext: [{ translate: nomeNivel(b.typeId) }, { text: agora(b) }, { text: extra }] } }, 5);

// ---------- Furnator e Magmator ----------
function geradorDeCombustivel(tipo: "furnator" | "magmator"): BlockCustomComponent {
  const ritmo = tipo === "furnator" ? D.furnator : D.magmator;
  const valor = (id: string): number => (tipo === "furnator" ? queimaDe(id) * D.porTickQueima : id === "minecraft:lava_bucket" ? D.lavaPorBalde : 0);
  return {
    onTick(e) {
      const b = e.block;
      const quer = ritmo[nivelDe(b.typeId)] ?? 0;
      const antes = ler<number>("pw_comb", b, 0);
      let guardado = antes;
      const ent = guardado < quer && redeAceita(b) ? entrada(b) : undefined;
      // 1.64.0: quantos combustíveis o nível pedir (o Nitro queima 10 carvões por ciclo; antes entrava só 1).
      while (ent && guardado < quer) {
        const c = primeiro(ent, (id) => valor(id) > 0);
        if (!c) break;
        const n = Math.min(c.amount, Math.ceil((quer - guardado) / valor(c.typeId)));
        if (!tirar(ent, c.typeId, n)) break;
        if (c.typeId === "minecraft:lava_bucket") entregar(b, emPilhas("minecraft:bucket", n));
        guardado += n * valor(c.typeId);
      }
      guardado -= gerarAgora(b, Math.min(quer, guardado));
      if (guardado !== antes) gravar("pw_comb", b, redondo(guardado));
    },
    onPlayerInteract(e) {
      const b = e.block, j = e.player;
      if (!j) return;
      const mao = itemNaMao(j);
      const v = mao ? valor(mao.typeId) : 0;
      const guardado = ler<number>("pw_comb", b, 0);
      if (v > 0 && guardado + v <= MAX_GUARDA) {
        gastarDaMao(j);
        if (mao?.typeId === "minecraft:lava_bucket") darAoJogador(j, "minecraft:bucket", 1);
        gravar("pw_comb", b, guardado + v);
      }
      status(j, tipo === "furnator" ? "cl.pw.furnator" : "cl.pw.magmator", b, rf(ler<number>("pw_comb", b, 0)));
    },
  };
}
export const furnator = geradorDeCombustivel("furnator");
export const magmator = geradorDeCombustivel("magmator");

// ---------- Termogerador ----------
const fonteDeAgua = (b: Block): boolean => {
  for (const v of [b.north(), b.south(), b.east(), b.west()]) if (v?.typeId === "minecraft:water" && v.permutation.getState("liquid_depth" as never) === 0) return true;
  return false;
};
export const termogerador: BlockCustomComponent = {
  onTick(e) {
    const b = e.block;
    const calor = CALOR[b.below()?.typeId ?? ""] ?? 0;
    let agua = ler<number>("pw_agua", b, 0);
    if (agua < TANQUE - 1000) {
      const ent = entrada(b);
      if (ent && primeiro(ent, (id) => id === "minecraft:water_bucket")) {
        tirar(ent, "minecraft:water_bucket");
        entregar(b, [new ItemStack("minecraft:bucket", 1)]);
        agua += 1000;
      }
    }
    const infinita = fonteDeAgua(b);
    const n = calor > 0 && (infinita || agua >= 100) ? ((D.termogerador[nivelDe(b.typeId)] ?? 0) * calor) / 1000 : 0;
    if (gerarAgora(b, n) > 0) {
      if (!infinita) agua -= 100;
      creditar(b, "pw_termo");
    }
    gravar("pw_agua", b, agua || undefined);
  },
  onPlayerInteract(e) {
    const b = e.block, j = e.player;
    if (!j) return;
    const agua = ler<number>("pw_agua", b, 0);
    if (itemNaMao(j)?.typeId === "minecraft:water_bucket" && agua <= TANQUE - 1000) {
      gastarDaMao(j);
      darAoJogador(j, "minecraft:bucket", 1);
      gravar("pw_agua", b, agua + 1000);
    }
    status(j, "cl.pw.termo", b, String(fonteDeAgua(b) ? "∞" : ler<number>("pw_agua", b, 0)));
  },
};

// ---------- Painel Solar ----------
export const painelSolar: BlockCustomComponent = {
  onTick(e) {
    const b = e.block;
    gerarAgora(b, solAlto() && ceuAberto(b) ? (D.solar[nivelDe(b.typeId)] ?? 0) : 0);
  },
  onPlayerInteract(e) {
    if (e.player) status(e.player, "cl.pw.solar", e.block, "");
  },
};

// ---------- Orbe Energizador ----------
type Orbe = { itens: string[]; e: number; saida?: [string, number] };
const RECEITAS = D.energizar as ReadonlyArray<{ entradas: readonly string[]; e: number; resultado: string; qtd: number }>;
const HASTES = D.niveis.map((n) => `cl:haste_energizadora_${n}`);
const igual = (a: readonly string[], b: readonly string[]) => a.length === b.length && [...a].sort().join() === [...b].sort().join();
const receitaDe = (itens: readonly string[]) => RECEITAS.find((r) => igual(r.entradas, itens));
// Só o que alguma receita usa entra no Orbe: ele guarda só o nome do item, e uma ferramenta encantada voltava nova (1.64.0).
const INGREDIENTES = new Set(RECEITAS.flatMap((r) => r.entradas));
const lerOrbe = (b: Block): Orbe => ler<Orbe>("pw_orbe", b, { itens: [], e: 0 });
function hastesPerto(b: Block): Block[] {
  const r = D.alcanceOrbe;
  const achadas: Block[] = [];
  try {
    const lista = b.dimension.getBlocks(new BlockVolume({ x: b.x - r, y: b.y - r, z: b.z - r }, { x: b.x + r, y: b.y + r, z: b.z + r }), { includeTypes: HASTES }, true);
    for (const p of lista.getBlockLocationIterator()) {
      const h = b.dimension.getBlock(p);
      if (h) achadas.push(h);
    }
  } catch {
    // fora da área carregada
  }
  return achadas;
}
export const orbe: BlockCustomComponent = {
  onTick(e) {
    const b = e.block;
    const o = lerOrbe(b);
    if (o.saida || !o.itens.length) return;
    const r = receitaDe(o.itens);
    if (!r) return;
    let ganho = 0;
    for (const h of hastesPerto(b)) {
      const porSegundo = Math.min(D.hastes[nivelDe(h.typeId)] ?? 0, r.e - o.e - ganho); // a última parcela só paga o que falta
      if (porSegundo > 0 && gastarCE(h, Math.max(1, Math.round(porSegundo * 100)))) {
        ganho += porSegundo;
        b.dimension.spawnParticle("minecraft:basic_crit_particle", { x: h.x + 0.5, y: h.y + 0.9, z: h.z + 0.5 });
      }
    }
    if (!ganho) return;
    o.e += ganho;
    if (o.e >= r.e) {
      o.saida = [r.resultado, r.qtd];
      o.itens = [];
      o.e = 0;
      b.dimension.playSound("random.orb", b.center());
      b.dimension.spawnParticle("minecraft:totem_particle", { x: b.x + 0.5, y: b.y + 0.7, z: b.z + 0.5 });
    }
    gravar("pw_orbe", b, o);
  },
  onPlayerInteract(e) {
    const b = e.block, j = e.player;
    if (!j) return;
    const o = lerOrbe(b);
    const mao = itemNaMao(j);
    if (o.saida) {
      if (!mao) {
        darAoJogador(j, o.saida[0], o.saida[1]);
        registrarAcao(j, "energizar");
        if (o.saida[0] === "cl:aco_energizado") registrarAcao(j, "aco_energizado");
        gravar("pw_orbe", b, { itens: [], e: 0 });
      } else aviso(j, "cl.pw.orbe_pronto", 3);
      return;
    }
    if (mao && o.itens.length < 6 && INGREDIENTES.has(mao.typeId)) {
      o.itens.push(mao.typeId);
      gastarDaMao(j);
      o.e = 0;
      gravar("pw_orbe", b, o);
    } else if (!mao && o.itens.length) {
      for (const id of o.itens) darAoJogador(j, id, 1);
      gravar("pw_orbe", b, { itens: [], e: 0 });
      return;
    }
    const r = receitaDe(o.itens);
    const hastes = hastesPerto(b).length;
    if (!o.itens.length) aviso(j, { translate: "cl.pw.orbe", with: { rawtext: [{ translate: "cl.pw.orbe_vazio" }, { text: "-" }, { text: "-" }, { text: String(hastes) }] } }, 5);
    else if (!r) aviso(j, "cl.pw.orbe_sem_receita", 4);
    else aviso(j, { translate: "cl.pw.orbe", with: { rawtext: [{ translate: new ItemStack(r.resultado).localizationKey }, { text: rf(o.e) }, { text: rf(r.e) }, { text: String(hastes) }] } }, 5);
  },
};

export function registrarPowah(): void {
  const geradores = [
    ...D.niveis.map((n) => `cl:furnator_${n}`), ...D.niveis.map((n) => `cl:magmator_${n}`),
    ...D.niveis.map((n) => `cl:termogerador_${n}`), ...D.niveis.map((n) => `cl:painel_solar_${n}`),
  ];
  registrarDetalhe(geradores, (b) => ({ translate: "cl.pw.gerando", with: [agora(b)] }));
  registrarDetalhe("cl:orbe_energizador", (b) => {
    const o = lerOrbe(b);
    return o.saida ? { translate: "cl.pw.orbe_pronto" } : o.itens.length ? { text: `${o.itens.length}/6 · ${rf(o.e)}` } : undefined;
  });
  // No Catálogo: as receitas do Orbe.
  registrarNoCatalogo(() =>
    RECEITAS.map((r): Receita => ({
      maquina: { translate: "tile.cl:orbe_energizador.name" }, maquinaId: "cl:orbe_energizador",
      entradas: r.entradas.map((item) => ({ item, qtd: 1 })), saidas: [{ item: r.resultado, qtd: r.qtd }], nota: { text: rf(r.e) },
    })),
  );
}

// =====================================================================================================================
// 1.19.0: o resto do Powah! (reator, rede Ender, baterias, funil, descarregador, transmissor, cartões, pérolas, lente,
// bola de neve carregada, chave e livro).
// =====================================================================================================================
const nivelNome = (id: string) => id.slice(id.lastIndexOf("_") + 1);

// ---------- Baterias (itens com energia guardada) ----------
const ehBateria = (id: string | undefined): boolean => !!id?.startsWith("cl:bateria_pw_");
const capBateria = (i: ItemStack): number => D.bateria[nivelDe(i.typeId)] ?? 0;
const cargaBateria = (i: ItemStack): number => (i.getDynamicProperty("pw_e") as number | undefined) ?? 0;
function carregarBateria(i: ItemStack, e: number): void {
  i.setDynamicProperty("pw_e", e);
  i.setLore([`§7${rf(e)} / ${rf(capBateria(i))}`]);
}

// ---------- Funil de Energia e Descarregador (baterias num baú) ----------
export const funil: BlockCustomComponent = {
  onTick(e) {
    const b = e.block;
    const c = saida(b);
    if (!c) return;
    let falta = D.funilPorSegundo[nivelDe(b.typeId)] ?? 0;
    for (let s = 0; s < c.size && falta > 0.001; s++) {
      const i = c.getItem(s);
      if (!i || !ehBateria(i.typeId)) continue;
      const cabe = capBateria(i) - cargaBateria(i);
      if (cabe < 1) continue; // cheia: carrega a próxima
      const veio = retirar(b, Math.min(falta, cabe));
      if (!veio) return;
      carregarBateria(i, cargaBateria(i) + veio);
      c.setItem(s, i);
      falta -= veio;
      if (cargaBateria(i) >= capBateria(i)) creditarAcao(b, "bateria");
    }
  },
  onPlayerInteract(e) {
    if (e.player) aviso(e.player, { translate: "cl.pw.funil", with: [rf(D.funilPorSegundo[nivelDe(e.block.typeId)] ?? 0)] }, 4);
  },
};
export const descarregador: BlockCustomComponent = {
  onTick(e) {
    const b = e.block;
    const c = entrada(b);
    if (!c) return;
    let falta = Math.floor(D.descarregadorPorSegundo[nivelDe(b.typeId)] ?? 0);
    for (let s = 0; s < c.size && falta > 0; s++) {
      const i = c.getItem(s);
      if (!i || !ehBateria(i.typeId)) continue;
      const n = Math.min(falta, Math.floor(cargaBateria(i)));
      if (n <= 0) continue;
      const foi = gerar(b, n);
      if (!foi) return;
      carregarBateria(i, cargaBateria(i) - foi);
      c.setItem(s, i);
      falta -= foi;
    }
  },
  onPlayerInteract(e) {
    if (e.player) aviso(e.player, { translate: "cl.pw.descarregador", with: [rf(D.descarregadorPorSegundo[nivelDe(e.block.typeId)] ?? 0)] }, 4);
  },
};

// ---------- Transmissor de Jogador e Cartões de Vínculo ----------
type Vinculo = { id: string; nome: string; dim: boolean };
export const transmissor: BlockCustomComponent = {
  onTick(e) {
    const b = e.block;
    const v = ler<Vinculo | undefined>("pw_vinculo", b, undefined);
    if (!v) return;
    const j = world.getPlayers().find((p) => p.id === v.id);
    if (!j || (!v.dim && j.dimension.id !== b.dimension.id)) return;
    const inv = j.getComponent("minecraft:inventory")?.container;
    if (!inv) return;
    let falta = D.transmissorPorSegundo[nivelDe(b.typeId)] ?? 0;
    for (let s = 0; s < inv.size && falta > 0.001; s++) {
      const i = inv.getItem(s);
      if (!i || !ehBateria(i.typeId)) continue;
      const cabe = capBateria(i) - cargaBateria(i);
      if (cabe < 1) continue; // cheia: carrega a próxima
      const veio = retirar(b, Math.min(falta, cabe));
      if (!veio) return;
      carregarBateria(i, cargaBateria(i) + veio);
      inv.setItem(s, i);
      falta -= veio;
      if (cargaBateria(i) >= capBateria(i)) registrarAcao(j, "bateria");
    }
  },
  onPlayerInteract(e) {
    const b = e.block, j = e.player;
    if (!j) return;
    const mao = itemNaMao(j);
    if (mao && (mao.typeId === "cl:cartao_vinculo" || mao.typeId === "cl:cartao_vinculo_dimensional")) {
      const id = mao.getDynamicProperty("pw_dono") as string | undefined;
      if (id) gravar("pw_vinculo", b, { id, nome: (mao.getDynamicProperty("pw_nome") as string) ?? "?", dim: mao.typeId.endsWith("dimensional") });
    }
    const v = ler<Vinculo | undefined>("pw_vinculo", b, undefined);
    aviso(j, { translate: "cl.pw.transmissor", with: { rawtext: [v ? { text: v.nome } : { translate: "cl.pw.transmissor_vazio" }, { text: rf(D.transmissorPorSegundo[nivelDe(b.typeId)] ?? 0) }] } }, 4);
  },
};

// ---------- Rede Ender (Célula Ender e Portão Ender) ----------
// Cada dono tem canais (a Célula/Portão do nível dá acesso a até N canais); a energia fica no canal, então tudo que
// estiver no mesmo canal (do mesmo dono) divide a mesma carga, em qualquer lugar e dimensão. A capacidade do canal é a
// soma das Células de Energia (Powah) postas dentro das Células Ender dele (como no mod).
type Canal = { e: number; cap: number };
const PROP_ENDER = "cl:pw_ender";
let canais: Record<string, Canal> | undefined;
const lerCanais = (): Record<string, Canal> => {
  if (!canais) {
    canais = lerGrande<Record<string, Canal>>(PROP_ENDER, {});
  }
  return canais;
};
let salvarDepois = false;
const salvarCanais = () => {
  if (salvarDepois) return;
  salvarDepois = true;
  system.run(() => {
    salvarDepois = false;
    gravarGrande(PROP_ENDER, lerCanais());
  });
};
type Ender = { dono: string; canal: number; cells?: string[] };
const lerEnder = (b: Block): Ender | undefined => ler<Ender | undefined>("pw_ender", b, undefined);
const chaveCanal = (x: Ender) => `${x.dono}|${x.canal}`;
const canalEm = (x: Ender): Canal => (lerCanais()[chaveCanal(x)] ??= { e: 0, cap: 0 });
const canalDe = (b: Block): Canal => {
  const x = lerEnder(b);
  return x ? canalEm(x) : { e: 0, cap: 0 };
};
/** Tira do canal a capacidade destas células, com a energia que deixa de caber nele. Devolve essa energia. */
function tirarCelulas(x: Ender, cells: readonly string[]): number {
  const c = canalEm(x);
  c.cap = Math.max(0, c.cap - cells.reduce((s, id) => s + (CAP_CELULA[id] ?? 0), 0));
  const vai = Math.max(0, c.e - c.cap);
  c.e -= vai;
  salvarCanais();
  return vai;
}
const ENDER = D.niveis.flatMap((n) => [`cl:celula_ender_${n}`, `cl:portao_ender_${n}`]);
const CAP_CELULA: Readonly<Record<string, number>> = D.celulas;
export const ender: BlockCustomComponent = {
  onPlayerInteract(e) {
    const b = e.block, j = e.player;
    if (!j) return;
    const x = lerEnder(b) ?? { dono: j.id, canal: 0 };
    const mao = itemNaMao(j);
    const ehCelula = b.typeId.startsWith("cl:celula_ender_");
    if (ehCelula && mao && CAP_CELULA[mao.typeId]) {
      const c = canalEm(x);
      c.cap += CAP_CELULA[mao.typeId];
      c.e = Math.min(c.cap, c.e + cargaDoItem(mao)); // 1.64.0: a carga da célula entra junto
      x.cells = [...(x.cells ?? []), mao.typeId];
      gastarDaMao(j);
      salvarCanais();
    } else if (!mao) {
      // 1.64.0: as células postas aqui mudam de canal com o bloco (antes a capacidade ficava no canal velho para sempre).
      const cells = x.cells ?? [], vai = cells.length ? tirarCelulas(x, cells) : 0;
      x.canal = (x.canal + 1) % (D.enderCanais[nivelDe(b.typeId)] ?? 1);
      if (cells.length) {
        const c = canalEm(x);
        c.cap += cells.reduce((s, id) => s + (CAP_CELULA[id] ?? 0), 0);
        c.e += vai;
      }
      registrarAcao(j, "ender_canal");
    }
    gravar("pw_ender", b, x);
    const c = canalDe(b);
    aviso(j, { translate: "cl.pw.ender", with: { rawtext: [{ translate: new ItemStack(b.typeId).localizationKey }, { text: String(x.canal + 1) }, { text: String(D.enderCanais[nivelDe(b.typeId)] ?? 1) }, { text: rf(c.e) }, { text: rf(c.cap) }] } }, 5);
  },
};

// ---------- Reator (multibloco 3×3×4) ----------
type Reator = { combustivel: number; carbono: number; redstone: number; frio: number; frioTemp: number; temp: number; agua: boolean; base: number };
const REATOR0: Reator = { combustivel: 0, carbono: 0, redstone: 0, frio: 0, frioTemp: 0, temp: 0, agua: false, base: 0 };
const RESFRIA: Readonly<Record<string, readonly [number, number]>> = D.resfriadores as never;
const posicoesReator = (b: Block) => {
  const l: Array<{ x: number; y: number; z: number }> = [];
  for (let dx = -1; dx <= 1; dx++) for (let dy = 0; dy <= 3; dy++) for (let dz = -1; dz <= 1; dz++) l.push({ x: b.x + dx, y: b.y + dy, z: b.z + dz });
  return l;
};
const nucleoDe = (b: Block): Block | undefined => {
  if (b.permutation.getState("cl:parte" as never) !== true) return b;
  const n = ler<{ x: number; y: number; z: number } | undefined>("pw_nucleo", b, undefined);
  return n ? b.dimension.getBlock(n) : undefined;
};
function montarReator(j: Player, b: Block): void {
  const inv = j.getComponent("minecraft:inventory")?.container;
  const criativo = j.getGameMode() === GameMode.Creative;
  const livre = posicoesReator(b).every((p) => (p.x === b.x && p.y === b.y && p.z === b.z) || b.dimension.getBlock(p)?.isAir);
  if (!inv || !livre || (!criativo && contar(inv, b.typeId) < 35)) {
    aviso(j, { translate: "cl.pw.reator_montar", with: { rawtext: [{ translate: nomeNivel(b.typeId) }] } }, 6);
    return;
  }
  if (!criativo) tirar(inv, b.typeId, 35);
  const parte = b.permutation.withState("cl:parte" as never, true as never);
  for (const p of posicoesReator(b)) {
    if (p.x === b.x && p.y === b.y && p.z === b.z) continue;
    const pb = b.dimension.getBlock(p);
    if (!pb) continue;
    pb.setPermutation(parte);
    gravar("pw_nucleo", pb, { x: b.x, y: b.y, z: b.z });
  }
  gravar("pw_reator", b, { ...REATOR0 });
  aviso(j, "cl.pw.reator_montado", 3);
}
/** Um bloco do reator foi quebrado: tira os outros e solta tudo. 1.64.0: os dados saem junto (a uraninita voltava outra vez). */
function demolirReator(dim: Block["dimension"], nucleo: Vector3, id: string): void {
  const r = lerEm<Reator | undefined>("pw_reator", dim, nucleo, undefined);
  gravarEm("pw_reator", dim, nucleo, undefined);
  let n = 1; // o que foi quebrado
  for (let dx = -1; dx <= 1; dx++) for (let dy = 0; dy <= 3; dy++) for (let dz = -1; dz <= 1; dz++) {
    const p = { x: nucleo.x + dx, y: nucleo.y + dy, z: nucleo.z + dz };
    const dono = lerEm<Vector3 | undefined>("pw_nucleo", dim, p, undefined);
    const ehNucleo = !dx && !dy && !dz;
    if (!ehNucleo && !(dono && dono.x === nucleo.x && dono.y === nucleo.y && dono.z === nucleo.z)) continue; // de outro reator
    gravarEm("pw_nucleo", dim, p, undefined);
    const pb = dim.getBlock(p);
    if (pb?.typeId !== id) continue;
    semAviso(pb);
    pb.setType("minecraft:air");
    n++;
  }
  const centro = { x: nucleo.x + 0.5, y: nucleo.y + 1, z: nucleo.z + 0.5 };
  dim.spawnItem(new ItemStack(id, n), centro); // até 36
  const ur = Math.floor((r?.combustivel ?? 0) / 100);
  if (ur > 0) dim.spawnItem(new ItemStack("cl:uraninita", ur), centro);
}
/** Coloca um item no reator (do toque ou do baú embaixo). Devolve se aceitou. */
function porNoReator(r: Reator, id: string): boolean {
  if (id === "cl:uraninita" && r.combustivel <= 900) {
    r.combustivel += 100;
    r.base = 700;
    return true;
  }
  if (r.carbono <= 0 && queimaDe(id) > 0) {
    r.carbono = queimaDe(id);
    return true;
  }
  if (r.redstone <= 0 && (id === "minecraft:redstone" || id === "minecraft:redstone_block")) {
    r.redstone = id === "minecraft:redstone" ? 18 : 162;
    return true;
  }
  if (r.frio <= 0 && RESFRIA[id]) {
    [r.frio, r.frioTemp] = RESFRIA[id];
    return true;
  }
  return false;
}
export const reator: BlockCustomComponent = {
  onTick(e) {
    const b = e.block;
    if (b.permutation.getState("cl:parte" as never) === true) return;
    const r = ler<Reator | undefined>("pw_reator", b, undefined);
    if (!r) return; // núcleo sozinho, ainda não montado
    const c = saida(b);
    if (c) for (let s = 0; s < c.size; s++) {
      const i = c.getItem(s);
      if (i && porNoReator(r, i.typeId)) tirar(c, i.typeId);
    }
    const k = nivelDe(b.typeId);
    // Um segundo (20 ticks) do ReactorTile do mod de uma vez.
    const temRed = r.redstone > 0, temCarb = r.carbono > 0;
    let alvo = Math.min(r.base * (r.combustivel > 0 ? 1 : 0) + (temCarb ? 180 : 0) + (temRed ? 120 : 0), 1000);
    if (r.agua) alvo /= Math.abs(-1 + (r.frio > 0 ? r.frioTemp : 0)) + 1;
    if (r.temp < alvo) r.temp = Math.min(alvo, r.temp + 20);
    else if (r.temp > alvo) r.temp = Math.max(alvo, r.temp - 20 / (r.agua ? (r.frio > 0 ? 1 : 3) : 5));
    const calc = (r.temp / 1000) * 0.98 / 2 * (temRed ? 1.4 : 1);
    const porTick = (1 - calc) * Math.floor(r.combustivel / 100) * (D.reator[k] ?? 0) * (temCarb ? 1.2 : 1) * (temRed ? 1.4 : 1);
    const n = (porTick * 20) / 4000;
    const usou = r.combustivel > 0 && n > 0 ? produzir(b, n) / n : 0; // a rede cheia não gasta combustível
    if (usou > 0) {
      r.combustivel = Math.max(0, r.combustivel - 20 * (1 + k * 0.25) * calc * usou);
      if (temCarb) r.carbono = Math.max(0, r.carbono - 20 * usou);
      if (temRed) r.redstone = Math.max(0, r.redstone - 0.5 * usou);
      if (r.frio > 0 && r.agua) r.frio = Math.max(0, r.frio - 0.5 * usou);
      creditarAcao(b, "pw_reator");
    }
    ultimo.set(chave(b), n * usou * 5); // o reator roda a cada segundo; a tela conta por ciclo de 5 s
    if (r.combustivel <= 0) r.base = 0;
    gravar("pw_reator", b, r);
  },
  onPlayerInteract(e) {
    const j = e.player;
    const b = nucleoDe(e.block);
    if (!j || !b) return;
    const r = ler<Reator | undefined>("pw_reator", b, undefined);
    if (!r) return montarReator(j, b);
    const mao = itemNaMao(j);
    if (mao?.typeId === "minecraft:water_bucket" && !r.agua) {
      r.agua = true;
      gastarDaMao(j);
      darAoJogador(j, "minecraft:bucket", 1);
    } else if (mao && porNoReator(r, mao.typeId)) gastarDaMao(j);
    gravar("pw_reator", b, r);
    aviso(j, { translate: "cl.pw.reator", with: { rawtext: [{ translate: nomeNivel(b.typeId) }, { text: agora(b) }, { text: String(Math.round(r.combustivel)) }, { text: String(Math.round(r.temp)) }, { text: String(Math.round(r.carbono)) }, { text: String(Math.round(r.redstone)) }, { text: String(Math.round(r.frio)) }, { text: r.agua ? "✔" : "✘" }] } }, 6);
  },
};

function creditarAcao(b: Block, acao: "bateria" | "pw_reator"): void {
  const j = b.dimension.getPlayers({ location: b.center(), maxDistance: 16, closest: 1 })[0];
  if (j) registrarAcao(j, acao);
}

// ---------- Itens: cartões, pérolas, lente, bola de neve carregada, chave e livro ----------
const ZUMBIS = new Set(["minecraft:zombie", "minecraft:husk", "minecraft:zombie_villager_v2", "minecraft:zombie_villager", "cl:zumbi_evoluido"]);
const ENDERS = new Set(["minecraft:enderman", "minecraft:endermite", "cl:enderman_bebe", "cl:enderman_evoluido"]);
const bolas = new Set<string>();
/** O que o item vira quando é usado neste bicho (undefined = nada). */
function vira(item: string | undefined, alvo: string): string | undefined {
  if (item === "cl:perola_aerea" && ZUMBIS.has(alvo)) return "cl:perola_aerea_jogador";
  if (item === "cl:painel_fotoeletrico" && ENDERS.has(alvo)) return "cl:lente_ender";
  if (item === "cl:cartao_vinculo" && ENDERS.has(alvo)) return "cl:cartao_vinculo_dimensional";
  return undefined;
}
function converter(j: Player, alvo: Entity): void {
  const i = j.isValid && alvo.isValid ? itemNaMao(j) : undefined;
  const novo = vira(i?.typeId, alvo.typeId);
  if (!i || !novo) return;
  const dono = i.getDynamicProperty("pw_dono") as string | undefined, nome = i.getDynamicProperty("pw_nome") as string | undefined;
  gastarDaMao(j);
  const dado = new ItemStack(novo, 1);
  if (dono && novo === "cl:cartao_vinculo_dimensional") {
    dado.setDynamicProperty("pw_dono", dono);
    dado.setDynamicProperty("pw_nome", nome ?? "?");
    dado.setLore([`§7${nome ?? "?"}`]);
  }
  darAoJogador(j, dado);
  alvo.dimension.playSound("mob.endermen.death", alvo.location, { volume: 0.5 });
  alvo.remove();
}

export function registrarPowahCompleto(): void {
  // 1.64.0: a bateria feita com outra sai com a carga dela, como as células.
  registrarNoProprio(D.niveis.map((n) => `cl:bateria_pw_${n}`), {
    prop: "pw_e",
    solto: true,
    passar(de, para) {
      if (!ehBateria(para.typeId)) return false;
      carregarBateria(para, Math.min(capBateria(para), cargaBateria(para) + cargaBateria(de)));
      return true;
    },
  });
  registrarArmazem(ENDER, {
    carga: (b) => canalDe(b).e,
    capacidade: (b) => canalDe(b).cap,
    mudar: (b, delta) => {
      const c = canalDe(b);
      c.e = Math.max(0, Math.min(c.cap, c.e + delta));
      salvarCanais();
    },
    // Células e portões no mesmo canal são a mesma energia: contam uma vez (1.64.0).
    chave: (b) => {
      const x = lerEnder(b);
      return x && `pw|${chaveCanal(x)}`;
    },
  });
  const niveis = (tipo: string) => D.niveis.map((n) => `cl:${tipo}_${n}`);
  levarNoItem([...niveis("furnator"), ...niveis("magmator")], ["pw_comb"], resumoDe("pw_comb", "RF", 4000));
  levarNoItem(niveis("termogerador"), ["pw_agua"], resumoDe("pw_agua", "mB"));
  limparAoQuebrar(ENDER, ["pw_ender"]);
  limparAoQuebrar(niveis("transmissor"), ["pw_vinculo"]);
  world.afterEvents.playerPlaceBlock.subscribe(({ player: j, block: b }) => {
    if (ENDER.includes(b.typeId)) gravar("pw_ender", b, { dono: j.id, canal: 0 });
    else if (D.niveis.some((n) => b.typeId === `cl:reator_${n}`) && b.permutation.getState("cl:parte" as never) !== true) {
      gravar("pw_reator", b, undefined); // o que sobrou de um reator antigo no lugar (mundos de antes da 1.64.0)
      montarReator(j, b);
    }
  });
  quebrado(({ block: b, brokenBlockPermutation: p }) => {
    const id = p.type.id;
    if (D.niveis.some((n) => id === `cl:reator_${n}`)) {
      const n = p.getState("cl:parte" as never) === true ? ler<Vector3 | undefined>("pw_nucleo", b, undefined) : { x: b.x, y: b.y, z: b.z };
      if (n) demolirReator(b.dimension, n, id);
      else b.dimension.spawnItem(new ItemStack(id, 1), b.center());
    } else if (id.startsWith("cl:celula_ender_")) {
      const x = lerEnder(b);
      if (x?.cells?.length) {
        // As células de dentro saem com a energia que deixa de caber no canal.
        let sobra = tirarCelulas(x, x.cells);
        for (const cel of x.cells) {
          const carga = Math.floor(Math.min(sobra, CAP_CELULA[cel] ?? 0));
          sobra -= carga;
          b.dimension.spawnItem(itemCelula(cel, carga), b.center());
        }
      }
    } else if (id === "cl:orbe_energizador") {
      const o = lerOrbe(b);
      gravar("pw_orbe", b, undefined);
      for (const i of o.itens) b.dimension.spawnItem(new ItemStack(i, 1), b.center());
      if (o.saida) for (const i of emPilhas(o.saida[0], o.saida[1])) b.dimension.spawnItem(i, b.center());
    }
  });
  world.afterEvents.itemUse.subscribe(({ itemStack: i, source: j }) => {
    if (i.typeId === "cl:cartao_vinculo" || i.typeId === "cl:cartao_vinculo_dimensional") {
      const inv = j.getComponent("minecraft:inventory")?.container;
      const mao = inv?.getItem(j.selectedSlotIndex);
      if (!inv || !mao) return;
      mao.setDynamicProperty("pw_dono", j.id);
      mao.setDynamicProperty("pw_nome", j.name);
      mao.setLore([`§7${j.name}`]);
      inv.setItem(j.selectedSlotIndex, mao);
      aviso(j, { translate: "cl.pw.cartao_vinculado", with: [j.name] }, 3);
    } else if (i.typeId === "cl:bola_neve_carregada") {
      if (j.getGameMode() !== GameMode.Creative) gastarDaMao(j);
      const v = j.getViewDirection();
      const h = j.getHeadLocation();
      try {
        const bola = j.dimension.spawnEntity("minecraft:snowball", { x: h.x + v.x, y: h.y + v.y, z: h.z + v.z });
        bola.getComponent("minecraft:projectile")?.shoot({ x: v.x * 1.5, y: v.y * 1.5, z: v.z * 1.5 });
        bolas.add(bola.id);
        registrarAcao(j, "raio");
      } catch {
        // fora da área carregada
      }
    } else if (i.typeId === "cl:livro_powah") {
      new ActionFormData().title({ translate: "item.cl:livro_powah.name" }).body({ translate: "cl.pw.livro" }).button({ translate: "gui.ok" }).show(j);
    } else if (ehBateria(i.typeId)) {
      aviso(j, { translate: "cl.pw.bateria", with: [rf(cargaBateria(i)), rf(capBateria(i))] }, 3);
    }
  });
  const raio = (id: string, dim: Block["dimension"], p: { x: number; y: number; z: number }) => {
    if (!bolas.delete(id)) return;
    try {
      dim.spawnEntity("minecraft:lightning_bolt", p);
    } catch {
      // fora da área carregada
    }
  };
  world.afterEvents.projectileHitBlock.subscribe((ev) => raio(ev.projectile.id, ev.dimension, ev.location));
  world.afterEvents.projectileHitEntity.subscribe((ev) => raio(ev.projectile.id, ev.dimension, ev.location));
  // Pérola Aérea num zumbi, Painel Fotoelétrico e Cartão de Vínculo num enderman. 1.64.0: o evento "depois" só vem quando a
  // interação dá certo, e monstro não tem interação: agora vale o "antes" e, no celular (tocar num monstro bate nele), a batida.
  world.beforeEvents.playerInteractWithEntity.subscribe((ev) => {
    if (!vira(ev.itemStack?.typeId, ev.target.typeId)) return;
    ev.cancel = true;
    const { player: j, target } = ev;
    system.run(() => converter(j, target));
  });
  world.afterEvents.entityHitEntity.subscribe(({ damagingEntity: j, hitEntity }) => {
    if (j instanceof Player && hitEntity.isValid) converter(j, hitEntity);
  });
  // Chave do Powah: gira as máquinas do mod.
  world.beforeEvents.playerInteractWithBlock.subscribe((ev) => {
    if (ev.itemStack?.typeId !== "cl:chave_powah" || !ev.block.typeId.startsWith("cl:") || !toqueNovo(ev)) return;
    const atual = ev.block.permutation.getState("minecraft:cardinal_direction" as never) as string | undefined;
    if (!atual) return;
    ev.cancel = true;
    const ordem = ["north", "east", "south", "west"];
    const b = ev.block;
    system.run(() => b.setPermutation(b.permutation.withState("minecraft:cardinal_direction" as never, ordem[(ordem.indexOf(atual) + 1) % 4] as never)));
  });
  registrarDetalhe(ENDER, (b) => ({ text: `${rf(canalDe(b).e)} / ${rf(canalDe(b).cap)}` }));
  registrarDetalhe(D.niveis.map((n) => `cl:reator_${n}`), (b) => {
    const nb = nucleoDe(b);
    return nb ? { translate: "cl.pw.gerando", with: [agora(nb)] } : undefined;
  });
}
