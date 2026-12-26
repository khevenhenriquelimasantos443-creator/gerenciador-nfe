import { Player, system, world } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { PROPS } from "./config.js";
import { marcarTepui, noLugar, ondeTepui } from "./cabeceiras.js";
import { abrirCaderno } from "./caderno.js";
import { abrirHistorias } from "./historias.js";
import { azarOuSorte } from "./sorte.js";
import { diasParaLuaCheia } from "./vitoria.js";
import { chuvosa, diasParaFesta, sobrevivencia } from "./clima.js";
import { ondeComunidade } from "./comunidade.js";
import { ira, textoIra } from "./curupira.js";
import { maisPerto } from "./lugares.js";
import { contar, dar } from "./inventario.js";

/*
 * Diário da Expedição: missões em ordem. A atual aparece no Diário; ao completar, vem a recompensa e a próxima.
 * Tipos:
 *   ter      ter `qtd` do item no inventário (conferido a cada 2 s)
 *   comer    comer o item `qtd` vezes
 *   colocar  colocar o bloco `qtd` vezes
 *   diario   abrir o Diário
 *   avistar  chegar a 16 blocos de um bicho (conferido a cada 2 s)
 *   usar     usar (tocar com) o item `qtd` vezes
 *   matar    matar o bicho `qtd` vezes
 *   calma    deixar a ira da floresta em 0 (conferido a cada 2 s)
 *   navegar  andar `qtd` blocos de barco com o motor rabeta
 *   evento   algo que o script avisa (dormir na rede, montar o tapiri, ir à festa, chegar a um geoglifo)
 *   lugar    chegar à base ou ao topo das Cabeceiras (o lugar é sorteado quando a missão começa)
 */
type Objetivo =
  | { tipo: "ter"; item: string; qtd: number }
  | { tipo: "comer"; item: string; qtd: number }
  | { tipo: "colocar"; bloco: string; qtd: number }
  | { tipo: "diario" }
  | { tipo: "avistar"; bicho: string }
  | { tipo: "usar"; item: string; qtd: number }
  | { tipo: "matar"; bicho: string; qtd: number }
  | { tipo: "calma" }
  | { tipo: "navegar"; qtd: number }
  | { tipo: "evento"; evento: string }
  | { tipo: "lugar"; lugar: "base" | "topo" };
type Missao = { id: string; /** não segura a fila: completa quando acontecer */ extra?: true; objetivo: Objetivo; recompensa: Array<{ item: string; quantidade: number }> };

