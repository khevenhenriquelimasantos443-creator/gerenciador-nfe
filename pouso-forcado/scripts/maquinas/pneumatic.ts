import { Block, BlockCustomComponent, Dimension, Entity, GameMode, ItemStack, Player, RawMessage, system, Vector3, world } from "@minecraft/server";
import { PNEUMATIC } from "../config.js";
import { registrarNoCatalogo } from "../catalogo/catalogo.js";
import { aviso } from "../jogador/hud.js";
import { registrarAcao } from "../missoes/progresso.js";
import { vizinhos } from "../util/blocos.js";
import { gravar, gravarEm, ler, lerEm, registrarDetalhe } from "../util/dados.js";
import { darAoJogador, gastarDaMao, itemNaMao } from "../util/inventario.js";
import { toqueNovo } from "../util/toque.js";
import { entrada, inv, primeiro, tirar } from "../util/maquina.js";
import { quebrado } from "../util/explosao.js";

/*
 * PneumaticCraft, versão leve (Fase 20).
 * - Compressor de Ar: queima combustível (baú em cima ou toque) e põe PNEUMATIC.mlPorSegundo de ar na rede
 *   (ele + Tubos de Pressão + as Câmaras ligadas por uma Válvula). A pressão é a mesma na rede toda:
 *   bar = ar ÷ volume. O compressor para no limite crítico; acima do limite de perigo um tubo pode estourar.
 *   Toque com a mão vazia: liga/desliga.
 * - Câmara de Pressão: cubo oco de 3x3x3 a 5x5x5 (paredes, vidros, válvulas, interfaces), conferido ao
 *   tocar na válvula. A cada segundo, os itens jogados dentro viram o que a receita manda se a pressão der.
 * - Interface: puxa de um baú encostado para dentro da câmara e devolve os produtos para ele. Só põe o que a pressão de
 *   agora já transforma, e pouco de cada vez (1.64.0: antes despejava o baú inteiro no chão da câmara).
 * - Manômetro: toque num bloco de ar comprimido para ver a pressão.
 * Custo: uma busca pela rede de tubos (até PNEUMATIC.maxBlocosRede) por compressor por segundo.
 */
// `vol`: o volume da rede no último ciclo (1.64.0).
type Compressor = { ar: number; comb: number; desligado?: boolean; taxa?: number; vol?: number };
type Camara = { min: Vector3; max: Vector3; vol: number; ar: number; principal: Vector3 };
const TUBOS = new Set(["cl:tubo_pressao", "cl:tubo_pressao_avancado"]);
const CAMARA = new Set(["cl:parede_camara", "cl:vidro_camara", "cl:valvula_camara", "cl:interface_camara"]);
const k3 = (p: Vector3) => `${p.x},${p.y},${p.z}`;
const RECEITAS = [...PNEUMATIC.receitas].sort((a, b) => b.entra.length - a.entra.length);

function bloco(dim: Dimension, p: Vector3): Block | undefined {
  try {
    return dim.getBlock(p);
  } catch {
    return undefined;
  }
}
const camaraEm = (dim: Dimension, chave: Vector3 | undefined) => (chave ? lerEm<Camara | undefined>("camara", dim, chave, undefined) : undefined);
const camaraDe = (b: Block) => camaraEm(b.dimension, ler<Vector3 | undefined>("valv", b, undefined));
const bar = (ar: number, vol: number) => (vol > 0 ? ar / vol : 0);
const fmt = (n: number) => n.toFixed(2);

/** A rede de tubos a partir do compressor: quantos tubos de cada tipo e as válvulas encostadas. `inteira`: nada descarregado. */
function rede(c: Block): { comuns: Block[]; avancados: Block[]; camaras: Vector3[]; inteira: boolean } {
  const comuns: Block[] = [], avancados: Block[] = [], camaras = new Map<string, Vector3>();
  const vistos = new Set([k3(c.location)]);
  const fila = vizinhos(c);
  let inteira = fila.length === 6;
  while (fila.length && comuns.length + avancados.length < PNEUMATIC.maxBlocosRede) {
    const b = fila.shift()!;
    if (vistos.has(k3(b.location))) continue;
    vistos.add(k3(b.location));
    if (b.typeId === "cl:valvula_camara") {
      const ch = ler<Vector3 | undefined>("valv", b, undefined);
      if (ch && camaraEm(b.dimension, ch)) camaras.set(k3(ch), ch);
      continue;
    }
    if (!TUBOS.has(b.typeId)) continue;
    (b.typeId === "cl:tubo_pressao" ? comuns : avancados).push(b);
    const perto = vizinhos(b);
    if (perto.length < 6) inteira = false;
    fila.push(...perto);
  }
  return { comuns, avancados, camaras: [...camaras.values()], inteira };
}

