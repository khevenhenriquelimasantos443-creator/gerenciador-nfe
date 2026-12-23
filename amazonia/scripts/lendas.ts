import { Dimension, Entity, EntityComponentTypes, ItemStack, Player, Vector3, system, world } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { LENDAS, PROPS } from "./config.js";
import { mudarIra } from "./curupira.js";
import { contar, dar, gastarDaMao, naMao } from "./inventario.js";

/*
 * Fase 5: as lendas.
 * - Iara (noite, perto do rio): o canto puxa o jogador para ela e deixa tonto; o Tampão de Cera protege. Chefe.
 * - Boto Encantado (noite de festa, perto da comunidade): moço de branco. Tirar o chapéu revela o boto; dançar dá
 *   energia. Matar o moço deixa a mata muito brava.
 * - Saci (de dia, na selva, num redemoinho): rouba até 3 itens da mochila (fora da barra) e foge. Use a Garrafa do
 *   Saci perto dele para prendê-lo: devolve tudo e vira o Saci na Garrafa (um pedido: acalma a mata e cura).
 *   Se ele sumir, larga o que roubou onde estava.
 * - Cobra Grande (noite, de barco no rio): chefe; perto do barco, pode virá-lo.
 * Todas somem ao amanhecer (menos o Saci, que some depois de alguns minutos).
 */
const SUPERFICIE = "minecraft:overworld";
const ehNoite = () => {
  const t = world.getTimeOfDay();
  return t >= 13000 && t <= 23000;
};
const perto = (dim: Dimension, tipo: string, p: Vector3, r = 96) => dim.getEntities({ type: tipo, location: p, maxDistance: r });
const naSelva = (j: Player) => {
  try {
    return j.dimension.getBiome(j.location).id.includes("jungle");
  } catch {
    return false;
  }
};
const ehAgua = (id?: string) => id === "minecraft:water" || id === "minecraft:flowing_water";

/** Um ponto de água na superfície a 10–16 blocos do jogador (8 tentativas). */
function aguaPerto(j: Player): Vector3 | undefined {
  for (let k = 0; k < 8; k++) {
    const a = Math.random() * Math.PI * 2, d = 10 + Math.random() * 6;
    const x = Math.floor(j.location.x + Math.cos(a) * d), z = Math.floor(j.location.z + Math.sin(a) * d);
    try {
      const t = j.dimension.getTopmostBlock({ x, z });
      if (t && ehAgua(t.typeId)) return { x: x + 0.5, y: t.y - 0.5, z: z + 0.5 };
    } catch {
      // fora do carregado
    }
  }
  return undefined;
}
function chaoPerto(j: Player, d: number): Vector3 | undefined {
  const a = Math.random() * Math.PI * 2;
  const x = Math.floor(j.location.x + Math.cos(a) * d), z = Math.floor(j.location.z + Math.sin(a) * d);
  try {
    const t = j.dimension.getTopmostBlock({ x, z });
    if (t && !ehAgua(t.typeId)) return { x: x + 0.5, y: t.y + 1, z: z + 0.5 };
  } catch {
    // fora do carregado
  }
  return undefined;
}
const titulo = (j: Player, chave: string) =>
  j.onScreenDisplay.setTitle({ translate: `am.lenda.${chave}` }, { subtitle: { translate: `am.lenda.${chave}.sub` }, fadeInDuration: 5, stayDuration: 60, fadeOutDuration: 20 });

const ultima = new Map<string, number>(); // "lenda:jogador" -> tick
function podeVir(lenda: string, j: Player, intervalo: number): boolean {
  const k = `${lenda}:${j.id}`;
  if (system.currentTick - (ultima.get(k) ?? -1e9) < intervalo) return false;
  ultima.set(k, system.currentTick);
  return true;
}

// ---------------------------------------------------------------- Iara
function tentarIara(j: Player): void {
  if (!ehNoite() || Math.random() > LENDAS.iara.chance || perto(j.dimension, "am:iara", j.location).length) return;
  const p = aguaPerto(j);
  if (!p || !podeVir("iara", j, LENDAS.iara.intervalo)) return;
  j.dimension.spawnEntity("am:iara", p);
  titulo(j, "iara");
}
function cantoDaIara(iara: Entity): void {
  for (const j of iara.dimension.getPlayers({ location: iara.location, maxDistance: LENDAS.iara.alcance })) {
    if (contar(j, "am:tampao_cera") > 0) continue;
    const dx = iara.location.x - j.location.x, dz = iara.location.z - j.location.z, d = Math.hypot(dx, dz) || 1;
    try {
      j.applyKnockback({ x: (dx / d) * LENDAS.iara.puxao, z: (dz / d) * LENDAS.iara.puxao }, 0);
    } catch {
      // sem empurrão nesta versão
    }
    j.addEffect("nausea", 80, { amplifier: 0, showParticles: false });
    j.onScreenDisplay.setActionBar({ translate: "am.iara.canto" });
    if (Math.random() < 0.3) j.playSound("note.chime", { pitch: 0.8 + Math.random() * 0.6, volume: 0.7 });
  }
}