export const MISSOES: ReadonlyArray<Missao> = [
  { id: "chegada", objetivo: { tipo: "diario" }, recompensa: [{ item: "minecraft:torch", quantidade: 8 }] },
  { id: "acai", objetivo: { tipo: "ter", item: "am:acai", qtd: 5 }, recompensa: [{ item: "minecraft:bowl", quantidade: 2 }] },
  { id: "mandioca", objetivo: { tipo: "ter", item: "am:mandioca", qtd: 4 }, recompensa: [{ item: "minecraft:coal", quantidade: 4 }] },
  { id: "farinha", objetivo: { tipo: "ter", item: "am:farinha", qtd: 12 }, recompensa: [{ item: "minecraft:iron_ingot", quantidade: 2 }] },
  { id: "acai_farinha", objetivo: { tipo: "comer", item: "am:acai_com_farinha", qtd: 1 }, recompensa: [{ item: "am:guarana", quantidade: 2 }] },
  { id: "castanha", objetivo: { tipo: "ter", item: "am:castanha", qtd: 3 }, recompensa: [{ item: "minecraft:cocoa_beans", quantidade: 4 }] },
  { id: "guarana", objetivo: { tipo: "comer", item: "am:guarana", qtd: 1 }, recompensa: [{ item: "minecraft:jungle_sapling", quantidade: 4 }] },
  { id: "replantar", objetivo: { tipo: "colocar", bloco: "minecraft:jungle_sapling", qtd: 4 }, recompensa: [{ item: "minecraft:bone_meal", quantidade: 8 }] },
  // Pacote 1 (1.1.0): viver na floresta
  { id: "cuia", objetivo: { tipo: "ter", item: "am:cuia", qtd: 1 }, recompensa: [{ item: "minecraft:clay_ball", quantidade: 5 }] },
  { id: "panela", objetivo: { tipo: "colocar", bloco: "am:panela_barro", qtd: 1 }, recompensa: [{ item: "minecraft:campfire", quantidade: 1 }] },
  { id: "agua", objetivo: { tipo: "comer", item: "am:cuia_agua", qtd: 1 }, recompensa: [{ item: "am:maniva", quantidade: 4 }] },
  { id: "roca", objetivo: { tipo: "colocar", bloco: "am:roca_mandioca", qtd: 4 }, recompensa: [{ item: "am:muda_acai", quantidade: 1 }] },
  { id: "nativa", objetivo: { tipo: "colocar", bloco: "am:muda_acai", qtd: 1 }, recompensa: [{ item: "am:muda_cupuacu", quantidade: 1 }, { item: "am:pe_guarana", quantidade: 1 }] },
  { id: "tapiri", objetivo: { tipo: "evento", evento: "tapiri" }, recompensa: [{ item: "am:palha", quantidade: 8 }] },
  { id: "rede", objetivo: { tipo: "evento", evento: "dormir" }, recompensa: [{ item: "am:andiroba", quantidade: 3 }] },
  { id: "repelente", objetivo: { tipo: "comer", item: "am:repelente", qtd: 1 }, recompensa: [{ item: "am:cupuacu", quantidade: 2 }] },
  { id: "cupuacu", objetivo: { tipo: "comer", item: "am:creme_cupuacu", qtd: 1 }, recompensa: [{ item: "am:muda_castanheira", quantidade: 1 }] },
  // Fase 2: bichos
  { id: "arara", objetivo: { tipo: "avistar", bicho: "am:arara" }, recompensa: [{ item: "am:acai", quantidade: 6 }] },
  { id: "pena", objetivo: { tipo: "ter", item: "am:pena_arara", qtd: 1 }, recompensa: [{ item: "minecraft:iron_ingot", quantidade: 1 }] },
  { id: "capivara", objetivo: { tipo: "avistar", bicho: "am:capivara" }, recompensa: [{ item: "minecraft:sugar_cane", quantidade: 4 }] },
  { id: "arpao", objetivo: { tipo: "ter", item: "am:arpao", qtd: 1 }, recompensa: [{ item: "minecraft:string", quantidade: 4 }] },
  { id: "piranha", objetivo: { tipo: "ter", item: "am:piranha", qtd: 3 }, recompensa: [{ item: "minecraft:bamboo", quantidade: 8 }] },
  { id: "matapi", objetivo: { tipo: "colocar", bloco: "am:matapi", qtd: 1 }, recompensa: [{ item: "minecraft:coal", quantidade: 6 }] },
  { id: "camarao", objetivo: { tipo: "ter", item: "am:camarao", qtd: 4 }, recompensa: [{ item: "am:farinha", quantidade: 6 }] },
  { id: "pirarucu", objetivo: { tipo: "comer", item: "am:pirarucu_assado", qtd: 1 }, recompensa: [{ item: "am:guarana", quantidade: 3 }] },
  { id: "boto", objetivo: { tipo: "avistar", bicho: "am:boto" }, recompensa: [{ item: "minecraft:prismarine_crystals", quantidade: 2 }] },
  { id: "onca", objetivo: { tipo: "avistar", bicho: "am:onca" }, recompensa: [{ item: "minecraft:golden_apple", quantidade: 1 }] },
  // Fase 3: a ira da floresta e o Curupira
  { id: "plantar_mais", objetivo: { tipo: "colocar", bloco: "minecraft:jungle_sapling", qtd: 8 }, recompensa: [{ item: "am:castanha", quantidade: 4 }] },
  { id: "oferenda", objetivo: { tipo: "usar", item: "am:oferenda", qtd: 1 }, recompensa: [{ item: "am:guarana", quantidade: 3 }] },
  { id: "calma", objetivo: { tipo: "calma" }, recompensa: [{ item: "minecraft:emerald", quantidade: 2 }] },
  { id: "apito", objetivo: { tipo: "ter", item: "am:apito", qtd: 1 }, recompensa: [{ item: "minecraft:iron_ingot", quantidade: 4 }] },
  { id: "curupira", objetivo: { tipo: "matar", bicho: "am:curupira", qtd: 1 }, recompensa: [{ item: "minecraft:diamond", quantidade: 2 }] },
  { id: "amuleto", objetivo: { tipo: "ter", item: "am:amuleto_mata", qtd: 1 }, recompensa: [{ item: "minecraft:golden_apple", quantidade: 2 }] },
  // Fase 4: ribeirinhos
  { id: "comunidade", objetivo: { tipo: "avistar", bicho: "am:pescador" }, recompensa: [{ item: "minecraft:emerald", quantidade: 2 }] },
  { id: "negocio", objetivo: { tipo: "ter", item: "minecraft:emerald", qtd: 5 }, recompensa: [{ item: "am:jambu", quantidade: 4 }] },
  { id: "festa", extra: true, objetivo: { tipo: "evento", evento: "festa" }, recompensa: [{ item: "minecraft:emerald", quantidade: 3 }] },
  { id: "forno", objetivo: { tipo: "colocar", bloco: "am:forno_farinha", qtd: 1 }, recompensa: [{ item: "minecraft:charcoal", quantidade: 8 }] },
  { id: "farinha_boa", objetivo: { tipo: "ter", item: "am:farinha", qtd: 24 }, recompensa: [{ item: "minecraft:bowl", quantidade: 4 }] },
  { id: "beiju", objetivo: { tipo: "comer", item: "am:beiju", qtd: 1 }, recompensa: [{ item: "am:goma", quantidade: 4 }] },
  { id: "tacaca", objetivo: { tipo: "comer", item: "am:tacaca", qtd: 1 }, recompensa: [{ item: "minecraft:emerald", quantidade: 4 }] },
  { id: "rabeta", objetivo: { tipo: "ter", item: "am:motor_rabeta", qtd: 1 }, recompensa: [{ item: "minecraft:jungle_boat", quantidade: 1 }] },
  { id: "navegar", objetivo: { tipo: "navegar", qtd: 300 }, recompensa: [{ item: "minecraft:diamond", quantidade: 1 }] },
  // Fase 5: lendas
  { id: "tampao", objetivo: { tipo: "ter", item: "am:tampao_cera", qtd: 1 }, recompensa: [{ item: "am:arpao", quantidade: 1 }] },
  { id: "iara", objetivo: { tipo: "matar", bicho: "am:iara", qtd: 1 }, recompensa: [{ item: "minecraft:diamond", quantidade: 2 }] },
  { id: "boto_encantado", objetivo: { tipo: "ter", item: "am:chapeu_boto", qtd: 1 }, recompensa: [{ item: "minecraft:emerald", quantidade: 6 }] },
  { id: "garrafa", objetivo: { tipo: "ter", item: "am:garrafa_saci", qtd: 1 }, recompensa: [{ item: "minecraft:glass_bottle", quantidade: 2 }] },
  { id: "saci", objetivo: { tipo: "ter", item: "am:saci_garrafa", qtd: 1 }, recompensa: [{ item: "minecraft:golden_apple", quantidade: 1 }] },
  { id: "pedido", objetivo: { tipo: "usar", item: "am:saci_garrafa", qtd: 1 }, recompensa: [{ item: "am:oferenda", quantidade: 2 }] },
  { id: "cobra", objetivo: { tipo: "matar", bicho: "am:cobra_grande", qtd: 1 }, recompensa: [{ item: "minecraft:diamond", quantidade: 3 }] },
  { id: "amuleto_rio", objetivo: { tipo: "ter", item: "am:amuleto_rio", qtd: 1 }, recompensa: [{ item: "minecraft:enchanted_golden_apple", quantidade: 1 }] },
  // Pacote 2 (1.2.0): mais lendas
  { id: "cafe", objetivo: { tipo: "ter", item: "am:cafe", qtd: 1 }, recompensa: [{ item: "am:cafe_grao", quantidade: 6 }] },
  { id: "matinta", objetivo: { tipo: "evento", evento: "promessa" }, recompensa: [{ item: "minecraft:golden_apple", quantidade: 1 }] },
  { id: "banho", objetivo: { tipo: "usar", item: "am:banho_cheiro", qtd: 1 }, recompensa: [{ item: "minecraft:emerald", quantidade: 3 }] },
  { id: "boitata", objetivo: { tipo: "evento", evento: "boitata" }, recompensa: [{ item: "minecraft:diamond", quantidade: 2 }] },
  { id: "lume", objetivo: { tipo: "colocar", bloco: "am:lume_boitata", qtd: 1 }, recompensa: [{ item: "am:cupuacu", quantidade: 3 }] },
  { id: "anhanga", objetivo: { tipo: "evento", evento: "anhanga" }, recompensa: [{ item: "minecraft:diamond", quantidade: 2 }] },
  { id: "amuleto_caca", objetivo: { tipo: "ter", item: "am:amuleto_anhanga", qtd: 1 }, recompensa: [{ item: "minecraft:emerald", quantidade: 5 }] },
  { id: "vitoria", objetivo: { tipo: "evento", evento: "vitoria" }, recompensa: [{ item: "am:muda_vitoria", quantidade: 2 }] },
  { id: "naia", extra: true, objetivo: { tipo: "ter", item: "am:flor_naia", qtd: 1 }, recompensa: [{ item: "minecraft:gold_ingot", quantidade: 1 }] },
  { id: "colar_jaci", extra: true, objetivo: { tipo: "ter", item: "am:colar_jaci", qtd: 1 }, recompensa: [{ item: "minecraft:diamond", quantidade: 3 }] },
  { id: "historias", extra: true, objetivo: { tipo: "evento", evento: "historias" }, recompensa: [{ item: "minecraft:enchanted_golden_apple", quantidade: 1 }] },
  // Pacote 3 (1.3.0): os povos antigos e a copa das árvores
  { id: "copa", objetivo: { tipo: "evento", evento: "copa" }, recompensa: [{ item: "am:kit_ponte", quantidade: 1 }] },
  { id: "ponte", objetivo: { tipo: "evento", evento: "ponte" }, recompensa: [{ item: "minecraft:ladder", quantidade: 6 }, { item: "am:telha_palha", quantidade: 3 }] },
  { id: "casa_arvore", objetivo: { tipo: "evento", evento: "casa_arvore" }, recompensa: [{ item: "am:cafe", quantidade: 2 }] },
  { id: "geoglifo", objetivo: { tipo: "evento", evento: "geoglifo" }, recompensa: [{ item: "am:oferenda", quantidade: 1 }] },
  { id: "muiraquita", objetivo: { tipo: "ter", item: "am:muiraquita", qtd: 1 }, recompensa: [{ item: "minecraft:golden_apple", quantidade: 1 }] },
  { id: "cacos", objetivo: { tipo: "ter", item: "am:caco", qtd: 4 }, recompensa: [{ item: "minecraft:clay_ball", quantidade: 4 }] },
  { id: "vaso", objetivo: { tipo: "colocar", bloco: "am:vaso_marajoara", qtd: 1 }, recompensa: [{ item: "minecraft:emerald", quantidade: 4 }] },
  { id: "terra_preta", objetivo: { tipo: "colocar", bloco: "am:terra_preta", qtd: 4 }, recompensa: [{ item: "am:maniva", quantidade: 4 }, { item: "am:muda_acai", quantidade: 2 }] },
  // Pacote 4 (1.4.0): mais bichos
  { id: "tucano", objetivo: { tipo: "avistar", bicho: "am:tucano" }, recompensa: [{ item: "am:acai", quantidade: 4 }] },
  { id: "semente", objetivo: { tipo: "evento", evento: "semente" }, recompensa: [{ item: "minecraft:bone_meal", quantidade: 8 }] },
  { id: "tambaqui", objetivo: { tipo: "comer", item: "am:tambaqui_assado", qtd: 1 }, recompensa: [{ item: "am:farinha", quantidade: 6 }] },
  { id: "cupinzeiro", objetivo: { tipo: "evento", evento: "fumaca" }, recompensa: [{ item: "am:cupim", quantidade: 4 }] },
  { id: "tamandua", objetivo: { tipo: "evento", evento: "tamandua" }, recompensa: [{ item: "minecraft:bamboo", quantidade: 8 }] },
  { id: "ariranha", objetivo: { tipo: "evento", evento: "escolta" }, recompensa: [{ item: "am:zarabatana", quantidade: 1 }, { item: "am:dardo", quantidade: 8 }] },
  { id: "sapo", objetivo: { tipo: "ter", item: "am:dardo_veneno", qtd: 4 }, recompensa: [{ item: "am:dardo", quantidade: 8 }] },
  { id: "zarabatana", objetivo: { tipo: "evento", evento: "paralisar" }, recompensa: [{ item: "minecraft:emerald", quantidade: 4 }] },
  { id: "colar_jacare", objetivo: { tipo: "ter", item: "am:colar_jacare", qtd: 1 }, recompensa: [{ item: "minecraft:diamond", quantidade: 1 }] },
  { id: "vagalume", objetivo: { tipo: "colocar", bloco: "am:pote_vagalume", qtd: 1 }, recompensa: [{ item: "minecraft:glass_bottle", quantidade: 3 }] },
  // Pacote 6 (1.6.0): o fundo do rio
  { id: "tarrafa", objetivo: { tipo: "evento", evento: "tarrafa" }, recompensa: [{ item: "am:jambu", quantidade: 4 }] },
  { id: "peixe_boi", objetivo: { tipo: "evento", evento: "peixe_boi" }, recompensa: [{ item: "am:castanha", quantidade: 4 }] },
  { id: "tartaruga", objetivo: { tipo: "evento", evento: "tartaruga" }, recompensa: [{ item: "minecraft:emerald", quantidade: 4 }] },
  { id: "leite", objetivo: { tipo: "ter", item: "am:leite_castanha", qtd: 1 }, recompensa: [{ item: "am:cuia_agua", quantidade: 1 }] },
  { id: "norato", objetivo: { tipo: "evento", evento: "norato" }, recompensa: [{ item: "minecraft:golden_apple", quantidade: 1 }] },
  { id: "encante", objetivo: { tipo: "evento", evento: "encante" }, recompensa: [{ item: "minecraft:golden_apple", quantidade: 2 }] },
  { id: "ipupiara", objetivo: { tipo: "evento", evento: "ipupiara" }, recompensa: [{ item: "minecraft:diamond", quantidade: 3 }] },
  { id: "cuia_encantada", objetivo: { tipo: "ter", item: "am:cuia_encantada", qtd: 1 }, recompensa: [{ item: "minecraft:emerald", quantidade: 6 }] },
  // Pacote 7 (1.7.0): o seringal
  { id: "seringal", objetivo: { tipo: "evento", evento: "seringal" }, recompensa: [{ item: "minecraft:emerald", quantidade: 3 }] },
  { id: "sangrar", objetivo: { tipo: "evento", evento: "sangrar" }, recompensa: [{ item: "am:tigelinha", quantidade: 4 }] },
  { id: "latex", objetivo: { tipo: "ter", item: "am:latex", qtd: 4 }, recompensa: [{ item: "am:latex", quantidade: 2 }] },
  { id: "defumar", objetivo: { tipo: "evento", evento: "defumar" }, recompensa: [{ item: "am:muda_seringueira", quantidade: 2 }] },
  { id: "muda_seringueira", objetivo: { tipo: "colocar", bloco: "am:muda_seringueira", qtd: 2 }, recompensa: [{ item: "am:latex", quantidade: 4 }] },
  { id: "botas_borracha", objetivo: { tipo: "ter", item: "am:botas_borracha", qtd: 1 }, recompensa: [{ item: "am:castanha", quantidade: 4 }] },
  { id: "botas", objetivo: { tipo: "evento", evento: "botas" }, recompensa: [{ item: "minecraft:emerald", quantidade: 4 }] },
  { id: "bola", objetivo: { tipo: "evento", evento: "bola" }, recompensa: [{ item: "am:creme_cupuacu", quantidade: 2 }] },
  { id: "cutia", objetivo: { tipo: "evento", evento: "cutia" }, recompensa: [{ item: "am:guarana", quantidade: 4 }] },
  { id: "anta", objetivo: { tipo: "evento", evento: "anta" }, recompensa: [{ item: "am:cupuacu", quantidade: 4 }] },
  { id: "poronga", objetivo: { tipo: "evento", evento: "poronga" }, recompensa: [{ item: "am:andiroba", quantidade: 4 }] },
  { id: "uirapuru", extra: true, objetivo: { tipo: "evento", evento: "uirapuru" }, recompensa: [{ item: "minecraft:diamond", quantidade: 2 }] },
  { id: "mae_seringueira", extra: true, objetivo: { tipo: "evento", evento: "mae_seringueira" }, recompensa: [{ item: "minecraft:golden_apple", quantidade: 2 }] },
  { id: "onca_boi", objetivo: { tipo: "evento", evento: "onca_boi" }, recompensa: [{ item: "minecraft:diamond", quantidade: 3 }] },
  { id: "caderno", extra: true, objetivo: { tipo: "evento", evento: "caderno" }, recompensa: [{ item: "minecraft:diamond", quantidade: 5 }] },
  // Fase 6: as Cabeceiras e o Mapinguari
  { id: "cabeceiras", objetivo: { tipo: "lugar", lugar: "base" }, recompensa: [{ item: "minecraft:cooked_beef", quantidade: 8 }] },
  // Pacote 5 (1.5.0): a Serra
  { id: "galo", objetivo: { tipo: "evento", evento: "danca" }, recompensa: [{ item: "am:cupuacu", quantidade: 3 }] },
  { id: "bromelia", objetivo: { tipo: "evento", evento: "bromelia" }, recompensa: [{ item: "am:carne_capivara", quantidade: 4 }] },
  { id: "gaviao", objetivo: { tipo: "ter", item: "am:pena_gaviao", qtd: 2 }, recompensa: [{ item: "am:pena_gaviao", quantidade: 2 }] },
  { id: "manto", objetivo: { tipo: "ter", item: "am:manto_gaviao", qtd: 1 }, recompensa: [{ item: "minecraft:golden_apple", quantidade: 1 }] },
  { id: "topo", objetivo: { tipo: "lugar", lugar: "topo" }, recompensa: [{ item: "minecraft:golden_apple", quantidade: 2 }] },
  { id: "planar", objetivo: { tipo: "evento", evento: "planar" }, recompensa: [{ item: "minecraft:emerald", quantidade: 6 }] },
  { id: "capelobo", objetivo: { tipo: "evento", evento: "capelobo" }, recompensa: [{ item: "minecraft:diamond", quantidade: 3 }] },
  { id: "mascara", objetivo: { tipo: "evento", evento: "mascara" }, recompensa: [{ item: "am:cristal_serra", quantidade: 4 }] },
  { id: "mascaras", extra: true, objetivo: { tipo: "evento", evento: "mascaras" }, recompensa: [{ item: "minecraft:netherite_ingot", quantidade: 1 }] },
  { id: "coracao", objetivo: { tipo: "ter", item: "am:coracao_floresta", qtd: 1 }, recompensa: [{ item: "minecraft:totem_of_undying", quantidade: 1 }] },
  { id: "mapinguari", objetivo: { tipo: "matar", bicho: "am:mapinguari", qtd: 1 }, recompensa: [{ item: "minecraft:netherite_ingot", quantidade: 1 }] },
  { id: "facao_garra", objetivo: { tipo: "ter", item: "am:facao_garra", qtd: 1 }, recompensa: [{ item: "minecraft:diamond", quantidade: 4 }] },
  { id: "guardiao", objetivo: { tipo: "ter", item: "am:cocar_guardiao", qtd: 1 }, recompensa: [{ item: "minecraft:enchanted_golden_apple", quantidade: 2 }] },
];