// 1.44.0 (PneumaticCraft: Repressurized 8.2): os três compressores (PneumaticValues): o comum (10 mL/t, 5.000 mL), o
// Avançado (50 mL/t, 10.000 mL; o mesmo tempo de queima) e o Líquido (10 mL/t × a taxa de queima do combustível, até
// acabar o ar do balde: biodiesel e combustível 1.000.000 mL a 0,8; petróleo 200.000 a 0,25; etanol 400.000).
type Tipo = { vol: number; ml: (d: Compressor) => number; combustivel: (id: string) => number | undefined; liquido?: boolean };
const LIQUIDOS: Readonly<Record<string, readonly [number, number]>> = PNEUMATIC.liquidos;
const TIPOS: Readonly<Record<string, Tipo>> = {
  "cl:compressor_ar": { vol: PNEUMATIC.volumeCompressor, ml: () => PNEUMATIC.mlPorSegundo, combustivel: (id) => PNEUMATIC.combustivel[id] },
  "cl:compressor_ar_avancado": { vol: PNEUMATIC.volumeCompressorAvancado, ml: () => PNEUMATIC.mlPorSegundoAvancado, combustivel: (id) => PNEUMATIC.combustivel[id] },
  "cl:compressor_liquido": {
    vol: PNEUMATIC.volumeCompressor, liquido: true,
    ml: (d) => PNEUMATIC.mlPorSegundo * (d.taxa ?? 1),
    // Segundos de queima de um balde: o ar do balde ÷ o ar por segundo.
    combustivel: (id) => (LIQUIDOS[id] ? Math.round(LIQUIDOS[id][0] / (PNEUMATIC.mlPorSegundo * LIQUIDOS[id][1])) : undefined),
  },
};
export const COMPRESSORES = new Set(Object.keys(TIPOS));
const tipoDe = (c: Block) => TIPOS[c.typeId] ?? TIPOS["cl:compressor_ar"];
/** O volume do compressor e dos tubos. Com parte da rede descarregada vale o de antes: o ar continua lá. */
function volumeDaRede(c: Block, d: Compressor, r: ReturnType<typeof rede>): number {
  const v = tipoDe(c).vol + r.comuns.length * PNEUMATIC.volumeTubo + r.avancados.length * PNEUMATIC.volumeTuboAvancado;
  return r.inteira ? v : Math.max(v, d.vol ?? 0);
}

function pressaoDoCompressor(c: Block): { p: number; limite: "comum" | "avancado"; r: ReturnType<typeof rede> } {
  const r = rede(c);
  const d = ler<Compressor>("comp", c, { ar: 0, comb: 0 });
  const vol = volumeDaRede(c, d, r);
  return { p: bar(d.ar, Math.max(vol, d.vol ?? 0)), limite: r.comuns.length === 0 && r.avancados.length > 0 ? "avancado" : "comum", r };
}

function abastecer(c: Block, d: Compressor, id: string): boolean {
  const t = tipoDe(c);
  const seg = t.combustivel(id);
  if (!seg) return false;
  if (t.liquido) {
    // 1.64.0: trocar o combustível não muda o ar que o resto do outro ainda rende (os segundos são refeitos na taxa nova).
    const taxa = LIQUIDOS[id][1];
    d.comb = Math.round((d.comb * (d.taxa ?? 1)) / taxa);
    d.taxa = taxa;
  }
  d.comb += seg;
  return true;
}
const balde = (id: string) => id === "minecraft:lava_bucket" || !!LIQUIDOS[id];

