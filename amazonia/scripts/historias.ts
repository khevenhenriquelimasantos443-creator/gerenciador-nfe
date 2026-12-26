import { Player, system, world } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { PROPS, VEZ_DA_MISSAO } from "./config.js";
import { atual, progredir } from "./missoes.js";

/*
 * Histórias da Mata: um livro dentro do Diário. Cada lenda abre a sua página na primeira vez que o jogador chega perto dela;
 * a página conta a história e como lidar com ela. As que faltam mostram só uma pista.
 */
const HISTORIAS = ["curupira", "iara", "boto", "saci", "cobra", "matinta", "boitata", "anhanga", "naia", "icamiabas", "capelobo", "norato", "encante", "ipupiara", "mae_seringueira", "onca_boi", "uirapuru", "mapinguari"] as const;
type Historia = (typeof HISTORIAS)[number];
const DE_QUEM: Readonly<Record<string, Historia>> = {
  "am:curupira": "curupira", "am:iara": "iara", "am:boto_encantado": "boto", "am:saci": "saci", "am:cobra_grande": "cobra",
  "am:matinta_ave": "matinta", "am:matinta": "matinta", "am:boitata": "boitata", "am:anhanga": "anhanga", "am:mapinguari": "mapinguari", "am:capelobo": "capelobo", "am:norato": "norato", "am:honorato": "norato", "am:ipupiara": "ipupiara",
  "am:mae_seringueira": "mae_seringueira", "am:onca_boi": "onca_boi", "am:uirapuru": "uirapuru",
};

function lidas(j: Player): string[] {
  try {
    return JSON.parse((j.getDynamicProperty(PROPS.historias) as string | undefined) ?? "[]") as string[];
  } catch {
    return [];
  }
}
export function descobrir(j: Player, h: Historia): void {
  const l = lidas(j);
  if (l.includes(h)) return;
  l.push(h);
  j.setDynamicProperty(PROPS.historias, JSON.stringify(l));
  j.sendMessage({ translate: "am.historia.nova", with: { rawtext: [{ translate: `am.historia.${h}` }] } });
  if (HISTORIAS.every((x) => l.includes(x))) progredir(j, "evento", "historias", 1);
}

/** Chance de uma lenda aparecer: maior quando a missão atual é encontrá-la. */
export const vez = (j: Player, missao: string, chance: number): number => (atual(j)?.id === missao ? chance * VEZ_DA_MISSAO : chance);

export function abrirHistorias(j: Player): void {
  const l = lidas(j);
  const f = new ActionFormData().title({ translate: "am.diario.historias" }).body({ translate: "am.historia.lista", with: [String(l.length), String(HISTORIAS.length), "\n"] });
  for (const h of HISTORIAS) f.button(l.includes(h) ? { translate: `am.historia.${h}` } : { text: "???" });
  f.show(j)
    .then((r) => {
      if (r.canceled || r.selection === undefined) return;
      const h = HISTORIAS[r.selection], sabe = l.includes(h);
      return new ActionFormData()
        .title(sabe ? { translate: `am.historia.${h}` } : { text: "???" })
        .body({ translate: sabe ? `am.historia.${h}.texto` : `am.historia.${h}.pista`, with: ["\n"] })
        .button({ translate: "am.historia.voltar" })
        .show(j)
        .then((x) => {
          if (!x.canceled) abrirHistorias(j);
        });
    })
    .catch(() => undefined);
}

export function registrarHistorias(): void {
  system.runInterval(() => {
    for (const j of world.getPlayers())
      for (const e of j.dimension.getEntities({ families: ["lenda"], location: j.location, maxDistance: 24 })) {
        const h = DE_QUEM[e.typeId];
        if (h) descobrir(j, h);
      }
  }, 60);
}