type Estado = { feitas: string[]; contagem: Record<string, number> };

function ler(j: Player): Estado {
  try {
    const v = j.getDynamicProperty(PROPS.missoes);
    if (typeof v === "string") return JSON.parse(v) as Estado;
  } catch {
    // estado estragado: recomeça
  }
  return { feitas: [], contagem: {} };
}
const gravar = (j: Player, e: Estado) => j.setDynamicProperty(PROPS.missoes, JSON.stringify(e));

/** A próxima da fila. As extras (que dependem de uma data) só aparecem quando não houver outra. */
const proxima = (e: Estado): Missao | undefined => MISSOES.find((m) => !m.extra && !e.feitas.includes(m.id)) ?? MISSOES.find((m) => !e.feitas.includes(m.id));
export const atual = (j: Player): Missao | undefined => proxima(ler(j));

function progresso(j: Player, m: Missao, e: Estado): number {
  const o = m.objetivo;
  if (o.tipo === "ter") return Math.min(o.qtd, contar(j, o.item));
  if (o.tipo === "diario") return e.contagem[m.id] ?? 0;
  if (o.tipo === "avistar") return e.contagem[m.id] ? 1 : 0;
  if (o.tipo === "evento") return e.contagem[m.id] ? 1 : 0;
  if (o.tipo === "calma") return ira(j) <= 0 ? 1 : 0;
  if (o.tipo === "lugar") return noLugar(j, o.lugar) ? 1 : 0;
  return Math.min(o.qtd, e.contagem[m.id] ?? 0);
}
const alvo = (m: Missao): number => ("qtd" in m.objetivo ? m.objetivo.qtd : 1);

