import { BlockCustomComponent, Player } from "@minecraft/server";
import { CALMA_MASCARA, MASCARAS, PROPS } from "./config.js";
import { dia } from "./clima.js";
import { mudarIra } from "./curupira.js";
import { progredir } from "./missoes.js";

/*
 * Máscaras (1.5.0): o troféu de cada lenda, para pendurar na parede. Quem toca numa máscara recebe a bênção daquela lenda;
 * cada jogador tem uma bênção por dia do jogo, então é preciso escolher.
 */
function abencoadas(j: Player): string[] {
  try {
    return JSON.parse((j.getDynamicProperty(PROPS.mascaras) as string | undefined) ?? "[]") as string[];
  } catch {
    return [];
  }
}

export const mascara: BlockCustomComponent = {
  onPlayerInteract({ block, player: j }) {
    const id = block.typeId, efeitos = MASCARAS[id];
    if (!j || !efeitos) return;
    if (j.getDynamicProperty(PROPS.bencao) === dia()) return j.onScreenDisplay.setActionBar({ translate: "am.mascara.amanha" });
    j.setDynamicProperty(PROPS.bencao, dia());
    for (const [efeito, segundos, forca] of efeitos) j.addEffect(efeito, segundos * 20, { amplifier: forca });
    if (id === "am:mascara_curupira") mudarIra(j, -CALMA_MASCARA);
    const c = block.center();
    for (let i = 0; i < 6; i++)
      try {
        block.dimension.spawnParticle("minecraft:villager_happy", { x: c.x + Math.random() - 0.5, y: c.y + Math.random() - 0.5, z: c.z + Math.random() - 0.5 });
      } catch {
        // enfeite
      }
    j.playSound("random.orb", { pitch: 0.6 });
    j.sendMessage({ translate: `am.${id.slice(3).replace("_", ".")}` });
    progredir(j, "evento", "mascara", 1);
    const l = abencoadas(j);
    if (l.includes(id)) return;
    l.push(id);
    j.setDynamicProperty(PROPS.mascaras, JSON.stringify(l));
    if (l.length === Object.keys(MASCARAS).length) progredir(j, "evento", "mascaras", 1);
  },
};
