import { Block, Entity, ItemStack, Player, system, world } from "@minecraft/server";
import { FAUNA, MATA7, SUPERFICIE } from "./config.js";
import { ehNoite, mudarIra, naSelva } from "./curupira.js";
import { vez } from "./historias.js";
import { tirarUm } from "./inventario.js";
import { chaoPerto, podeVir, titulo } from "./lendas.js";
import { progredir } from "./missoes.js";
import { darPanema, darSorte } from "./sorte.js";

/*
 * Pacote 7: os bichos novos.
 * - Cutia: enterra as castanhas que ganha e esquece algumas. É assim que nasce castanheira na mata de verdade.
 * - Anta: a jardineira da floresta. Com uma fruta, deixa montar por 2 minutos; de vez em quando larga uma muda pelo caminho.
 * - Uirapuru: quando canta, a mata cala para ouvir. Chegue devagar, agachado: quem escuta por uns segundos ganha sorte.
 * - Surucucu: só dá o bote em quem chega perto. As botas seguram (seringal.ts).
 */
const agora = () => world.getAbsoluteTime();
const DESCANSO = "am:descanso";
const descansando = (e: Entity): boolean => ((e.getDynamicProperty(DESCANSO) as number | undefined) ?? 0) > agora();
function enfeite(e: Entity, id: string, dy = 1): void {
  try {
    e.dimension.spawnParticle(id, { x: e.location.x, y: e.location.y + dy, z: e.location.z });
  } catch {
    // enfeite
  }
}

const TERRA = /grass_block|:dirt$|podzol|dirt_with_roots|coarse_dirt|:mud$|terra_preta/;
function cutia(j: Player, e: Entity): void {
  if (descansando(e)) return j.sendMessage({ translate: "am.cutia.cheia" });
  if (!tirarUm(j, ["am:castanha"])) return j.sendMessage({ translate: "am.cutia.dica" });
  e.setDynamicProperty(DESCANSO, agora() + FAUNA.descansoTucano);
  enfeite(e, "minecraft:heart_particle");
  j.playSound("mob.rabbit.idle", { pitch: 0.7 });
  j.sendMessage({ translate: "am.cutia.levou" });
  // Corre um pouco e enterra onde estiver; sem chão bom, tenta de novo até cinco vezes.
  let n = 0;
  const id = system.runInterval(() => {
    if (!e.isValid || ++n > 5) return system.clearRun(id);
    let b: Block | undefined;
    try {
      b = e.dimension.getBlock(e.location);
    } catch {
      return;
    }
    if (!b?.isAir || !TERRA.test(b.below()?.typeId ?? "")) return;
    system.clearRun(id);
    b.setType("am:muda_castanheira");
    e.dimension.playSound("dig.grass", e.location);
    enfeite(e, "minecraft:villager_happy", 0.5);
    if (!j.isValid) return;
    mudarIra(j, -FAUNA.calmaIra);
    j.sendMessage({ translate: "am.cutia.enterrou" });
    progredir(j, "evento", "cutia", 1);
  }, FAUNA.digestao);
}

function anta(j: Player, e: Entity): void {
  if (!tirarUm(j, FAUNA.ceva)) return j.sendMessage({ translate: "am.anta.dica" });
  e.triggerEvent("am:amansar");
  enfeite(e, "minecraft:heart_particle", 1.6);
  j.playSound("mob.horse.eat", { pitch: 0.8 });
  j.sendMessage({ translate: "am.anta.amiga" });
}
const MUDAS = ["am:muda_acai", "am:muda_cupuacu", "am:muda_castanheira", "am:muda_seringueira", "am:pe_guarana"];
function passeio(j: Player): void {
  const m = j.getComponent("minecraft:riding")?.entityRidingOn;
  if (m?.typeId !== "am:anta") return;
  progredir(j, "evento", "anta", 1);
  if (descansando(m) || Math.random() > MATA7.chanceMuda) return;
  m.setDynamicProperty(DESCANSO, agora() + MATA7.descansoAnta);
  m.dimension.spawnItem(new ItemStack(MUDAS[Math.floor(Math.random() * MUDAS.length)], 1), m.location);
  j.onScreenDisplay.setActionBar({ translate: "am.anta.muda" });
}