/** Missão de avistar: algum bicho desse tipo a até 16 blocos? */
function avistou(j: Player, bicho: string): boolean {
  try {
    return j.dimension.getEntities({ type: bicho, location: j.location, maxDistance: 16 }).length > 0;
  } catch {
    return false;
  }
}

function conferir(j: Player): void {
  const e = ler(j);
  const m = MISSOES.find((x) => x.extra && !e.feitas.includes(x.id) && progresso(j, x, e) >= alvo(x)) ?? proxima(e);
  if (!m || progresso(j, m, e) < alvo(m)) return;
  e.feitas.push(m.id);
  gravar(j, e);
  for (const r of m.recompensa) dar(j, r.item, r.quantidade);
  j.playSound("random.levelup");
  j.sendMessage({ translate: "am.missao.feita", with: { rawtext: [{ translate: `am.missao.${m.id}` }] } });
  const prox = proxima(e);
  if (prox) j.sendMessage({ translate: "am.missao.proxima", with: { rawtext: [{ translate: `am.missao.${prox.id}` }] } });
  else j.sendMessage({ translate: "am.missao.todas" });
}

/** As extras de "ter" valem a qualquer hora. */
function conferirExtras(j: Player): void {
  const e = ler(j);
  if (MISSOES.some((x) => x.extra && x.objetivo.tipo === "ter" && !e.feitas.includes(x.id) && progresso(j, x, e) >= alvo(x))) conferir(j);
}

