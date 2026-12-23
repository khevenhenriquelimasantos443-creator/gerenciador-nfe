import { Dimension, Player, system, world } from "@minecraft/server";
import { CHEGADA, ehBiomaSelva, KIT, PROPS } from "./config.js";
import { construirComunidade } from "./comunidade.js";
import { dar } from "./inventario.js";
import { chaoEm, lugarDePe } from "./terreno.js";

/*
 * Chegada de barco: na primeira vez que o jogador entra, a tela escurece ("Subindo o rio...") e o script procura
 * uma selva em anéis cada vez maiores em volta do ponto de nascimento. Achou: desce na selva com o kit.
 * Tem de ser terra seca: num mundo só de selva há lagos do tamanho de um mar.
 * Não achou até CHEGADA.raioMax: fica onde estava, com o kit e um aviso.
 */
function ehSelva(dim: Dimension, x: number, z: number): boolean {
  try {
    const id = dim.getBiome({ x, y: 64, z }).id;
    return ehBiomaSelva(id);
  } catch {
    return false;
  }
}

/** Selva e chão seco na coluna. */
function serve(dim: Dimension, x: number, z: number): boolean {
  try {
    if (!dim.isChunkLoaded({ x, y: 0, z }) || !ehSelva(dim, x, z)) return false;
    const c = chaoEm(dim, x, z);
    return !!c && !c.agua;
  } catch {
    return false;
  }
}
const EM_VOLTA = [[0, 0], [48, 0], [-48, 0], [0, 48], [0, -48], [34, 34], [-34, 34], [34, -34], [-34, -34]] as const;

function pontos(cx: number, cz: number): Array<{ x: number; z: number }> {
  const lista = [{ x: cx, z: cz }];
  for (let r = CHEGADA.passo; r <= CHEGADA.raioMax; r += CHEGADA.passo)
    for (let k = 0; k < CHEGADA.pontosPorAnel; k++) {
      const a = (k / CHEGADA.pontosPorAnel) * Math.PI * 2 + r / 1000; // gira um pouco a cada anel
      lista.push({ x: Math.round(cx + Math.cos(a) * r), z: Math.round(cz + Math.sin(a) * r) });
    }
  return lista;
}

function escuro(j: Player): void {
  try {
    j.camera.fade({ fadeTime: { fadeInTime: 0, holdTime: 1.2, fadeOutTime: 0.3 }, fadeColor: { red: 0, green: 0.05, blue: 0.02 } });
  } catch {
    // sem câmera (versão antiga)
  }
}

function terminar(j: Player, dim: Dimension, x: number, z: number, achou: boolean): void {
  const pe = lugarDePe(dim, x, z) ?? { x, y: (chaoEm(dim, x, z)?.y ?? 70) + 1, z };
  j.teleport({ x: pe.x + 0.5, y: pe.y, z: pe.z + 0.5 }, { dimension: dim });
  j.setSpawnPoint({ dimension: dim, ...pe });
  for (const { item, quantidade } of KIT) dar(j, item, quantidade);
  j.setDynamicProperty(PROPS.chegou, true);
  j.onScreenDisplay.setTitle({ translate: achou ? "am.chegada.titulo" : "am.chegada.sem_selva_titulo" }, {
    subtitle: { translate: achou ? "am.chegada.sub" : "am.chegada.sem_selva_sub" }, fadeInDuration: 10, stayDuration: 80, fadeOutDuration: 20,
  });
  j.sendMessage({ translate: "am.chegada.diario" });
  system.runTimeout(() => {
    if (!j.isValid) return;
    try {
      construirComunidade(j);
    } catch (e) {
      console.warn(`[Amazônia] comunidade: ${e}`);
    }
  }, 100);
}

export function chegar(j: Player): void {
  const dim = world.getDimension("minecraft:overworld");
  const inicio = { x: Math.floor(j.location.x), z: Math.floor(j.location.z) };
  for (const [dx, dz] of [[0, 0], [16, 0], [-16, 0], [0, 16], [0, -16], ...EM_VOLTA])
    if (serve(dim, inicio.x + dx, inicio.z + dz)) return terminar(j, dim, inicio.x + dx, inicio.z + dz, true);
  const lista = pontos(inicio.x, inicio.z);
  let i = 0, espera = 0;
  const ir = () => {
    const p = lista[i];
    j.teleport({ x: p.x + 0.5, y: CHEGADA.alturaEspera, z: p.z + 0.5 }, { dimension: dim });
    j.addEffect("resistance", 100, { amplifier: 4, showParticles: false });
    j.addEffect("slow_falling", 100, { amplifier: 0, showParticles: false });
  };
  j.onScreenDisplay.setTitle({ translate: "am.chegada.subindo" }, { subtitle: { translate: "am.chegada.procurando" }, fadeInDuration: 0, stayDuration: 100000, fadeOutDuration: 10 });
  ir();
  const id = system.runInterval(() => {
    if (!j.isValid) return system.clearRun(id);
    escuro(j);
    const p = lista[i];
    let carregado = false;
    try {
      carregado = dim.isChunkLoaded({ x: p.x, y: 0, z: p.z });
    } catch {
      carregado = false;
    }
    if (!carregado && ++espera < 8) return ir(); // até ~4 s por ponto
    espera = 0;
    // 1.0.2: olha o ponto e mais 8 em volta (a 48 blocos), que já estão carregados: acha a selva com menos paradas.
    if (carregado)
      for (const [dx, dz] of EM_VOLTA) {
        const x = p.x + dx, z = p.z + dz;
        if (serve(dim, x, z)) {
          system.clearRun(id);
          return terminar(j, dim, x, z, true);
        }
      }
    if (++i >= lista.length) {
      system.clearRun(id);
      return terminar(j, dim, inicio.x, inicio.z, false);
    }
    ir();
  }, 10);
}

export function registrarChegada(): void {
  world.afterEvents.playerSpawn.subscribe(({ player, initialSpawn }) => {
    if (!initialSpawn || player.getDynamicProperty(PROPS.chegou)) return;
    system.runTimeout(() => player.isValid && chegar(player), 40);
  });
}