// ---------------------------------------------------------------- Boto Encantado
let festaNaNoite = -1;
function tentarFesta(): void {
  if (!ehNoite()) return;
  const dia = Math.floor(world.getAbsoluteTime() / 24000);
  if (festaNaNoite === dia) return;
  festaNaNoite = dia;
  if (Math.random() > LENDAS.boto.chanceFesta) return;
  const v = world.getDynamicProperty(PROPS.comunidade);
  if (typeof v !== "string" || !v.includes(",")) return;
  const [x, y, z] = v.split(",").map(Number);
  const dim = world.getDimension(SUPERFICIE);
  const ali = dim.getPlayers({ location: { x, y, z }, maxDistance: 96 });
  if (!ali.length || perto(dim, "am:boto_encantado", { x, y, z }).length) return;
  try {
    dim.spawnEntity("am:boto_encantado", { x: x + 0.5, y: y + 1, z: z + 0.5 });
  } catch {
    return; // comunidade fora do carregado
  }
  for (const j of ali) titulo(j, "festa");
}
function conversarComBoto(j: Player, boto: Entity): void {
  new ActionFormData()
    .title({ translate: "entity.am:boto_encantado.name" })
    .body({ translate: "am.boto.fala" })
    .button({ translate: "am.boto.chapeu" })
    .button({ translate: "am.boto.dancar" })
    .button({ translate: "am.boto.sair" })
    .show(j)
    .then((r) => {
      if (r.canceled || !boto.isValid) return;
      if (r.selection === 0) {
        const p = boto.location;
        boto.remove();
        try {
          boto.dimension.spawnEntity("am:boto", p);
        } catch {
          // virou espuma
        }
        dar(j, "am:chapeu_boto", 1);
        j.playSound("random.splash");
        j.sendMessage({ translate: "am.boto.revelado" });
      } else if (r.selection === 1) {
        j.addEffect("speed", 1200, { amplifier: 1 });
        j.addEffect("regeneration", 200, { amplifier: 0 });
        j.sendMessage({ translate: "am.boto.danca" });
      }
    })
    .catch(() => undefined);
}

// ---------------------------------------------------------------- Saci
const ROUBO = "am:roubado"; // na entidade do Saci: JSON [[id, qtd], ...]
const roubado = (s: Entity): Array<[string, number]> => {
  try {
    const v = s.getDynamicProperty(ROUBO);
    return typeof v === "string" ? JSON.parse(v) : [];
  } catch {
    return [];
  }
};
function tentarSaci(j: Player): void {
  if (ehNoite() || !naSelva(j) || Math.random() > LENDAS.saci.chance || perto(j.dimension, "am:saci", j.location).length) return;
  const p = chaoPerto(j, 10);
  if (!p || !podeVir("saci", j, LENDAS.saci.intervalo)) return;
  const s = j.dimension.spawnEntity("am:saci", p);
  s.setDynamicProperty("am:nasceu", system.currentTick);
  titulo(j, "saci");
}
function sumirSaci(s: Entity, devolverPara?: Player): void {
  for (const [id, n] of roubado(s)) {
    if (devolverPara) dar(devolverPara, id, n);
    else
      try {
        s.dimension.spawnItem(new ItemStack(id, n), s.location);
      } catch {
        // item que não existe mais
      }
  }
  s.remove();
}
function travessuraDoSaci(s: Entity): void {
  try {
    s.dimension.spawnParticle("minecraft:basic_smoke_particle", { x: s.location.x, y: s.location.y + 0.3, z: s.location.z });
  } catch {
    // enfeite
  }
  const nasceu = (s.getDynamicProperty("am:nasceu") as number) ?? system.currentTick;
  if (system.currentTick - nasceu > LENDAS.saci.duracao) {
    for (const j of s.dimension.getPlayers({ location: s.location, maxDistance: 32 })) j.sendMessage({ translate: "am.saci.sumiu" });
    return sumirSaci(s);
  }
  const lista = roubado(s);
  if (lista.length >= LENDAS.saci.maxRoubos) return;
  const j = s.dimension.getPlayers({ location: s.location, maxDistance: 32 })[0];
  if (!j || Math.random() > 0.35) return;
  // Chega pertinho do jogador num redemoinho, pega um item da mochila (não da barra) e corre.
  const inv = j.getComponent("minecraft:inventory")?.container;
  if (!inv) return;
  const cheios: number[] = [];
  for (let i = 9; i < inv.size; i++) if (inv.getItem(i)) cheios.push(i);
  if (!cheios.length) return;
  const slot = cheios[Math.floor(Math.random() * cheios.length)];
  const item = inv.getItem(slot)!;
  inv.setItem(slot, undefined);
  lista.push([item.typeId, item.amount]);
  s.setDynamicProperty(ROUBO, JSON.stringify(lista));
  const p = chaoPerto(j, 2);
  if (p) s.teleport(p);
  j.playSound("note.flute", { pitch: 2 });
  j.sendMessage({ translate: "am.saci.roubou", with: [String(item.amount), item.typeId.split(":")[1].replace(/_/g, " ")] });
}