export const compressor: BlockCustomComponent = {
  onTick(e) {
    const c = e.block;
    const t = tipoDe(c);
    const d = ler<Compressor>("comp", c, { ar: 0, comb: 0 });
    const antes = JSON.stringify(d);
    const r = rede(c);
    const volRede = volumeDaRede(c, d, r);
    // 1.64.0: o ar de um tubo tirado vai embora com ele. Antes ficava todo no que sobrava: a pressão saltava e estourava.
    if (d.vol && volRede < d.vol) d.ar *= volRede / d.vol;
    d.vol = volRede;
    const camaras = r.camaras.map((ch) => [ch, camaraEm(c.dimension, ch)!] as const);
    const limite = r.comuns.length === 0 && r.avancados.length > 0 ? "avancado" : "comum";
    // Combustível
    if (!d.desligado && d.comb <= 0) {
      const ent = entrada(c);
      const f = ent && primeiro(ent, (id) => t.combustivel(id) !== undefined);
      if (ent && f) {
        tirar(ent, f.typeId);
        abastecer(c, d, f.typeId);
        if (balde(f.typeId)) ent.addItem(new ItemStack("minecraft:bucket", 1));
      }
    }
    let total = d.ar + camaras.reduce((s, [, cam]) => s + cam.ar, 0);
    const vol = volRede + camaras.reduce((s, [, cam]) => s + cam.vol, 0);
    if (!d.desligado && d.comb > 0 && bar(total, vol) < PNEUMATIC.critico[limite]) {
      total += t.ml(d);
      d.comb--;
    }
    // Pressão igual na rede toda.
    const p = bar(total, vol);
    d.ar = p * volRede;
    // Parado e com a pressão igual, nada muda: não regrava.
    for (const [ch, cam] of camaras) if (Math.abs(p * cam.vol - cam.ar) > 0.01) gravarEm("camara", c.dimension, ch, { ...cam, ar: p * cam.vol });
    if (JSON.stringify(d) !== antes) gravar("comp", c, d);
    // Perigo: um tubo estoura.
    if (p > PNEUMATIC.perigo[limite]) {
      c.dimension.spawnParticle("minecraft:basic_smoke_particle", { x: c.x + 0.5, y: c.y + 1.2, z: c.z + 0.5 });
      if (Math.random() < PNEUMATIC.chanceExplosao) {
        const tubos = limite === "comum" ? r.comuns : r.avancados;
        const alvo = tubos.length ? tubos[Math.floor(Math.random() * tubos.length)].location : c.location;
        system.run(() => c.dimension.createExplosion({ x: alvo.x + 0.5, y: alvo.y + 0.5, z: alvo.z + 0.5 }, 1.5, { breaksBlocks: true }));
      }
    }
    if (p >= 2) {
      const quem = c.dimension.getPlayers({ location: c.center(), maxDistance: 16, closest: 1 })[0];
      if (quem) {
        registrarAcao(quem, "pressao2");
        if (p >= 10) registrarAcao(quem, "pnc_pressao10");
        if (t.liquido) registrarAcao(quem, "pnc_liquido");
      }
    }
  },
  onPlayerInteract(e) {
    const j = e.player;
    if (!j) return;
    const c = e.block;
    const d = ler<Compressor>("comp", c, { ar: 0, comb: 0 });
    const mao = itemNaMao(j);
    if (mao && abastecer(c, d, mao.typeId)) {
      gastarDaMao(j);
      if (balde(mao.typeId) && j.getGameMode() !== GameMode.Creative) darAoJogador(j, "minecraft:bucket");
    } else if (!mao) d.desligado = !d.desligado;
    gravar("comp", c, d);
    const { p, limite } = pressaoDoCompressor(c);
    const linhas: RawMessage[] = [{ translate: "cl.pn.compressor", with: { rawtext: [{ text: fmt(p) }, { text: String(d.comb) }, { translate: d.desligado ? "cl.pn.desligado" : "cl.pn.ligado" }] } }];
    if (p > PNEUMATIC.perigo[limite]) linhas.push({ text: "\n" }, { translate: "cl.pn.perigo", with: [fmt(p)] });
    aviso(j, { rawtext: linhas }, 5);
  },
};

