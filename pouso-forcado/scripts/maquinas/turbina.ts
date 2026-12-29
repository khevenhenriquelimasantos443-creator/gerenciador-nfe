import { Block, BlockCustomComponent, Dimension, Player, RawMessage, system, Vector3, world } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { ENERGIA, TURBINA } from "../config.js";
import { aviso } from "../jogador/hud.js";
import { registrarAcao } from "../missoes/progresso.js";
import { gravar, gravarEm, ler, lerEm, registrarDetalhe } from "../util/dados.js";
import { rf } from "../util/energia.js";
import { abrirUmMenu } from "../util/menus.js";
import { gerarPor } from "../util/rede.js";
import { limparAoQuebrar, quebrado } from "../util/explosao.js";

/*
 * 1.36.0: a turbina do Extreme Reactors 2.4 (fórmula fechada, sem simular a rotação). Montagem conferida ao tocar no
 * Controlador: caixa de 3 a 9 de lado, arestas de Carcaça; nas faces carcaça, vidro, controlador, Mancal do Rotor,
 * Tomadas e Portas de Fluido; dentro o Eixo saindo do mancal, Pás encostadas no eixo, bobinas (blocos de metal da
 * lista TURBINA.bobinas) encostadas no eixo e ar. A cada 5 s: pega o vapor que o reator deixou nas Portas de Fluido
 * (até 25 mB/t por pá), RF = vapor × 10 × eficiência média das bobinas × bônus (as bobinas precisam ser pelo menos
 * metade das pás para a eficiência inteira); a energia sai pelas Tomadas.
 * 1.64.0: quebrar qualquer bloco dela a desmonta na hora, e a cada minuto ela confere de novo se está inteira (antes, uma
 * turbina desmontada continuava gerando); com um pedaço num chunk descarregado, espera; dois Controladores na mesma caixa são
 * uma turbina só; a fração de E que sobra vai para o próximo ciclo.
 */
type Turbina = {
  ok: boolean; pas: number; bobinas: number; ef: number; bonus: number; portas: Vector3[]; tomadas: Vector3[]; tam: number[]; ultimo: number; acum?: number;
  min?: Vector3; max?: Vector3; resto?: number; // 1.64.0 (turbina de antes ganha min e max na primeira conferida)
};
const CASCA = new Set(["cl:carcaca_turbina", "cl:vidro_turbina", "cl:controlador_turbina", "cl:mancal_rotor", "cl:tomada_turbina", "cl:porta_fluido_turbina"]);
const vazia = (): Turbina => ({ ok: false, pas: 0, bobinas: 0, ef: 0, bonus: 1, portas: [], tomadas: [], tam: [0, 0, 0], ultimo: 0 });
const k3 = (p: Vector3) => `${p.x},${p.y},${p.z}`;
const V6 = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
function bloco(dim: Dimension, p: Vector3): Block | undefined {
  try {
    return dim.getBlock(p);
  } catch {
    return undefined;
  }
}

/** `longe`: um pedaço está num chunk descarregado, não dá para saber. `dono`: o Controlador que vale nesta caixa. */
function validar(c: Block): { t?: Turbina; erro?: string; longe?: boolean; dono?: Vector3 } {
  const fila = [c.location], vistos = new Set<string>(), partes: Vector3[] = [];
  let longe = false;
  while (fila.length && partes.length < 6 * TURBINA.ladoMax * TURBINA.ladoMax) {
    const p = fila.shift()!;
    if (vistos.has(k3(p))) continue;
    vistos.add(k3(p));
    const b = bloco(c.dimension, p);
    if (!b) longe = true;
    if (!b || !CASCA.has(b.typeId)) continue;
    partes.push(p);
    for (const [dx, dy, dz] of V6) fila.push({ x: p.x + dx, y: p.y + dy, z: p.z + dz });
  }
  const min = { x: Math.min(...partes.map((p) => p.x)), y: Math.min(...partes.map((p) => p.y)), z: Math.min(...partes.map((p) => p.z)) };
  const max = { x: Math.max(...partes.map((p) => p.x)), y: Math.max(...partes.map((p) => p.y)), z: Math.max(...partes.map((p) => p.z)) };
  const tam = [max.x - min.x + 1, max.y - min.y + 1, max.z - min.z + 1];
  if (longe) return { erro: "tamanho", longe };
  if (tam.some((n) => n < TURBINA.ladoMin || n > TURBINA.ladoMax)) return { erro: "tamanho" };
  const t: Turbina = { ...vazia(), tam, min, max };
  let dono: Vector3 | undefined;
  const eixos: Vector3[] = [], mancais: Vector3[] = [], dentro = new Map<string, string>();
  for (let x = min.x; x <= max.x; x++) for (let y = min.y; y <= max.y; y++) for (let z = min.z; z <= max.z; z++) {
    const planos = Number(x === min.x || x === max.x) + Number(y === min.y || y === max.y) + Number(z === min.z || z === max.z);
    const id = bloco(c.dimension, { x, y, z })?.typeId;
    if (id === undefined) return { erro: "dentro", longe: true };
    if (planos >= 2) {
      if (id !== "cl:carcaca_turbina") return { erro: "bordas" };
    } else if (planos === 1) {
      if (!CASCA.has(id)) return { erro: "faces" };
      if (id === "cl:controlador_turbina") dono ??= { x, y, z };
      if (id === "cl:mancal_rotor") mancais.push({ x, y, z });
      if (id === "cl:tomada_turbina") t.tomadas.push({ x, y, z });
      if (id === "cl:porta_fluido_turbina") t.portas.push({ x, y, z });
    } else {
      if (id === "cl:eixo_rotor") eixos.push({ x, y, z });
      else if (id !== "minecraft:air" && id !== "cl:pa_rotor" && !TURBINA.bobinas[id]) return { erro: "dentro" };
      dentro.set(k3({ x, y, z }), id);
    }
  }
  // O eixo sai de um mancal: algum eixo encostado num mancal.
  const temEixo = (p: Vector3) => V6.some(([dx, dy, dz]) => dentro.get(k3({ x: p.x + dx, y: p.y + dy, z: p.z + dz })) === "cl:eixo_rotor");
  if (!mancais.some(temEixo) || !eixos.length) return { erro: "rotor" };
  const noEixo = new Set<string>();
  for (const e of eixos) for (const [dx, dy, dz] of V6) noEixo.add(k3({ x: e.x + dx, y: e.y + dy, z: e.z + dz }));
  let soma = 0, bonus = 0;
  for (const [k, id] of dentro) {
    if (!noEixo.has(k)) continue;
    if (id === "cl:pa_rotor") t.pas++;
    const b = TURBINA.bobinas[id];
    if (b) {
      t.bobinas++;
      soma += b[0];
      bonus += b[1];
    }
  }
  if (!t.pas || !t.bobinas) return { erro: "rotor" };
  t.ef = (soma / t.bobinas) * Math.min(1, t.bobinas / Math.max(1, Math.ceil(t.pas / 2)));
  t.bonus = bonus / t.bobinas;
  t.ok = true;
  return { t, dono };
}