/** Soma 1 na missão atual se ela for deste tipo e deste item/bloco. */
const somar = (j: Player, tipo: Objetivo["tipo"], id?: string): void => progredir(j, tipo, id, 1);

/** Soma `n` na missão atual se ela for deste tipo e deste item/bloco/bicho. */
export function progredir(j: Player, tipo: Objetivo["tipo"], id: string | undefined, n: number): void {
  if (n <= 0) return;
  // Os eventos valem mesmo antes da vez da missão (quem já dormiu na rede não precisa dormir de novo).
  const m = tipo === "evento" ? MISSOES.find((x) => x.objetivo.tipo === "evento" && x.objetivo.evento === id) : atual(j);
  if (!m || m.objetivo.tipo !== tipo) return;
  const o = m.objetivo;
  if (((o.tipo === "comer" || o.tipo === "usar") && o.item !== id) || (o.tipo === "colocar" && o.bloco !== id) || (o.tipo === "matar" && o.bicho !== id) || (o.tipo === "evento" && o.evento !== id)) return;
  const e = ler(j);
  e.contagem[m.id] = (e.contagem[m.id] ?? 0) + n;
  gravar(j, e);
  conferir(j);
}

export function abrirDiario(j: Player): void {
  somar(j, "diario");
  const e = ler(j);
  const m = proxima(e);
  const copa = maisPerto(j, "copa"), geoglifo = maisPerto(j, "geoglifo"), seringal = maisPerto(j, "seringal");
  const extras = MISSOES.filter((x) => x.extra && x !== m && !e.feitas.includes(x.id));
  const corpo = m
    ? { rawtext: [
        { translate: "am.diario.atual" }, { text: "\n\n§l" }, { translate: `am.missao.${m.id}` }, { text: "§r\n" },
        { translate: `am.missao.${m.id}.dica` }, { text: `\n\n§7${progresso(j, m, e)} / ${alvo(m)}§r\n\n` },
        { translate: "am.diario.feitas", with: [String(e.feitas.length), String(MISSOES.length)] },
        { text: "\n\n" }, { translate: "am.ira.barra" }, { text: ` ${textoIra(j)}` },
        { text: "\n" }, { translate: chuvosa() ? "am.diario.chuva" : "am.diario.seca" },
        { text: "\n" }, { translate: diasParaFesta() === 0 ? "am.diario.festa_hoje" : "am.diario.festa", with: [String(diasParaFesta())] },
        { text: "\n" }, { translate: diasParaLuaCheia() === 0 ? "am.diario.lua_hoje" : "am.diario.lua", with: [String(diasParaLuaCheia())] },
        ...(azarOuSorte(j) ? [{ text: "\n" }, { translate: azarOuSorte(j)! }] : []),
        ...(ondeComunidade() ? [{ text: "\n" }, { translate: "am.diario.comunidade", with: [ondeComunidade()!] }] : []),
        ...(ondeTepui() ? [{ text: "\n" }, { translate: "am.diario.cabeceiras", with: [ondeTepui()!] }] : []),
        ...(copa ? [{ text: "\n" }, { translate: "am.diario.copa", with: [copa] }] : []),
        ...(geoglifo ? [{ text: "\n" }, { translate: "am.diario.geoglifo", with: [geoglifo] }] : []),
        ...(seringal ? [{ text: "\n" }, { translate: "am.diario.seringal", with: [seringal] }] : []),
        // As extras dependem de uma data ou da sorte: ficam listadas à parte, sem segurar a fila.
        ...(extras.length ? [{ text: "\n\n" }, { translate: "am.diario.extras" }, ...extras.flatMap((x) => [{ text: "\n- " }, { translate: `am.missao.${x.id}` }])] : []),
      ] }
    : { rawtext: [{ translate: "am.missao.todas" }] };
  new ActionFormData().title({ translate: "item.am:diario.name" }).body(corpo).button({ translate: "am.diario.fechar" }).button({ translate: "am.diario.historias" }).button({ translate: "am.diario.caderno" })
    .button({ translate: sobrevivencia(j) ? "am.diario.desligar" : "am.diario.ligar" })
    .show(j)
    .then((r) => {
      if (r.selection === 1) return abrirHistorias(j);
      if (r.selection === 2) return abrirCaderno(j);
      if (r.selection !== 3) return;
      j.setDynamicProperty(PROPS.semSobrevivencia, sobrevivencia(j) ? true : undefined);
      j.sendMessage({ translate: sobrevivencia(j) ? "am.sobrevivencia.ligada" : "am.sobrevivencia.desligada" });
    })
    .catch(() => undefined);
}