// ---------- Câmara de Pressão ----------
function validar(v: Block): Camara | undefined {
  const fila = [v.location], vistos = new Set<string>(), partes: Vector3[] = [];
  while (fila.length && partes.length <= 98) {
    const p = fila.shift()!;
    if (vistos.has(k3(p))) continue;
    vistos.add(k3(p));
    const b = bloco(v.dimension, p);
    if (!b || !CAMARA.has(b.typeId)) continue;
    partes.push(p);
    for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) fila.push({ x: p.x + dx, y: p.y + dy, z: p.z + dz });
  }
  const min = { x: Math.min(...partes.map((p) => p.x)), y: Math.min(...partes.map((p) => p.y)), z: Math.min(...partes.map((p) => p.z)) };
  const max = { x: Math.max(...partes.map((p) => p.x)), y: Math.max(...partes.map((p) => p.y)), z: Math.max(...partes.map((p) => p.z)) };
  const lado = max.x - min.x + 1;
  if (lado < 3 || lado > 5 || max.y - min.y + 1 !== lado || max.z - min.z + 1 !== lado) return undefined;
  let internos = 0;
  for (let x = min.x; x <= max.x; x++) for (let y = min.y; y <= max.y; y++) for (let z = min.z; z <= max.z; z++) {
    const borda = x === min.x || x === max.x || y === min.y || y === max.y || z === min.z || z === max.z;
    const b = bloco(v.dimension, { x, y, z });
    if (borda ? !b || !CAMARA.has(b.typeId) : !b?.isAir) return undefined;
    if (!borda) internos++;
  }
  const antiga = lerEm<Camara | undefined>("camara", v.dimension, min, undefined);
  const cam: Camara = { min, max, vol: internos * PNEUMATIC.volumePorBlocoInterno, ar: antiga?.ar ?? 0, principal: v.location };
  gravarEm("camara", v.dimension, min, cam);
  for (const p of partes) {
    const b = bloco(v.dimension, p);
    if (b?.typeId === "cl:valvula_camara" || b?.typeId === "cl:interface_camara") gravar("valv", b, min);
  }
  const lista = indice();
  const k = `${v.dimension.id}:${k3(min)}`;
  if (!lista.includes(k)) world.setDynamicProperty("cl:camaras", JSON.stringify([...lista, k]));
  return cam;
}
const indice = () => JSON.parse((world.getDynamicProperty("cl:camaras") as string | undefined) ?? "[]") as string[];

function textoCamara(cam: Camara): RawMessage {
  const l = String(cam.max.x - cam.min.x + 1);
  return { translate: "cl.pn.camara", with: [l, l, l, fmt(bar(cam.ar, cam.vol)), String(Math.round(cam.ar)), String(cam.vol)] };
}

/** Itens soltos dentro da câmara. */
function itensDentro(dim: Dimension, cam: Camara) {
  const lado = cam.max.x - cam.min.x - 1;
  return dim.getEntities({ type: "minecraft:item", location: { x: cam.min.x + 1, y: cam.min.y + 1, z: cam.min.z + 1 }, volume: { x: lado, y: lado, z: lado } });
}

function processar(v: Block, cam: Camara): void {
  const p = bar(cam.ar, cam.vol);
  if (p < 1) return;
  const itens = itensDentro(v.dimension, cam);
  if (!itens.length) return;
  const centro = { x: (cam.min.x + cam.max.x) / 2 + 0.5, y: cam.min.y + 1.2, z: (cam.min.z + cam.max.z) / 2 + 0.5 };
  for (let vezes = 0; vezes < 4; vezes++) {
    const conta = new Map<string, number>();
    for (const e of itens) {
      if (!e.isValid) continue;
      const s = e.getComponent("minecraft:item")?.itemStack;
      if (s) conta.set(s.typeId, (conta.get(s.typeId) ?? 0) + s.amount);
    }
    const r = RECEITAS.find((x) => p >= x.bar && x.entra.every(([id, n]) => (conta.get(id) ?? 0) >= n));
    if (!r) return;
    for (const [id, n] of r.entra) {
      let falta = n;
      for (const e of itens) {
        if (falta <= 0) break;
        if (!e.isValid) continue;
        const s = e.getComponent("minecraft:item")?.itemStack;
        if (s?.typeId !== id) continue;
        const usa = Math.min(falta, s.amount);
        falta -= usa;
        const onde = e.location;
        e.remove();
        if (usa < s.amount) {
          s.amount -= usa;
          const resto = v.dimension.spawnItem(s, onde);
          if (resto) itens.push(resto);
        }
      }
    }
    v.dimension.spawnItem(new ItemStack(r.sai[0], r.sai[1]), centro);
    v.dimension.playSound("random.fizz", centro, { volume: 0.4, pitch: 1.5 });
    const quem = v.dimension.getPlayers({ location: centro, maxDistance: 16, closest: 1 })[0];
    if (quem) registrarAcao(quem, r.sai[0] === "cl:lingote_ferro_comprimido" ? "ferro_comprimido" : r.sai[0] === "minecraft:diamond" ? "diamante_carvao" : "eletronica");
  }
}