// ---------------------------------------------------------------- Cobra Grande
function tentarCobra(j: Player): void {
  if (!ehNoite() || Math.random() > LENDAS.cobra.chance) return;
  const barco = j.getComponent("minecraft:riding")?.entityRidingOn;
  if (!barco || !barco.typeId.includes("boat") || perto(j.dimension, "am:cobra_grande", j.location).length) return;
  const p = aguaPerto(j);
  if (!p || !podeVir("cobra", j, LENDAS.cobra.intervalo)) return;
  j.dimension.spawnEntity("am:cobra_grande", { ...p, y: p.y - 1 });
  titulo(j, "cobra");
}
function botesDaCobra(c: Entity): void {
  for (const j of c.dimension.getPlayers({ location: c.location, maxDistance: 5 })) {
    const barco = j.getComponent("minecraft:riding")?.entityRidingOn;
    if (!barco || Math.random() > LENDAS.cobra.chanceVirar) continue;
    try {
      barco.getComponent("minecraft:rideable")?.ejectRiders();
      barco.applyImpulse({ x: 0, y: 0.5, z: 0 });
    } catch {
      // barco sumiu
    }
    j.sendMessage({ translate: "am.cobra.virou" });
    j.playSound("random.splash");
  }
}

// ---------------------------------------------------------------- registro
export function registrarLendas(): void {
  world.afterEvents.playerInteractWithEntity.subscribe(({ player, target }) => {
    if (target.typeId === "am:boto_encantado") system.run(() => conversarComBoto(player, target));
  });
  world.afterEvents.entityDie.subscribe(({ deadEntity, damageSource }) => {
    const j = damageSource.damagingEntity;
    if (deadEntity.typeId === "am:saci") {
      for (const [id, n] of roubado(deadEntity))
        try {
          deadEntity.dimension.spawnItem(new ItemStack(id, n), deadEntity.location);
        } catch {
          // item que não existe mais
        }
    }
    if (j instanceof Player && deadEntity.typeId === "am:boto_encantado") {
      mudarIra(j, LENDAS.boto.iraAoMatar);
      j.sendMessage({ translate: "am.boto.morto" });
    }
  });
  world.afterEvents.itemUse.subscribe(({ source: j, itemStack }) => {
    if (itemStack.typeId === "am:garrafa_saci") {
      system.run(() => {
        const s = perto(j.dimension, "am:saci", j.location, LENDAS.saci.alcanceGarrafa)[0];
        if (!s) return j.sendMessage({ translate: "am.saci.longe" });
        gastarDaMao(j);
        sumirSaci(s, j);
        dar(j, "am:saci_garrafa", 1);
        j.playSound("random.pop");
        j.sendMessage({ translate: "am.saci.preso" });
      });
    } else if (itemStack.typeId === "am:saci_garrafa") {
      system.run(() => {
        if (naMao(j)?.typeId !== "am:saci_garrafa") return;
        gastarDaMao(j);
        dar(j, "minecraft:glass_bottle", 1);
        mudarIra(j, -100);
        const vida = j.getComponent(EntityComponentTypes.Health);
        vida?.setCurrentValue(vida.effectiveMax);
        j.playSound("random.levelup");
        j.sendMessage({ translate: "am.saci.pedido" });
      });
    }
  });
  // A cada 30 s: cada lenda tenta aparecer; ao amanhecer, as da noite vão embora.
  system.runInterval(() => {
    tentarFesta();
    const dim = world.getDimension(SUPERFICIE);
    for (const j of world.getPlayers()) {
      if (j.dimension.id !== SUPERFICIE) continue;
      tentarIara(j);
      tentarSaci(j);
      tentarCobra(j);
    }
    if (!ehNoite())
      for (const tipo of ["am:iara", "am:boto_encantado", "am:cobra_grande"])
        for (const e of dim.getEntities({ type: tipo })) {
          if (tipo === "am:boto_encantado")
            try {
              dim.spawnEntity("am:boto", e.location);
            } catch {
              // pulou no rio
            }
          e.remove();
        }
  }, 600);
  // A cada 2 s: canto da Iara, travessuras do Saci, botes da Cobra Grande e os amuletos.
  system.runInterval(() => {
    const dim = world.getDimension(SUPERFICIE);
    for (const i of dim.getEntities({ type: "am:iara" })) cantoDaIara(i);
    for (const s of dim.getEntities({ type: "am:saci" })) travessuraDoSaci(s);
    for (const c of dim.getEntities({ type: "am:cobra_grande" })) botesDaCobra(c);
    for (const j of world.getPlayers()) {
      if (j.isInWater && contar(j, "am:amuleto_rio") > 0) {
        j.addEffect("water_breathing", 100, { amplifier: 0, showParticles: false });
        j.addEffect("night_vision", 300, { amplifier: 0, showParticles: false });
      }
      if (ehNoite() && contar(j, "am:chapeu_boto") > 0) j.addEffect("speed", 60, { amplifier: 0, showParticles: false });
    }
  }, 40);
}
