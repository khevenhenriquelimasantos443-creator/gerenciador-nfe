import { BlockCustomComponent, Dimension, Entity, ItemStack, Player, Vector3, system, world } from "@minecraft/server";
import { FAUNA, PROPS, SERRA } from "./config.js";
import { BICHOS } from "./caderno.js";
import { estaChovendo } from "./clima.js";
import { ehNoite, mudarIra, naSelva } from "./curupira.js";
import { contar, dar, naMao, tirarUm } from "./inventario.js";
import { aguaPerto, chaoPerto } from "./lendas.js";
import { atual, progredir } from "./missoes.js";
import { darSorte } from "./sorte.js";

/*
 * Pacote 4 (1.4.0): os bichos que faltavam e o que cada um faz.
 * - Tucano: come uma fruta e, pouco depois, solta a muda dela (na vida real, é ele quem espalha o açaí pela mata).
 * - Tamanduá: gosta de cupim. Manso; quem bate leva o abraço.
 * - Ariranha: ganhou peixe, acompanha: por 5 minutos jacaré, piranha e poraquê não atacam, e às vezes ela traz um peixe.
 * - Jacaré-açu: caça na água; à noite, os olhos brilham vermelhos. Dentes viram o colar (força e resistência na água).
 * - Sapo: o veneno da pele vai na ponta dos dardos, sem machucar o sapo. Pegar com a mão envenena.
 * - Zarabatana: o dardo envenenado paralisa o bicho por uns segundos (nas lendas, só deixa lento).
 * - Vaga-lumes: aparecem à noite; com um frasco de vidro, viram lampião.
 * - Tambaqui: vem comer fruta jogada na água (a ceva).
 * - Galo-da-serra (1.5.0): ganhou fruta, dança e dá sorte por 5 minutos.
 * - Gavião-real (1.5.0): ganhou carne crua, deixa penas (do manto). De longe, sem machucar.
 * - Cupinzeiro: aceso, a fumaça espanta mosquito.
 */
const SUP = "minecraft:overworld";
const DESCANSO = "am:descanso"; // no bicho: tempo do mundo em que ele aceita de novo
export const ESCOLTA = "am_escolta"; // etiqueta do jogador, lida pelo filtro has_tag dos bichos da água

const agora = () => world.getAbsoluteTime();
const descansando = (e: Entity): boolean => ((e.getDynamicProperty(DESCANSO) as number | undefined) ?? 0) > agora();
export const temEscolta = (j: Player): boolean => ((j.getDynamicProperty(PROPS.escolta) as number | undefined) ?? 0) > agora();

function enfeite(dim: Dimension, id: string, p: Vector3, n = 1, espalha = 0): void {
  const r = () => (Math.random() - 0.5) * espalha;
  for (let i = 0; i < n; i++)
    try {
      dim.spawnParticle(id, { x: p.x + r(), y: p.y + r(), z: p.z + r() });
    } catch {
      // fora do carregado
    }
}
const gostou = (e: Entity) => enfeite(e.dimension, "minecraft:heart_particle", { x: e.location.x, y: e.location.y + 1, z: e.location.z });

// ---------------------------------------------------------------- tocar nos bichos
function tucano(j: Player, e: Entity): void {
  if (descansando(e)) return j.sendMessage({ translate: "am.tucano.cheio" });
  const fruta = tirarUm(j, Object.keys(FAUNA.sementes));
  if (!fruta) return j.sendMessage({ translate: "am.tucano.dica" });
  e.setDynamicProperty(DESCANSO, agora() + FAUNA.descansoTucano);
  gostou(e);
  j.playSound("mob.parrot.eat");
  j.sendMessage({ translate: "am.tucano.comeu" });
  system.runTimeout(() => {
    if (!e.isValid) return;
    e.dimension.spawnItem(new ItemStack(FAUNA.sementes[fruta], 1), e.location);
    enfeite(e.dimension, "minecraft:villager_happy", e.location, 5, 1);
    if (!j.isValid) return;
    mudarIra(j, -FAUNA.calmaIra);
    j.sendMessage({ translate: "am.tucano.semente" });
    progredir(j, "evento", "semente", 1);
  }, FAUNA.digestao);
}

function tamandua(j: Player, e: Entity): void {
  if (!tirarUm(j, ["am:cupim"])) return j.sendMessage({ translate: "am.tamandua.dica" });
  gostou(e);
  if (!descansando(e)) {
    e.setDynamicProperty(DESCANSO, agora() + FAUNA.descansoTucano);
    mudarIra(j, -FAUNA.calmaIra);
    j.sendMessage({ translate: "am.tamandua.comeu" });
  }
  progredir(j, "evento", "tamandua", 1);
}