const lerT = (c: Block) => ler<Turbina>("turbina", c, vazia());
// As turbinas que estão rodando: controlador → caixa e quando foi conferida.
const vivas = new Map<string, { dim: string; c: Vector3; min: Vector3; max: Vector3; em: number }>();
const CONFERE = 1200; // ticks
const chaveC = (c: Block) => `${c.dimension.id}|${k3(c.location)}`;
function viva(c: Block, t: Turbina): void {
  vivas.set(chaveC(c), { dim: c.dimension.id, c: { ...c.location }, min: t.min!, max: t.max!, em: system.currentTick });
}
/** A turbina como está agora, ou nada se não dá para rodar neste ciclo. */
function conferida(c: Block): Turbina | undefined {
  const t = lerT(c);
  if (!t.ok) return undefined;
  const v = vivas.get(chaveC(c));
  if (v && system.currentTick - v.em < CONFERE) return [v.min.x, v.max.x].every((x) => [v.min.z, v.max.z].every((z) => bloco(c.dimension, { x, y: c.y, z }))) ? t : undefined;
  const nova = validar(c);
  if (nova.longe) return undefined; // um pedaço está descarregado
  vivas.delete(chaveC(c));
  if (!nova.t || (nova.dono && k3(nova.dono) !== k3(c.location))) {
    gravar("turbina", c, nova.t ? undefined : { ...t, ok: false });
    const dono = nova.t && bloco(c.dimension, nova.dono!);
    if (dono && !lerT(dono).ok) gravar("turbina", dono, { ...nova.t!, ultimo: 0 }); // quem estava ligado era o segundo Controlador
    return undefined;
  }
  viva(c, nova.t);
  return { ...nova.t, ultimo: t.ultimo, resto: t.resto };
}
function ciclo(c: Block): void {
  const t = conferida(c);
  if (!t) return;
  const dim = c.dimension;
  const cabe = t.pas * TURBINA.mbPorPa * ENERGIA.ticksPorCiclo;
  let vapor = 0;
  for (const p of t.portas) {
    const tem = lerEm<number>("vapor", dim, p, 0);
    const usa = Math.min(tem, cabe - vapor);
    if (usa > 0) {
      vapor += usa;
      gravarEm("vapor", dim, p, tem - usa > 0 ? tem - usa : undefined);
    }
  }
  t.ultimo = 0;
  if (vapor > 0) {
    const e = (vapor * TURBINA.rfPorMb * t.ef * t.bonus) / ENERGIA.rfPorUnidade;
    const total = e + (t.resto ?? 0), inteiro = Math.floor(total + 1e-9); // a fração de E fica para o próximo ciclo
    t.resto = Math.max(0, total - inteiro);
    const saiu = gerarPor(t.tomadas.map((p) => bloco(dim, p)).filter((b): b is Block => b?.typeId === "cl:tomada_turbina"), inteiro);
    t.ultimo = e;
    if (saiu > 0) {
      const j = dim.getPlayers({ location: c.center(), maxDistance: 32, closest: 1 })[0];
      if (j) registrarAcao(j, "er_vapor");
    }
  }
  gravar("turbina", c, t);
}

