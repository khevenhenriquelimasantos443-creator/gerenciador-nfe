import { RawMessage } from "@minecraft/server";
import { DADOS_F23, DADOS_F33, DADOS_F35, DADOS_F40, DADOS_F53, DADOS_F57, DADOS_F61, DADOS_F64 } from "../conteudo/gerado.js";
import { rf } from "../util/energia.js";
import { nomeDe, Receita, registrarNoCatalogo } from "./catalogo.js";

/*
 * 1.63.2: receitas que já funcionavam no jogo e não apareciam no Catálogo, lidas das mesmas tabelas que as máquinas usam:
 * Farmer's Delight (Panela de Cozinha, Tábua de Corte, porções, Solo Rico), Immersive Engineering (Forno de Coque,
 * Alto-Forno, Prensa, Triturador, Serraria, Espremedor, Fermentador, Refinaria), Thermal (Insolador, Pirolisador),
 * Grãos do Infinito do Ender IO e os blocos do Chisel.
 */
type Prato = { sai: string; n?: number; ingr: string[][]; tempo: number; recipiente?: string | null };
type Corte = Record<string, [string, number, number][]>;
const SEM_TIGELA = new Set(["cl:rolinhos_repolho", "cl:bolinhos"]);
const FACA = "cl:faca_ferro";
const nota = (chave: string, ...com: string[]): RawMessage => ({ translate: `cl.catalogo.${chave}`, with: com });
const m = (id: string) => ({ maquina: nomeDe(id), maquinaId: id });
const seg = (ticks: number) => String(Math.round(ticks / 20));
const energia = (n: number) => nota("energia", rf(n / 40));

function farmers(r: Receita[]): void {
  const f33 = DADOS_F33 as unknown as { panela: Prato[]; corte: Corte }, f53 = DADOS_F53 as unknown as { panela: Prato[]; corte: Corte; porcoes: Record<string, [string, number, boolean]> };
  const antes = f33.panela.map((p) => ({ ...p, recipiente: SEM_TIGELA.has(p.sai) ? null : "minecraft:bowl" }));
  for (const p of [...antes, ...f53.panela]) {
    const conta = new Map<string, number>();
    for (const i of p.ingr) conta.set(i[0], (conta.get(i[0]) ?? 0) + 1);
    if (p.recipiente) conta.set(p.recipiente, 1);
    r.push({ ...m("cl:panela_cozinha"), entradas: [...conta].map(([item, qtd]) => ({ item, qtd })), saidas: [{ item: p.sai, qtd: p.n ?? 1 }], nota: nota("fd_panela", seg(p.tempo)) });
  }
  for (const [item, sai] of Object.entries({ ...f33.corte, ...f53.corte }))
    r.push({ ...m("cl:tabua_corte"), entradas: [{ item, qtd: 1 }], saidas: sai.map(([id, qtd, chance]) => ({ item: id, qtd, ...(chance < 1 ? { chance } : {}) })), nota: nota("fd_tabua") });
  for (const [item, [porcao, qtd, tigela]] of Object.entries(f53.porcoes))
    r.push({ ...m(item), entradas: [{ item, qtd: 1 }, ...(tigela ? [{ item: "minecraft:bowl", qtd }] : [])], saidas: [{ item: porcao, qtd }], nota: nota(tigela ? "fd_porcao_tigela" : "fd_porcao") });
  r.push({ ...m("cl:composto_organico"), entradas: [{ item: "cl:composto_organico", qtd: 1 }], saidas: [{ item: "cl:solo_rico", qtd: 1 }], nota: nota("fd_composto") });
  for (const cor of ["marrom", "vermelho"])
    r.push({ ...m("cl:solo_rico"), entradas: [{ item: cor === "marrom" ? "minecraft:brown_mushroom" : "minecraft:red_mushroom", qtd: 1 }], saidas: [{ item: `cl:colonia_cogumelo_${cor}`, qtd: 1 }], nota: nota("fd_colonia") });
  r.push({ maquina: { translate: "entity.pig.name" }, maquinaId: FACA, entradas: [{ item: FACA, qtd: 1 }], saidas: [{ item: "cl:presunto", qtd: 1 }], nota: nota("fd_presunto") });
}