export function registrarMissoes(): void {
  world.afterEvents.itemUse.subscribe(({ source, itemStack }) => {
    if (itemStack.typeId === "am:diario") system.run(() => abrirDiario(source));
    else somar(source, "usar", itemStack.typeId);
  });
  world.afterEvents.itemCompleteUse.subscribe(({ source, itemStack }) => somar(source, "comer", itemStack.typeId));
  world.afterEvents.playerPlaceBlock.subscribe(({ player, block }) => somar(player, "colocar", block.typeId));
  world.afterEvents.entityDie.subscribe(({ deadEntity, damageSource }) => {
    const j = damageSource.damagingEntity;
    if (j instanceof Player) somar(j, "matar", deadEntity.typeId);
  });
  // As missões de "ter" e "avistar" são conferidas a cada 2 s.
  system.runInterval(() => {
    for (const j of world.getPlayers()) {
      const m = atual(j);
      if (m?.objetivo.tipo === "lugar") marcarTepui(j);
      conferirExtras(j);
      if (m?.objetivo.tipo === "ter" || m?.objetivo.tipo === "calma" || m?.objetivo.tipo === "lugar") conferir(j);
      else if (m?.objetivo.tipo === "avistar" && avistou(j, m.objetivo.bicho)) somar(j, "avistar");
    }
  }, 40);
}