async function menu(j: Player, c: Block): Promise<void> {
  const v = validar(c);
  const antes = lerT(c);
  const dono = v.dono && k3(v.dono) !== k3(c.location) ? bloco(c.dimension, v.dono) : undefined;
  if (dono) {
    gravar("turbina", c, undefined); // segundo Controlador da mesma caixa: abre a tela do primeiro
    return menu(j, dono);
  }
  if (!v.t) {
    gravar("turbina", c, { ...antes, ok: false });
    await new ActionFormData().title({ translate: "cl.tb.titulo" }).body({ translate: "cl.tb.invalida", with: { rawtext: [{ translate: `cl.tb.erro.${v.erro}` }] } }).button({ translate: "cl.br.fechar" }).show(j);
    return;
  }
  const t: Turbina = { ...v.t, ultimo: antes.ultimo, resto: antes.resto };
  gravar("turbina", c, t);
  viva(c, t);
  registrarAcao(j, "er_turbina");
  const vapor = t.portas.reduce((s, p) => s + lerEm<number>("vapor", c.dimension, p, 0), 0);
  const corpo: RawMessage[] = [
    { translate: "cl.tb.ok", with: [String(t.tam[0]), String(t.tam[1]), String(t.tam[2]), String(t.pas), String(t.pas * TURBINA.mbPorPa), String(t.bobinas), t.ef.toFixed(2)] },
    { text: "\n" },
    { translate: "cl.tb.estado", with: [String(Math.round(vapor)), rf(t.ultimo)] },
  ];
  if (!t.tomadas.length) corpo.push({ text: "\n" }, { translate: "cl.br.sem_tomada" });
  await new ActionFormData().title({ translate: "cl.tb.titulo" }).body({ rawtext: corpo }).button({ translate: "cl.br.fechar" }).show(j);
}

export const turbina: BlockCustomComponent = {
  onTick: (e) => ciclo(e.block),
  onPlayerInteract(e) {
    const j = e.player;
    if (j) abrirUmMenu(j, () => menu(j, e.block));
  },
};
export const turbinaParte: BlockCustomComponent = {
  onPlayerInteract: (e) => e.player && aviso(e.player, "cl.tb.parte", 4),
};

/** Reator em refrigeração ativa: a Porta de Refrigeração encostada numa Porta de Fluido da turbina. */
export function portaDeTurbina(porta: Block): Block | undefined {
  for (const [dx, dy, dz] of V6) {
    const v = bloco(porta.dimension, { x: porta.x + dx, y: porta.y + dy, z: porta.z + dz });
    if (v?.typeId === "cl:porta_fluido_turbina") return v;
  }
  return undefined;
}
/** Deixa o vapor na Porta de Fluido (até 2 ciclos de turbina grande). */
export function deixarVapor(p: Block, mb: number): void {
  const tem = lerEm<number>("vapor", p.dimension, p.location, 0);
  gravarEm("vapor", p.dimension, p.location, Math.min(tem + mb, 2 * 64 * TURBINA.mbPorPa * ENERGIA.ticksPorCiclo));
}

export function registrarTurbina(): void {
  // Teste no servidor: scriptevent cl:teste_turbina <vapor x y z mb | validar x y z | ciclo x y z>.
  system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity: j }) => {
    if (id !== "cl:teste_turbina" || !(j instanceof Player)) return;
    const [acao, x, y, z, mb] = message.split(" ");
    const b = j.dimension.getBlock({ x: Number(x), y: Number(y), z: Number(z) });
    if (!b) return;
    if (acao === "vapor") deixarVapor(b, Number(mb));
    if (acao === "validar") {
      const v = validar(b);
      if (v.t) gravar("turbina", b, v.t);
      console.warn(`[teste_turbina] ${v.erro ?? JSON.stringify({ pas: v.t!.pas, bobinas: v.t!.bobinas, ef: v.t!.ef })}`);
    }
    if (acao === "ciclo") {
      ciclo(b);
      console.warn(`[teste_turbina] ultimo=${lerT(b).ultimo}`);
    }
  });
  registrarDetalhe("cl:porta_fluido_turbina", (b) => ({ text: `§7${Math.round(lerEm<number>("vapor", b.dimension, b.location, 0))} mB` }));
  limparAoQuebrar(["cl:controlador_turbina"], ["turbina"]);
  limparAoQuebrar(["cl:porta_fluido_turbina"], ["vapor"]);
  // Quebrar qualquer bloco da caixa (também as bobinas, que são blocos do jogo) desmonta a turbina.
  quebrado(({ block: { x, y, z }, dimension }) => {
    for (const [k, v] of vivas) {
      if (v.dim !== dimension.id || x < v.min.x || x > v.max.x || y < v.min.y || y > v.max.y || z < v.min.z || z > v.max.z) continue;
      vivas.delete(k);
      const c = bloco(dimension, v.c);
      if (c?.typeId === "cl:controlador_turbina") gravar("turbina", c, { ...lerT(c), ok: false });
    }
  });
}
