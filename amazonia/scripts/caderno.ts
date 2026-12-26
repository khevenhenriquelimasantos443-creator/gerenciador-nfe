import { Player, system, world } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { PROPS } from "./config.js";
import { progredir } from "./missoes.js";

/*
 * Caderno de Campo: o álbum dos bichos da mata, dentro do Diário. Cada bicho entra na primeira vez que o jogador chega
 * perto dele, com o que ele é na vida real e para que serve no jogo. Os que faltam mostram só onde procurar.
 */
export const BICHOS = ["arara", "tucano", "galo_da_serra", "gaviao_real", "macaco", "preguica", "tamandua", "capivara", "onca", "sapo", "vagalume", "sucuri", "jacare", "ariranha", "boto", "piranha", "tambaqui", "pirarucu", "poraque", "peixe_boi", "tartaruga", "arraia", "cutia", "anta", "surucucu", "uirapuru"] as const;
type Bicho = (typeof BICHOS)[number];

export function anotados(j: Player): string[] {
  try {
    return JSON.parse((j.getDynamicProperty(PROPS.caderno) as string | undefined) ?? "[]") as string[];
  } catch {
    return [];
  }
}

function anotar(j: Player): void {
  const l = anotados(j);
  if (l.length >= BICHOS.length) return;
  const antes = l.length;
  for (const e of j.dimension.getEntities({ families: ["am_bicho"], location: j.location, maxDistance: 12 })) {
    const b = e.typeId.slice(3) as Bicho;
    if (!BICHOS.includes(b) || l.includes(b)) continue;
    l.push(b);
    j.sendMessage({ translate: "am.caderno.novo", with: { rawtext: [{ translate: `entity.am:${b}.name` }] } });
  }
  if (l.length === antes) return;
  j.setDynamicProperty(PROPS.caderno, JSON.stringify(l));
  j.playSound("item.book.page_turn");
  if (l.length >= BICHOS.length) progredir(j, "evento", "caderno", 1);
}

export function abrirCaderno(j: Player): void {
  const l = anotados(j);
  const f = new ActionFormData().title({ translate: "am.diario.caderno" }).body({ translate: "am.caderno.lista", with: [String(l.length), String(BICHOS.length), "\n"] });
  for (const b of BICHOS) f.button(l.includes(b) ? { translate: `entity.am:${b}.name` } : { text: "???" });
  f.show(j)
    .then((r) => {
      if (r.canceled || r.selection === undefined) return;
      const b = BICHOS[r.selection], sabe = l.includes(b);
      return new ActionFormData()
        .title(sabe ? { translate: `entity.am:${b}.name` } : { text: "???" })
        .body({ translate: sabe ? `am.caderno.${b}` : `am.caderno.${b}.pista`, with: ["\n"] })
        .button({ translate: "am.historia.voltar" })
        .show(j)
        .then((x) => {
          if (!x.canceled) abrirCaderno(j);
        });
    })
    .catch(() => undefined);
}

export function registrarCaderno(): void {
  system.runInterval(() => {
    for (const j of world.getPlayers()) anotar(j);
  }, 60);
}