// Item solto some em 5 minutos; no mod a câmara guarda os itens. Uma vez por minuto, a válvula põe de novo no mesmo lugar os que
// já estavam dentro no minuto anterior (1.64.0).
const parados = new Set<string>(); // id da entidade
export function renovarItens(dim: Dimension, cam: Camara): void {
  if (parados.size > 512) parados.clear();
  for (const e of itensDentro(dim, cam)) {
    if (!parados.delete(e.id)) {
      parados.add(e.id);
      continue;
    }
    const s = e.getComponent("minecraft:item")?.itemStack;
    if (!s) continue;
    const onde = { ...e.location };
    e.remove();
    dim.spawnItem(s, onde);
  }
}

export const valvula: BlockCustomComponent = {
  onTick(e) {
    const cam = camaraDe(e.block);
    if (!cam || k3(cam.principal) !== k3(e.block.location)) return;
    processar(e.block, cam);
    if (system.currentTick % 1200 < 20) renovarItens(e.block.dimension, cam);
  },
  onPlayerInteract(e) {
    const j = e.player;
    if (!j) return;
    const cam = validar(e.block);
    if (!cam) return aviso(j, "cl.pn.camara_invalida", 6);
    registrarAcao(j, "camara");
    aviso(j, textoCamara(cam), 5);
  },
};

const PRODUTOS = new Set(PNEUMATIC.receitas.map((r) => r.sai[0]));
const POR_VEZ = 4; // receitas por segundo da câmara (processar)
export const interfaceCamara: BlockCustomComponent = {
  onTick(e) {
    const b = e.block;
    const cam = camaraDe(b);
    if (!cam) return;
    const fora = vizinhos(b).map((v) => (CAMARA.has(v.typeId) ? undefined : inv(v))).find((c) => c);
    if (!fora) return;
    const p = bar(cam.ar, cam.vol);
    const soltos: [Entity, ItemStack][] = [], dentro = new Map<string, number>(), noBau = new Map<string, number>();
    for (const it of itensDentro(b.dimension, cam)) {
      const s = it.getComponent("minecraft:item")?.itemStack;
      if (!s) continue;
      soltos.push([it, s]);
      dentro.set(s.typeId, (dentro.get(s.typeId) ?? 0) + s.amount);
    }
    for (let k = 0; k < fora.size; k++) {
      const s = fora.getItem(k);
      if (s) noBau.set(s.typeId, (noBau.get(s.typeId) ?? 0) + s.amount);
    }
    const prontas = RECEITAS.filter((r) => p >= r.bar); // as que a pressão de agora faz
    const comTudo = prontas.filter((r) => r.entra.every(([id, n]) => (dentro.get(id) ?? 0) + (noBau.get(id) ?? 0) >= n));
    // O que é produto de uma receita e ingrediente de outra (ferro comprimido, gelo) só vai, ou fica, para uma que dê para fazer:
    // senão a Interface o punha e tirava sem parar.
    const usam = (id: string) => (PRODUTOS.has(id) ? comTudo : prontas).flatMap((r) => r.entra.filter(([i]) => i === id).map(([, n]) => n));
    // Devolve os produtos. 1.64.0: o que não cabe no baú fica na câmara (o resto de uma pilha sumia).
    for (const [it, s] of soltos) {
      if (!PRODUTOS.has(s.typeId) || usam(s.typeId).length) continue;
      const sobra = fora.addItem(s);
      if (sobra?.amount === s.amount) continue;
      const onde = { ...it.location };
      it.remove();
      if (sobra) b.dimension.spawnItem(sobra, onde);
    }
    // Põe uma pilha de cada ingrediente que está para acabar lá dentro.
    for (let k = 0; k < fora.size; k++) {
      const s = fora.getItem(k);
      if (!s) continue;
      const precisa = Math.max(0, ...usam(s.typeId)) * POR_VEZ, tem = dentro.get(s.typeId) ?? 0;
      if (tem >= precisa) continue;
      dentro.set(s.typeId, tem + s.amount);
      fora.setItem(k, undefined);
      b.dimension.spawnItem(s, { x: (cam.min.x + cam.max.x) / 2 + 0.5, y: cam.min.y + 1.2, z: (cam.min.z + cam.max.z) / 2 + 0.5 });
    }
  },
  onPlayerInteract(e) {
    const cam = camaraDe(e.block);
    if (e.player) aviso(e.player, cam ? textoCamara(cam) : { translate: "cl.pn.camara_invalida" }, 5);
  },
};

