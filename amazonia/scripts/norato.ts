import { Entity, Player, system, world } from "@minecraft/server";
import { NORATO, PROPS } from "./config.js";
import { ehNoite, naSelva } from "./curupira.js";
import { vez } from "./historias.js";
import { dar, naMao, tirarUm } from "./inventario.js";
import { aguaPerto, podeVir, titulo } from "./lendas.js";
import { progredir } from "./missoes.js";
import { brilho } from "./rio.js";
import { diasParaLuaCheia } from "./vitoria.js";

/*
 * Cobra Norato (1.6.0): Honorato, filho de gente e da Cobra Grande, preso no corpo de uma cobra clara e mansa. Para quebrar
 * o encanto: leite na boca (balde de leite ou leite de castanha) e um corte de facão na cabeça. Ele vira gente, agradece e
 * dá o Búzio do Encante. À noite, perto do rio da selva; na lua cheia, a chance é três vezes maior.
 */
const SUP = "minecraft:overworld", LEITE = "am:leite";
const livre = (j: Player): boolean => j.getDynamicProperty(PROPS.norato) === true;

function tentar(j: Player): void {
  if (livre(j) || !ehNoite() || !naSelva(j) || Math.random() > vez(j, "norato", NORATO.chance * (diasParaLuaCheia() === 0 ? 3 : 1))) return;
  if (j.dimension.getEntities({ type: "am:norato", location: j.location, maxDistance: 96 }).length) return;
  const p = aguaPerto(j);
  if (!p || !podeVir("norato", j, NORATO.intervalo)) return;
  j.dimension.spawnEntity("am:norato", p);
  titulo(j, "norato");
}

function desencantar(j: Player, cobra: Entity): void {
  const p = cobra.location, dim = cobra.dimension;
  cobra.remove();
  brilho(dim, "minecraft:totem_particle", { x: p.x, y: p.y + 1, z: p.z }, 24, 3);
  brilho(dim, "minecraft:water_splash_particle", p, 12, 3);
  j.playSound("random.totem", { pitch: 0.8, volume: 0.6 });
  dim.spawnEntity("am:honorato", p);
  j.setDynamicProperty(PROPS.norato, true);
  dar(j, "am:buzio", 1);
  j.sendMessage({ translate: "am.norato.livre" });
  progredir(j, "evento", "norato", 1);
}

function conversar(j: Player, e: Entity): void {
  if (e.typeId === "am:honorato") return j.sendMessage({ translate: "am.honorato.fala" });
  if (e.getDynamicProperty(LEITE) !== true) {
    const leite = tirarUm(j, ["am:leite_castanha", "minecraft:milk_bucket"]);
    if (!leite) return j.sendMessage({ translate: "am.norato.dica" });
    dar(j, leite === "minecraft:milk_bucket" ? "minecraft:bucket" : "am:cuia", 1);
    e.setDynamicProperty(LEITE, true);
    brilho(e.dimension, "minecraft:heart_particle", { x: e.location.x, y: e.location.y + 1, z: e.location.z }, 3, 1);
    j.playSound("random.drink");
    return j.sendMessage({ translate: "am.norato.bebeu" });
  }
  const mao = naMao(j)?.typeId;
  if (mao !== "am:facao" && mao !== "am:facao_garra") return j.sendMessage({ translate: "am.norato.facao" });
  desencantar(j, e);
}

export function registrarNorato(): void {
  world.afterEvents.dataDrivenEntityTrigger.subscribe(
    ({ entity: e }) => {
      if (!e.isValid || (e.typeId !== "am:norato" && e.typeId !== "am:honorato")) return;
      const j = e.dimension.getPlayers({ location: e.location, maxDistance: 8, closest: 1 })[0];
      if (j) conversar(j, e);
    },
    { eventTypes: ["am:conversa"] },
  );
  // O corte também vale como golpe: quem deu o leite e bateu com o facão quebra o encanto.
  world.afterEvents.entityHitEntity.subscribe(({ damagingEntity: j, hitEntity: e }) => {
    if (j instanceof Player && e.typeId === "am:norato") conversar(j, e);
  });
  system.runInterval(() => {
    for (const j of world.getPlayers()) if (j.dimension.id === SUP) tentar(j);
    if (ehNoite()) return;
    for (const tipo of ["am:norato", "am:honorato"])
      for (const e of world.getDimension(SUP).getEntities({ type: tipo })) {
        brilho(e.dimension, "minecraft:water_splash_particle", e.location, 8, 2);
        e.remove();
      }
  }, 600);
}