function ariranha(j: Player, e: Entity): void {
  if (!tirarUm(j, FAUNA.peixes)) return j.sendMessage({ translate: "am.ariranha.dica" });
  gostou(e);
  j.playSound("mob.dolphin.eat");
  const nova = !temEscolta(j);
  j.setDynamicProperty(PROPS.escolta, agora() + FAUNA.escolta);
  j.addTag(ESCOLTA);
  if (nova) {
    mudarIra(j, -FAUNA.calmaIra);
    j.sendMessage({ translate: "am.ariranha.escolta" });
  }
  progredir(j, "evento", "escolta", 1);
}

function sapo(j: Player, e: Entity): void {
  const n = Math.min(FAUNA.dardosPorSapo, contar(j, "am:dardo"));
  if (n === 0) {
    j.addEffect("poison", 80, { amplifier: 0 });
    return j.sendMessage({ translate: "am.sapo.mao" });
  }
  if (descansando(e)) return j.sendMessage({ translate: "am.sapo.seco" });
  for (let i = 0; i < n; i++) tirarUm(j, ["am:dardo"]);
  dar(j, "am:dardo_veneno", n);
  e.setDynamicProperty(DESCANSO, agora() + FAUNA.descansoSapo);
  j.playSound("mob.frog.ambient", { pitch: 1.6 });
  j.sendMessage({ translate: "am.sapo.veneno", with: [String(n)] });
}

function galo(j: Player, e: Entity): void {
  if (descansando(e)) return j.sendMessage({ translate: "am.galo.cansado" });
  if (!tirarUm(j, FAUNA.ceva)) return j.sendMessage({ translate: "am.galo.dica" });
  e.setDynamicProperty(DESCANSO, agora() + FAUNA.descansoTucano);
  // A dança: roda e pula por 4 segundos.
  let n = 0;
  const id = system.runInterval(() => {
    if (!e.isValid || ++n > 20) return system.clearRun(id);
    e.setRotation({ x: 0, y: (n * 45) % 360 });
    if (n % 4 === 1) e.applyImpulse({ x: 0, y: 0.25, z: 0 });
    if (n % 5 === 1) enfeite(e.dimension, "minecraft:note_particle", { x: e.location.x, y: e.location.y + 1.2, z: e.location.z }, 2, 0.8);
  }, 4);
  gostou(e);
  j.playSound("mob.parrot.idle", { pitch: 0.7 });
  mudarIra(j, -FAUNA.calmaIra);
  j.sendMessage({ translate: darSorte(j, SERRA.sorteDanca) ? "am.galo.dancou" : "am.galo.panema" });
  progredir(j, "evento", "danca", 1);
}

function gaviao(j: Player, e: Entity): void {
  if (descansando(e)) return j.sendMessage({ translate: "am.gaviao.cheio" });
  if (!tirarUm(j, SERRA.carnes)) return j.sendMessage({ translate: "am.gaviao.dica" });
  e.setDynamicProperty(DESCANSO, agora() + SERRA.descansoGaviao);
  gostou(e);
  dar(j, "am:pena_gaviao", SERRA.penas);
  j.playSound("mob.parrot.eat", { pitch: 0.6 });
  mudarIra(j, -FAUNA.calmaIra);
  j.sendMessage({ translate: "am.gaviao.pena" });
}

function vagalume(j: Player, e: Entity): void {
  if (!tirarUm(j, ["minecraft:glass_bottle"])) return j.sendMessage({ translate: "am.vagalume.dica" });
  e.remove();
  dar(j, "am:pote_vagalume", 1);
  j.playSound("random.pop", { pitch: 1.4 });
}

// ---------------------------------------------------------------- cupinzeiro
export const cupinzeiro: BlockCustomComponent = {
  onPlayerInteract({ block, player }) {
    if (!player || block.typeId !== "am:cupinzeiro") return;
    if (contar(player, "minecraft:flint_and_steel") === 0 && contar(player, "am:brasa_boitata") === 0 && !tirarUm(player, ["minecraft:torch"])) return player.sendMessage({ translate: "am.cupinzeiro.dica" });
    block.setType("am:cupinzeiro_fumaca");
    player.playSound("fire.ignite");
    player.sendMessage({ translate: "am.cupinzeiro.aceso" });
    progredir(player, "evento", "fumaca", 1);
  },
  onTick({ block }) {
    const p = block.center();
    enfeite(block.dimension, "minecraft:campfire_smoke_particle", { x: p.x, y: p.y + 0.6, z: p.z });
    if (Math.random() > FAUNA.chanceApagar) return;
    const n = (block.permutation.getState("am:resta" as never) as unknown as number | undefined) ?? 0;
    if (n >= 9) block.setType("am:cupinzeiro");
    else block.setPermutation(block.permutation.withState("am:resta" as never, (n + 1) as never));
  },
};