// ---------------------------------------------------------------- uirapuru
const ouvindo = new Map<string, number>(); // jogador -> conferências seguidas quieto, perto dele
const nasceu = new Map<string, number>(); // uirapuru -> tick em que chegou
function tentarUirapuru(j: Player): void {
  if (ehNoite() || Math.random() > vez(j, "uirapuru", MATA7.chanceUirapuru) || j.dimension.getEntities({ type: "am:uirapuru", location: j.location, maxDistance: 96 }).length) return;
  const p = chaoPerto(j, 14);
  if (!p || !podeVir("uirapuru", j, MATA7.intervaloUirapuru)) return;
  j.dimension.spawnEntity("am:uirapuru", { x: p.x, y: p.y + 1, z: p.z });
  titulo(j, "uirapuru");
}
function voarEmbora(e: Entity): void {
  enfeite(e, "minecraft:villager_happy", 0.5);
  nasceu.delete(e.id);
  e.remove();
}
function cantar(e: Entity): void {
  const t = system.currentTick;
  if (!nasceu.has(e.id)) nasceu.set(e.id, t);
  const idade = t - nasceu.get(e.id)!;
  if (idade > MATA7.duracaoUirapuru || ehNoite()) return voarEmbora(e);
  const perto = e.dimension.getPlayers({ location: e.location, maxDistance: 32 });
  if (!perto.length) return;
  if (idade % 200 < 20) {
    e.dimension.playSound("am.uirapuru", e.location, { volume: 1 });
    enfeite(e, "minecraft:note_particle", 0.8);
    // A mata cala: os bichos em volta param para ouvir.
    for (const b of e.dimension.getEntities({ families: ["am_bicho"], location: e.location, maxDistance: 20 })) if (b.id !== e.id) b.addEffect("slowness", 120, { amplifier: 6, showParticles: false });
  }
  for (const j of perto) {
    const d = Math.hypot(j.location.x - e.location.x, j.location.y - e.location.y, j.location.z - e.location.z);
    if (d < 9 && j.isSprinting) {
      j.sendMessage({ translate: "am.uirapuru.fugiu" });
      return voarEmbora(e);
    }
    if (d > 10 || !j.isSneaking) {
      ouvindo.delete(j.id);
      if (d <= 20) j.onScreenDisplay.setActionBar({ translate: "am.uirapuru.dica" });
      continue;
    }
    const n = (ouvindo.get(j.id) ?? 0) + 1;
    ouvindo.set(j.id, n);
    j.onScreenDisplay.setActionBar({ text: "§e♪ ".repeat(Math.min(n, MATA7.ouvir)) });
    if (n < MATA7.ouvir) continue;
    ouvindo.delete(j.id);
    darSorte(j, MATA7.sorte);
    mudarIra(j, -MATA7.calma, false);
    j.addEffect("regeneration", 200, { amplifier: 0 });
    j.playSound("random.orb", { pitch: 0.7 });
    j.sendMessage({ translate: "am.uirapuru.ouviu" });
    progredir(j, "evento", "uirapuru", 1);
    return voarEmbora(e);
  }
}

export function registrarMata7(): void {
  world.afterEvents.dataDrivenEntityTrigger.subscribe(
    ({ entity: e }) => {
      if (!e.isValid || (e.typeId !== "am:cutia" && e.typeId !== "am:anta")) return;
      const j = e.dimension.getPlayers({ location: e.location, maxDistance: 8, closest: 1 })[0];
      if (j) (e.typeId === "am:cutia" ? cutia : anta)(j, e);
    },
    { eventTypes: ["am:toque"] },
  );
  world.afterEvents.entityDie.subscribe(({ deadEntity: e, damageSource }) => {
    if (e.typeId === "am:uirapuru" && damageSource.damagingEntity instanceof Player) darPanema(damageSource.damagingEntity, true);
  });
  system.runInterval(() => {
    for (const j of world.getPlayers()) if (naSelva(j)) tentarUirapuru(j);
  }, 600);
  system.runInterval(() => {
    for (const j of world.getPlayers()) passeio(j);
  }, 60);
  system.runInterval(() => {
    for (const e of world.getDimension(SUPERFICIE).getEntities({ type: "am:uirapuru" })) cantar(e);
  }, 20);
}