function immersive(r: Receita[]): void {
  type Cozido = [string, number, number];
  for (const [item, [sai, ticks, mb]] of Object.entries(DADOS_F35.coque as unknown as Record<string, Cozido>))
    r.push({ ...m("cl:forno_coque"), entradas: [{ item, qtd: 1 }], saidas: [{ item: sai, qtd: 1 }], nota: nota("ie_coque", seg(ticks), String(mb)) });
  r.push({ ...m("cl:forno_coque"), entradas: [{ item: "minecraft:bucket", qtd: 1 }], saidas: [{ item: "cl:balde_creosoto", qtd: 1 }], nota: nota("ie_creosoto") });
  const comb = (DADOS_F35.combustivelAlto as Record<string, number>)["cl:coque"];
  for (const [item, [sai, ticks, escoria]] of Object.entries(DADOS_F35.altoForno as unknown as Record<string, Cozido>))
    r.push({ ...m("cl:alto_forno"), entradas: [{ item, qtd: 1 }, { item: "cl:coque", qtd: Math.ceil(ticks / comb) }], saidas: [{ item: sai, qtd: 1 }, { item: "cl:escoria", qtd: escoria }], nota: nota("ie_alto", seg(ticks)) });
  const d = DADOS_F57 as unknown as {
    prensa: { molde: string; entrada: string[]; qtd: number; saida: string; n: number; rf: number }[];
    triturador: { entrada: string[]; saida: string; n: number; extras: [string, number][]; rf: number }[];
    serraria: { entrada: string[]; saida: string; n: number; serragem: number; rf: number }[];
    espremedor: Record<string, number>; rfEspremedor: number; fermentador: Record<string, [number, string | null]>; rfFermentador: number;
    refinaria: { biodiesel: number; rf: number };
  };
  for (const x of d.prensa)
    r.push({ ...m("cl:prensa_metal"), entradas: [{ item: x.entrada[0], qtd: x.qtd }, { item: x.molde, qtd: 1 }], saidas: [{ item: x.saida, qtd: x.n }], nota: nota("ie_prensa", rf(x.rf / 40)) });
  for (const x of d.triturador)
    r.push({ ...m("cl:triturador_ie"), entradas: [{ item: x.entrada[0], qtd: 1 }], saidas: [{ item: x.saida, qtd: x.n }, ...x.extras.map(([item, chance]) => ({ item, qtd: 1, chance }))], nota: energia(x.rf) });
  for (const x of d.serraria)
    r.push({ ...m("cl:serraria_ie"), entradas: [{ item: x.entrada[0], qtd: 1 }], saidas: [{ item: x.saida, qtd: x.n }, ...(x.serragem ? [{ item: "cl:serragem", qtd: x.serragem }] : [])], nota: energia(x.rf) });
  const tanque = (id: string, item: string, mb: number, balde: string, gasto: number) =>
    r.push({ ...m(id), entradas: [{ item, qtd: Math.ceil(1000 / mb) }, { item: "minecraft:bucket", qtd: 1 }], saidas: [{ item: balde, qtd: 1 }], nota: nota("ie_tanque", String(mb), rf(gasto / 40)) });
  for (const [item, mb] of Object.entries(d.espremedor)) tanque("cl:espremedor_ie", item, mb, "cl:balde_oleo_vegetal", d.rfEspremedor);
  for (const [item, [mb]] of Object.entries(d.fermentador)) tanque("cl:fermentador", item, mb, "cl:balde_etanol", d.rfFermentador);
  r.push({ ...m("cl:refinaria_ie"), entradas: [{ item: "cl:balde_oleo_vegetal", qtd: 1 }, { item: "cl:balde_etanol", qtd: 1 }, { item: "cl:po_salitre", qtd: 1 }], saidas: [{ item: "cl:balde_biodiesel", qtd: 2 }],
    nota: nota("ie_refinaria", rf((Math.ceil(2000 / d.refinaria.biodiesel / 20) * 20 * d.refinaria.rf) / 40)) });
}

function thermal(r: Receita[]): void {
  const d = DADOS_F61 as unknown as { insolador: { entrada: string; saidas: [string, number][]; energia: number }[]; pirolisador: { entrada: string[]; saidas: [string, number][]; creosoto: number; energia: number }[] };
  // Chance do Thermal: 2,5 = 2 garantidos + 50% de mais um.
  const linha = ([item, n]: [string, number]) => (n < 1 ? { item, qtd: 1, chance: n } : { item, qtd: Math.floor(n), max: Math.ceil(n) });
  for (const x of d.insolador) r.push({ ...m("cl:insolador"), entradas: [{ item: x.entrada, qtd: 1 }], saidas: x.saidas.map(linha), nota: nota("th_insolador", rf(x.energia / 40)) });
  for (const x of d.pirolisador) r.push({ ...m("cl:pirolisador"), entradas: [{ item: x.entrada[0], qtd: 1 }], saidas: x.saidas.map(linha), nota: nota("th_pirolisador", rf(x.energia / 40), String(x.creosoto)) });
}

export function registrarFaltantes(): void {
  registrarNoCatalogo(() => {
    const r: Receita[] = [];
    farmers(r);
    immersive(r);
    thermal(r);
    for (const f of DADOS_F40.fogo as unknown as { bases: string[]; vira: string | null; sai: string; chance: number; min: number; max: number }[])
      r.push({ maquina: nota("eio_fogo_titulo"), maquinaId: "minecraft:flint_and_steel", entradas: [{ item: f.bases[0], qtd: 1 }], saidas: [{ item: f.sai, qtd: f.min, max: f.max, chance: f.chance }], nota: nota("eio_fogo") });
    // Chisel: cada família numa receita só (o cinzel troca um desenho pelo próximo, sem gastar o bloco).
    const familias: Record<string, string[]> = {};
    for (const fonte of [DADOS_F23.familias, DADOS_F64.familias] as unknown as Record<string, string[]>[])
      for (const [k, lista] of Object.entries(fonte)) familias[k] = [...new Set([...(familias[k] ?? []), ...lista])];
    for (const lista of Object.values(familias))
      r.push({ ...m("cl:cinzel"), entradas: [{ item: lista[0], qtd: 1 }], saidas: lista.slice(1).map((item) => ({ item, qtd: 1 })), nota: nota("cinzel") });
    return r;
  });
}