// ---------------------------------------------------------------- zarabatana
function paralisar(alvo: Entity, j: Player | undefined): void {
  if (!alvo.isValid || alvo instanceof Player) return;
  const lenda = alvo.matches({ families: ["lenda"] });
  try {
    alvo.addEffect("slowness", lenda ? 60 : FAUNA.paralisia, { amplifier: lenda ? 1 : 9 });
    if (!lenda) alvo.addEffect("weakness", FAUNA.paralisia, { amplifier: 9 });
  } catch {
    return; // morreu com o dardo
  }
  const p = alvo.location;
  enfeite(alvo.dimension, "minecraft:villager_happy", { x: p.x, y: p.y + 1, z: p.z }, 4, 1);
  if (!j) return;
  j.onScreenDisplay.setActionBar({ translate: lenda ? "am.dardo.lenda" : "am.dardo.dormiu" });
  if (!lenda) progredir(j, "evento", "paralisar", 1);
}

// ---------------------------------------------------------------- de tempos em tempos
const vistas = new Set<string>(); // frutas que já estavam na água na conferência anterior
/** Fruta boiando chama tambaqui: um por fruta, até 3. */
function ceva(j: Player): void {
  for (const e of j.dimension.getEntities({ type: "minecraft:item", location: j.location, maxDistance: 14 })) {
    if (!e.isInWater) continue;
    const s = e.getComponent("minecraft:item")?.itemStack;
    if (!s || !FAUNA.ceva.includes(s.typeId)) continue;
    if (!vistas.has(e.id)) {
      vistas.add(e.id); // espera a próxima conferência, para dar tempo de o jogador ver
      continue;
    }
    vistas.delete(e.id);
    if (j.dimension.getEntities({ type: "am:tambaqui", location: j.location, maxDistance: 24 }).length >= 4) continue;
    const p = e.location;
    e.remove();
    for (let i = 0; i < Math.min(3, s.amount); i++) j.dimension.spawnEntity("am:tambaqui", { x: p.x, y: p.y - 0.4, z: p.z });
    enfeite(j.dimension, "minecraft:water_splash_particle", p, 8, 1.5);
    j.playSound("random.splash");
    j.onScreenDisplay.setActionBar({ translate: "am.ceva.veio" });
  }
  if (vistas.size > 64) vistas.clear();
}

/** Bicho que a missão atual pede e não está por perto: aparece um, sem depender só do nascimento natural do jogo. */
const DA_MISSAO: Readonly<Record<string, string>> = { semente: "tucano", tamandua: "tamandua", ariranha: "ariranha", sapo: "sapo", colar_jacare: "jacare", tambaqui: "tambaqui", vagalume: "vagalume", pena: "arara", peixe_boi: "peixe_boi", cutia: "cutia", anta: "anta", botas: "surucucu" };
const DA_AGUA = new Set(["boto", "piranha", "pirarucu", "poraque", "tambaqui", "ariranha", "jacare", "peixe_boi", "tartaruga", "arraia"]);
function trazer(j: Player): void {
  const m = atual(j);
  if (!m) return;
  const bicho = m.objetivo.tipo === "avistar" ? m.objetivo.bicho.slice(3) : DA_MISSAO[m.id];
  if (!bicho || !(BICHOS as readonly string[]).includes(bicho) || Math.random() > FAUNA.chanceTrazer) return;
  if (bicho === "vagalume") return enxame(j, 1); // só de noite
  if (j.dimension.getEntities({ type: `am:${bicho}`, location: j.location, maxDistance: 48 }).length) return;
  const p = DA_AGUA.has(bicho) ? aguaPerto(j) : chaoPerto(j, 20);
  if (p) j.dimension.spawnEntity(`am:${bicho}`, p);
}

function enxame(j: Player, chance: number): void {
  if (!ehNoite() || estaChovendo() || Math.random() > chance) return;
  if (j.dimension.getEntities({ type: "am:vagalume", location: j.location, maxDistance: 40 }).length >= FAUNA.enxames) return;
  const p = chaoPerto(j, 8 + Math.random() * 8);
  if (p) j.dimension.spawnEntity("am:vagalume", { x: p.x, y: p.y + 0.8, z: p.z });
}