function mostrarPressao(j: Player, b: Block): void {
  if (COMPRESSORES.has(b.typeId)) return aviso(j, { translate: "cl.pn.pressao", with: [fmt(pressaoDoCompressor(b).p)] });
  const cam = camaraDe(b);
  if (cam) return aviso(j, textoCamara(cam));
  if (TUBOS.has(b.typeId)) {
    // Acha um compressor na rede do tubo.
    const fila = [b], vistos = new Set<string>();
    while (fila.length && vistos.size < PNEUMATIC.maxBlocosRede) {
      const t = fila.shift()!;
      if (vistos.has(k3(t.location))) continue;
      vistos.add(k3(t.location));
      if (COMPRESSORES.has(t.typeId)) return aviso(j, { translate: "cl.pn.pressao", with: [fmt(pressaoDoCompressor(t).p)] });
      if (TUBOS.has(t.typeId)) fila.push(...vizinhos(t));
    }
  }
  aviso(j, { translate: "cl.pn.pressao", with: ["0.00"] });
}

export function registrarPneumatic(): void {
  // Teste no servidor: scriptevent cl:teste_pnc x y z (pressão e combustível do compressor).
  system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity: j }) => {
    if (id !== "cl:teste_pnc" || !(j instanceof Player)) return;
    const [x, y, z] = message.split(" ").map(Number);
    const b = j.dimension.getBlock({ x, y, z });
    if (!b || !COMPRESSORES.has(b.typeId)) return;
    console.warn(`[teste_pnc] ${b.typeId} bar=${fmt(pressaoDoCompressor(b).p)} ${JSON.stringify(ler("comp", b, null))}`);
  });
  world.beforeEvents.playerInteractWithBlock.subscribe((ev) => {
    if (ev.itemStack?.typeId !== "cl:manometro" || !toqueNovo(ev)) return;
    ev.cancel = true;
    const { player, block } = ev;
    system.run(() => mostrarPressao(player, block));
  });
  quebrado(({ block, brokenBlockPermutation }) => {
    const id = brokenBlockPermutation.type.id;
    if (COMPRESSORES.has(id)) gravarEm("comp", block.dimension, block.location, undefined);
    if (!CAMARA.has(id)) return;
    gravarEm("valv", block.dimension, block.location, undefined);
    const vivas: string[] = [];
    for (const k of indice()) {
      const [d, xyz] = [k.slice(0, k.lastIndexOf(":")), k.slice(k.lastIndexOf(":") + 1)];
      const [x, y, z] = xyz.split(",").map(Number);
      const cam = lerEm<Camara | undefined>("camara", block.dimension, { x, y, z }, undefined);
      const dentro = cam && d === block.dimension.id && block.x >= cam.min.x && block.x <= cam.max.x && block.y >= cam.min.y && block.y <= cam.max.y && block.z >= cam.min.z && block.z <= cam.max.z;
      if (dentro) gravarEm("camara", block.dimension, { x, y, z }, undefined); // o ar escapa
      else vivas.push(k);
    }
    world.setDynamicProperty("cl:camaras", JSON.stringify(vivas));
  });
  registrarDetalhe([...COMPRESSORES], (b) => ({ translate: "cl.pn.pressao", with: [fmt(pressaoDoCompressor(b).p)] }));
  registrarDetalhe(["cl:valvula_camara", "cl:interface_camara"], (b) => {
    const cam = camaraDe(b);
    return cam ? textoCamara(cam) : undefined;
  });
  registrarNoCatalogo(() =>
    PNEUMATIC.receitas.map((r) => ({
      maquina: { translate: "tile.cl:valvula_camara.name" },
      maquinaId: "cl:valvula_camara",
      entradas: r.entra.map(([item, qtd]) => ({ item, qtd })),
      saidas: [{ item: r.sai[0], qtd: r.sai[1] }],
      nota: { translate: "cl.pn.pressao", with: [String(r.bar)] },
    })),
  );
}
