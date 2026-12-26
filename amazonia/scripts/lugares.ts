import { BlockVolume, Dimension, Player, system, world } from "@minecraft/server";
import { ehBiomaSelva, LUGARES, PROPS, SERINGAL } from "./config.js";
import { chaoEm } from "./terreno.js";

/*
 * Pacote 3: lugares antigos espalhados pela selva. O mundo é dividido em quadrados de LUGARES.celula blocos, alternando
 * geoglifo e aldeia da copa como num tabuleiro: há sempre um de cada por perto. A posição sai da semente do mundo, então
 * nada fica guardado até alguém chegar lá. O lugar só é montado (aos poucos) quando um jogador está a LUGARES.montar blocos.
 * Vale em mundo antigo: não monta onde não é selva nem onde há construção.
 * O seringal (1.7.0) usa uma grade à parte, de SERINGAL.celula blocos, com a chave "s:cx,cz": nada muda nos lugares que já existiam.
 * Guardado por lugar, no mundo: "x,y,z,estado" (c = montando, p = pronto, v = visitado) ou "ruim:motivo".
 */
const SUP = "minecraft:overworld";
export type TipoLugar = "geoglifo" | "copa" | "seringal";
export type Lugar = { chave: string; tipo: TipoLugar; x: number; z: number; forma: number };
type Feito = { x: number; y: number; z: number; estado: string };
type Montador = (dim: Dimension, l: Lugar, x: number, y: number, z: number, fim: () => void) => void;