function presente(j: Player): void {
  if (!temEscolta(j) || Math.random() > FAUNA.chancePresente) return;
  if (!j.dimension.getEntities({ type: "am:ariranha", location: j.location, maxDistance: 24 }).length) return;
  dar(j, Math.random() < 0.6 ? "am:tambaqui" : "am:piranha", 1);
  j.playSound("mob.dolphin.play", { pitch: 1.4 });
  j.sendMessage({ translate: "am.ariranha.peixe" });
}

function noRio(j: Player): boolean {
  return j.isInWater || !!j.getComponent("minecraft:riding");
}

export function registrarFauna(): void {
  // O toque chega pelo evento que o próprio bicho dispara (minecraft:interact); quem tocou é o jogador mais perto.
  const TOQUE: Readonly<Record<string, (j: Player, e: Entity) => void>> = { "am:tucano": tucano, "am:tamandua": tamandua, "am:ariranha": ariranha, "am:sapo": sapo, "am:vagalume": vagalume, "am:galo_da_serra": galo, "am:gaviao_real": gaviao };
  world.afterEvents.dataDrivenEntityTrigger.subscribe(
    ({ entity: e }) => {
      const j = e.isValid ? e.dimension.getPlayers({ location: e.location, maxDistance: 8, closest: 1 })[0] : undefined;
      if (j) TOQUE[e.typeId]?.(j, e);
    },
    { eventTypes: ["am:toque"] },
  );
  world.afterEvents.entityHitEntity.subscribe(({ damagingEntity: j, hitEntity: e }) => {
    if (!(j instanceof Player)) return;
    if (e.typeId === "am:ariranha" && temEscolta(j)) {
      j.setDynamicProperty(PROPS.escolta, undefined);
      j.removeTag(ESCOLTA);
      j.sendMessage({ translate: "am.ariranha.brava" });
    } else if (e.typeId === "am:sapo" && !naMao(j)) {
      j.addEffect("poison", 80, { amplifier: 0 });
      j.sendMessage({ translate: "am.sapo.mao" });
    }
  });
  world.afterEvents.projectileHitEntity.subscribe((ev) => {
    if (ev.projectile?.typeId !== "am:dardo_veneno_voador") return;
    const alvo = ev.getEntityHit().entity;
    if (alvo) paralisar(alvo, ev.source instanceof Player ? ev.source : undefined);
  });
  world.afterEvents.playerBreakBlock.subscribe(({ player: j, brokenBlockPermutation: b }) => {
    if (b.type.id !== "am:cupinzeiro" || Math.random() > FAUNA.chanceMordida) return;
    j.applyDamage(1);
    j.sendMessage({ translate: "am.cupinzeiro.mordida" });
  });
  system.runInterval(() => {
    for (const j of world.getPlayers()) {
      if (j.dimension.id !== SUP) continue;
      presente(j);
      if (!naSelva(j)) continue;
      trazer(j);
      enxame(j, FAUNA.chanceEnxame);
    }
  }, 600);
  system.runInterval(() => {
    const dim = world.getDimension(SUP), noite = ehNoite();
    for (const j of world.getPlayers()) {
      const tem = temEscolta(j);
      if (!tem && j.hasTag(ESCOLTA)) {
        j.removeTag(ESCOLTA);
        j.sendMessage({ translate: "am.ariranha.fim" });
      }
      if (j.dimension.id !== SUP) continue;
      if (noRio(j) && contar(j, "am:colar_jacare") > 0) {
        j.addEffect("resistance", 60, { amplifier: 0, showParticles: false });
        j.addEffect("strength", 60, { amplifier: 0, showParticles: false });
      }
      ceva(j);
      // À noite, os olhos do jacaré denunciam onde ele está.
      if (noite)
        for (const e of dim.getEntities({ type: "am:jacare", location: j.location, maxDistance: 32 })) {
          const v = e.getViewDirection(), l = Math.hypot(v.x, v.z) || 1, dx = v.x / l, dz = v.z / l;
          for (const s of [-0.16, 0.16]) enfeite(dim, "minecraft:redstone_ore_dust_particle", { x: e.location.x + dx * 0.95 - dz * s, y: e.location.y + 0.78, z: e.location.z + dz * 0.95 + dx * s });
        }
    }
    for (const e of dim.getEntities({ type: "am:vagalume" })) {
      if (noite) enfeite(dim, "minecraft:firefly_particle", { x: e.location.x, y: e.location.y + 0.7, z: e.location.z }, 2, 2);
      else e.remove(); // dormem de dia
    }
  }, 40);
}