/** Número de 0 a 1, sempre o mesmo para a mesma semente e o mesmo quadrado. */
function sorteio(cx: number, cz: number, n: number): number {
  let h = 2166136261;
  for (const c of `${world.seed}:${cx}:${cz}:${n}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h ^= h >>> 15;
  h = Math.imul(h, 2246822519);
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}
const cache = new Map<string, Lugar>();
function lugarDe(cx: number, cz: number): Lugar {
  const chave = `${cx},${cz}`;
  let l = cache.get(chave);
  if (!l) {
    const c = LUGARES.celula, folga = c - LUGARES.margem * 2;
    l = {
      chave,
      tipo: ((cx + cz) & 1) === 0 ? "geoglifo" : "copa",
      x: Math.floor(cx * c + LUGARES.margem + sorteio(cx, cz, 1) * folga),
      z: Math.floor(cz * c + LUGARES.margem + sorteio(cx, cz, 2) * folga),
      forma: Math.floor(sorteio(cx, cz, 3) * 3),
    };
    cache.set(chave, l);
  }
  return l;
}
/** Seringal da célula: o primeiro de 6 pontos sorteados que fique longe de geoglifos e aldeias da copa; sem nenhum, não há. */
const seringais = new Map<string, Lugar | null>();
function seringalDe(cx: number, cz: number): Lugar | null {
  const chave = `s:${cx},${cz}`;
  let l = seringais.get(chave);
  if (l === undefined) {
    l = null;
    const c = SERINGAL.celula, folga = c - SERINGAL.margem * 2;
    for (let n = 0; n < 6 && !l; n++) {
      const x = Math.floor(cx * c + SERINGAL.margem + sorteio(cx, cz, 10 + n * 2) * folga), z = Math.floor(cz * c + SERINGAL.margem + sorteio(cx, cz, 11 + n * 2) * folga);
      if (vizinhos(x, z, 1).every((v) => Math.hypot(v.x - x, v.z - z) >= SERINGAL.afastado)) l = { chave, tipo: "seringal", x, z, forma: 0 };
    }
    seringais.set(chave, l);
  }
  return l;
}
function feito(l: Lugar): Feito | "ruim" | undefined {
  const v = world.getDynamicProperty(PROPS.lugar + l.chave);
  if (typeof v !== "string") return undefined;
  if (v.startsWith("ruim")) return "ruim";
  const [x, y, z, estado] = v.split(",");
  return { x: Number(x), y: Number(y), z: Number(z), estado };
}
const gravar = (l: Lugar, f: Feito | string) => world.setDynamicProperty(PROPS.lugar + l.chave, typeof f === "string" ? f : `${f.x},${f.y},${f.z},${f.estado}`);

/** Longe da vila (já pronta) e das Cabeceiras, para nada cair em cima de nada. */
function livre(l: Lugar): boolean {
  const c = world.getDynamicProperty(PROPS.comunidade), t = world.getDynamicProperty(PROPS.tepui);
  if (typeof c !== "string" || !c.includes(",")) return false; // a vila vem primeiro
  const [vx, , vz] = c.split(",").map(Number);
  if (Math.hypot(vx - l.x, vz - l.z) < LUGARES.longeDaVila) return false;
  if (typeof t === "string")
    try {
      const { x, z } = JSON.parse(t) as { x: number; z: number };
      if (Math.hypot(x - l.x, z - l.z) < LUGARES.longeDaVila) return false;
    } catch {
      // sem Cabeceiras
    }
  return true;
}
/** Geoglifos e aldeias da copa das células em volta de (x, z). */
function vizinhos(x: number, z: number, raio: number): Lugar[] {
  const cx = Math.floor(x / LUGARES.celula), cz = Math.floor(z / LUGARES.celula);
  const r: Lugar[] = [];
  for (let dx = -raio; dx <= raio; dx++) for (let dz = -raio; dz <= raio; dz++) r.push(lugarDe(cx + dx, cz + dz));
  return r;
}
function emVolta(j: Player, raio: number): Lugar[] {
  const r = vizinhos(j.location.x, j.location.z, raio);
  const cx = Math.floor(j.location.x / SERINGAL.celula), cz = Math.floor(j.location.z / SERINGAL.celula);
  for (let dx = -raio; dx <= raio; dx++)
    for (let dz = -raio; dz <= raio; dz++) {
      const s = seringalDe(cx + dx, cz + dz);
      if (s) r.push(s);
    }
  return r;
}

/** "x, z" do lugar desse tipo mais perto que ainda não foi visitado (para o Diário). */
export function maisPerto(j: Player, tipo: TipoLugar): string | undefined {
  if (j.dimension.id !== SUP) return undefined;
  let melhor: { x: number; z: number; d: number } | undefined;
  for (const l of emVolta(j, 2)) {
    if (l.tipo !== tipo) continue;
    const f = feito(l);
    if (f === "ruim" || f?.estado === "v" || (!f && !livre(l))) continue;
    const { x, z } = f ?? l;
    const d = Math.hypot(x - j.location.x, z - j.location.z);
    if (!melhor || d < melhor.d) melhor = { x, z, d };
  }
  return melhor && `${melhor.x}, ${melhor.z}`;
}

// ---------------------------------------------------------------- escolher o ponto e montar
const OBRA = ["minecraft:chest", "minecraft:crafting_table", "minecraft:furnace", "minecraft:bed", "minecraft:torch", "minecraft:oak_planks", "minecraft:jungle_planks", "minecraft:cobblestone", "minecraft:glass",
  "am:rede", "am:telha_palha", "am:panela_barro", "am:forno_farinha"];
/** O primeiro bloco de construção que houver no lugar. */
export function temObra(dim: Dimension, x: number, y: number, z: number, raio: number): string | undefined {
  try {
    const v = new BlockVolume({ x: x - raio, y: y - 1, z: z - raio }, { x: x + raio, y: y + 22, z: z + raio });
    const p = dim.getBlocks(v, { includeTypes: OBRA }, true).getBlockLocationIterator().next().value;
    return p && dim.getBlock(p)?.typeId;
  } catch {
    return undefined;
  }
}
type Terreno = { x: number; y: number; z: number; nota: number };
/** Mede o chão em 25 pontos; undefined se alguma parte não está carregada. Área alagada: um bloco acima da água. */
function medir(dim: Dimension, x: number, z: number): Terreno | undefined {
  const ys: number[] = [];
  let agua = 0;
  for (let i = -2; i <= 2; i++)
    for (let k = -2; k <= 2; k++) {
      const c = chaoEm(dim, x + i * 6, z + k * 6);
      if (!c) return undefined;
      if (c.agua) agua++;
      ys.push(c.y);
    }
  ys.sort((a, b) => a - b);
  return { x, y: ys[12] + (agua > 12 ? 1 : 0), z, nota: agua * 3 + (ys[22] - ys[2]) };
}

const montadores = new Map<TipoLugar, Montador>();
export const registrarMontador = (t: TipoLugar, m: Montador): void => void montadores.set(t, m);
const visitas = new Map<TipoLugar, (j: Player) => void>();
export const registrarVisita = (t: TipoLugar, v: (j: Player) => void): void => void visitas.set(t, v);

const ocupado = new Set<string>();
function montar(dim: Dimension, l: Lugar): void {
  if (ocupado.has(l.chave)) return;
  ocupado.add(l.chave);
  const comecar = (x: number, y: number, z: number) => {
    gravar(l, { x, y, z, estado: "c" }); // se o jogo fechar no meio, recomeça no mesmo ponto
    montadores.get(l.tipo)?.(dim, l, x, y, z, () => {
      gravar(l, { x, y, z, estado: "p" });
      ocupado.delete(l.chave);
    });
  };
  const f = feito(l);
  if (f && f !== "ruim") return comecar(f.x, f.y, f.z);
  // Um ponto por tick: o centro e 4 vizinhos. Fica com o mais plano e seco.
  const pontos = [[0, 0], [12, 0], [-12, 0], [0, 12], [0, -12]];
  let melhor: Terreno | undefined;
  const id = system.runInterval(() => {
    const p = pontos.shift();
    if (p) {
      const t = medir(dim, l.x + p[0], l.z + p[1]);
      if (!t) {
        system.clearRun(id);
        ocupado.delete(l.chave); // tenta de novo quando o jogador chegar mais perto
        return;
      }
      if (!melhor || t.nota < melhor.nota) melhor = t;
      if (t.nota > 4 && pontos.length) return;
    }
    system.clearRun(id);
    const m = melhor!;
    let selva = false;
    try {
      selva = ehBiomaSelva(dim.getBiome({ x: m.x, y: m.y + 1, z: m.z }).id);
    } catch {
      // descarregou agora
    }
    const obra = temObra(dim, m.x, m.y, m.z, 16);
    if (!selva || obra) {
      gravar(l, `ruim:${obra ?? "bioma"}`);
      ocupado.delete(l.chave);
      return;
    }
    comecar(m.x, m.y, m.z);
  }, 1);
}

export function registrarLugares(): void {
  system.runInterval(() => {
    const dim = world.getDimension(SUP);
    for (const j of world.getPlayers()) {
      if (j.dimension.id !== SUP) continue;
      for (const l of emVolta(j, 1)) {
        if (Math.hypot(l.x - j.location.x, l.z - j.location.z) > LUGARES.montar + 20) continue;
        const f = feito(l);
        if (f === "ruim" || f?.estado === "v") continue;
        if (f?.estado === "p") {
          const altura = l.tipo === "copa" ? f.y + LUGARES.alturaCopa - 1 : f.y - 4;
          if (Math.hypot(f.x - j.location.x, f.z - j.location.z) > LUGARES.visita || j.location.y < altura) continue;
          gravar(l, { ...f, estado: "v" });
          visitas.get(l.tipo)?.(j);
        } else if (f || (Math.hypot(l.x - j.location.x, l.z - j.location.z) <= LUGARES.montar && livre(l))) montar(dim, l);
      }
    }
  }, 40);
}
