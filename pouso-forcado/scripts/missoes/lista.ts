import { IDS } from "../config.js";
import { Pilha } from "../util/inventario.js";

/*
 * Missões do Diário de Bordo, em capítulos (como os "conjuntos" do Hardcore Questing Mode).
 * Textos: cl.missao.<id>.titulo/.desc e cl.capitulo.<id>.nome/.desc em RP/texts/*.lang.
 * - Cada missão exige as de "requer"; sem "requer", exige a anterior do mesmo capítulo, e a
 *   primeira do capítulo exige as "requer" do capítulo. Várias missões ficam abertas ao mesmo tempo.
 * - "requer" é sempre id de MISSÃO, nunca de capítulo: até a 1.63.3, 37 capítulos citavam outro capítulo e nunca abriam
 *   (tools/validar.mjs confere isso e prova que toda missão pode abrir).
 * - "recompensa" é entregue ao concluir; "escolha" é uma lista da qual o jogador escolhe UM item.
 * - O progresso é salvo pelo id da missão: nunca mude um id (ver progresso.ts).
 */

export type Objetivo =
  | { tipo: "colocar"; bloco: string; qtd: number } // colocar blocos
  | { tipo: "quebrar"; bloco: string; qtd: number } // quebrar blocos
  | { tipo: "ter"; item: string; qtd: number } // ter no inventário (não consome)
  | { tipo: "entregar"; item: string; qtd: number } // botão "Entregar" no Diário: os itens são tirados
  | { tipo: "consumir"; item: string; qtd: number } // comer ou beber
  | { tipo: "matar"; familia: string; qtd: number } // matar mobs dessa família
  | { tipo: "noites"; qtd: number } // sobreviver a tantas noites desde que a missão abriu
  | { tipo: "acao"; acao: Acao; qtd: number }; // usar uma máquina (contado pelo script da máquina)

export type Acao =
  | "peneirar"
  | "compostar"
  | "capsula"
  | "procriar"
  | "turbo"
  | "cidade"
  | "spawner"
  | "masmorra"
  | "masmorra_funda"
  | "destrocos"
  | "tempestade"
  | "reparo_casco"
  | "reparo_computador"
  | "reparo_combustivel"
  | "reparo_motor"
  | "organizar"
  | "sacola"
  | "martelar"
  | "barril_terra"
  | "barril_argila"
  | "barril_obsidiana"
  | "cadinho_lava"
  | "camel_encher"
  | "bem_alimentado"
  | "colher"
  | "padrao"
  | "peca"
  | "montar_ferramenta"
  | "consertar"
  | "ferramenta_nivel"
  | "tc_colher"
  | "tc_mordida"
  | "tc_cabeca"
  | "tc_composto"
  | "tc_arvore_slime"
  | "tc_quicar"
  | "tc_shuriken"
  | "tc3_habilidade"
  | "tc_cajado"
  | "tc_antiga"
  | "art_equipar"
  | "art_diferente"
  | "art_cheio"
  | "mochila_mao"
  | "ic_cobre"
  | "ic_melhoria"
  | "sd_guardar"
  | "sd_compacta"
  | "sd_controlador"
  | "sd_melhoria"
  | "ij_voar"
  | "tm_mega"
  | "tm_lanterna"
  | "fd2_torta"
  | "fd2_banquete"
  | "fd2_solo"
  | "fd2_selvagem"
  | "wy2_partilha"
  | "wy2_placa"
  | "wy2_pergaminho"
  | "er_turbina"
  | "er_vapor"
  | "er_ludicrita"
  | "qk4_corindo"
  | "qk4_lampada"
  | "qk4_caixa"
  | "qk4_banquinho"
  | "qk4_colher"
  | "qk4_bolsa"
  | "qk4_cocho"
  | "qk4_barra"
  | "qk4_nuvem"
  | "qk4_batatinha"
  | "ie12_prensa"
  | "ie12_salitre"
  | "ie12_diesel"
  | "ie12_termo"
  | "ie12_campanula"
  | "cct_lenhador"
  | "cct_agricultor"
  | "cct_guarda"
  | "cct_monitor"
  | "cct_impressora"
  | "xu2_espinho"
  | "xu2_lirio"
  | "xu2_orquidea"
  | "xu2_laco"
  | "xu2_magnum"
  | "th11_dinamo"
  | "th11_lapidario"
  | "th11_insolador"
  | "th11_pirolisador"
  | "bc8_motor"
  | "bc8_poco"
  | "bc8_enchedor"
  | "bc8_comporta"
  | "pnc_pressao10"
  | "pnc_liquido"
  | "ch18_auto"
  | "ens_malha"
  | "ens_diamante"
  | "hc2_horta"
  | "hc2_arvore"
  | "hc2_fruta"
  | "mk_melhoria"
  | "mk_fabrica"
  | "qk_colher"
  | "pw_reator"
  | "mk_cano"
  | "mk_transportador"
  | "mk_minerador"
  | "mk_teletransporte"
  | "mk_sismico"
  | "mk_multibloco"
  | "mk_inducao"
  | "mk_fissao"
  | "mk_turbina"
  | "mk_fusao"
  | "mk_hazmat"
  | "mk_modulo"
  | "mk_mekasuit"
  | "mk_qio"
  | "mk_robit"
  | "modificar"
  | "derreter"
  | "fundicao"
  | "molde"
  | "bronze"
  | "te_operacao"
  | "pulverizar"
  | "dinamo"
  | "barril_mil"
  | "barril_upgrade"
  | "carrinho"
  | "empacotar"
  | "celula_me"
  | "sem_fio"
  | "mf_plantar"
  | "mf_colher"
  | "mf_triturar"
  | "mf_fertilizante"
  | "alcance"
  | "pressao2"
  | "camara"
  | "ferro_comprimido"
  | "diamante_carvao"
  | "eletronica"
  | "corpo_criado"
  | "trocar_corpo"
  | "reviver_corpo"
  | "reator"
  | "reator_10e"
  | "blutonio"
  | "cinzelar"
  | "estante"
  | "cabide"
  | "carregador"
  | "decolar"
  | "varal"
  | "tesseract"
  | "autocraft"
  | "tamara"
  | "comida_nova"
  | "caldeirao"
  | "saco_dormir"
  | "lampada_cor"
  | "eletrolise"
  | "purificar"
  | "injetar"
  | "jetpack"
  | "motor"
  | "pedreira"
  | "asa_delta"
  | "elevador"
  | "tumulo"
  | "placa_reforcada"
  | "encher_tanque"
  | "lua"
  | "voltar_lua"
  | "base_lua"
  | "chefe_lua"
  | "vila_lua"
  | "masmorra_esqueletos"
  | "tela_maquina"
  | "esp_maquina"
  | "ruinas_lua"
  | "aldeao_lua"
  | "nucleo_salto"
  | "ancora"
  | "manivela"
  | "moinho16"
  | "lavar"
  | "waystone"
  | "robo"
  | "varinha"
  | "redemoinho"
  | "balao"
  | "conduto"
  | "cortar"
  | "cozinhar"
  | "nutricao"
  | "picarango"
  | "corda"
  | "ie_coque"
  | "ie_alto"
  | "creosoto"
  | "aco_alto"
  | "vento"
  | "girocoptero"
  | "biplano_alto"
  | "voo_lento"
  | "ima_mochila"
  | "comer_mochila"
  | "deposito_mochila"
  | "fundir_mochila"
  | "recarga_mochila"
  | "templo_yung"
  | "pw_termo"
  | "energizar"
  | "aco_energizado"
  | "ender_canal"
  | "bateria"
  | "raio"
  // 1.20.0: Ender IO 9
  | "fatiar"
  | "vincular"
  | "crisol"
  | "motor_almas"
  | "gerador_alma"
  | "obelisco_xp"
  | "cajado_viagem"
  | "frasco_alma"
  | "cabeca_ender"
  // 1.22.0: AE2
  | "ae2_logico"
  | "ae2_fluix";

type MissaoBase = {
  id: string;
  objetivo: Objetivo;
  recompensa: ReadonlyArray<Pilha>;
  escolha?: ReadonlyArray<Pilha>;
  requer?: ReadonlyArray<string>;
};
export type Missao = MissaoBase & { cap: string; requer: ReadonlyArray<string> };
export type Capitulo = { id: string; icone: string; requer: ReadonlyArray<string>; missoes: ReadonlyArray<MissaoBase> };

export const CAPITULOS: ReadonlyArray<Capitulo> = [
  {
    id: "chegada", // Fase 2: os primeiros dias
    icone: IDS.diarioBordo,
    requer: [],
    missoes: [
      // 1.16.0: sem condensador nem pedra de início. Árvore, mesa, peneira (capítulo Máquinas), pedra da peneira,
      // fornalha, ferro da peneira e só então o condensador (feito com o balde que o "ferro" dá).
      {
        id: "muda",
        objetivo: { tipo: "colocar", bloco: "minecraft:oak_sapling", qtd: 1 },
        recompensa: [{ item: "minecraft:oak_sapling", quantidade: 1 }, { item: "minecraft:bone_meal", quantidade: 2 }],
      },
      { id: "lenha", objetivo: { tipo: "quebrar", bloco: "minecraft:oak_log", qtd: 4 }, recompensa: [{ item: "minecraft:wheat_seeds", quantidade: 4 }] },
      { id: "bancada", objetivo: { tipo: "colocar", bloco: "minecraft:crafting_table", qtd: 1 }, recompensa: [{ item: "minecraft:dirt", quantidade: 2 }] },
      { id: "picareta", requer: ["peneira"], objetivo: { tipo: "ter", item: "minecraft:cobblestone", qtd: 8 }, recompensa: [{ item: "minecraft:torch", quantidade: 4 }] },
      { id: "forno", objetivo: { tipo: "colocar", bloco: "minecraft:furnace", qtd: 1 }, recompensa: [{ item: "minecraft:coal", quantidade: 4 }] },
      { id: "ferro", objetivo: { tipo: "ter", item: "minecraft:iron_ingot", qtd: 3 }, recompensa: [{ item: "minecraft:bucket", quantidade: 1 }] },
      { id: "condensador", objetivo: { tipo: "colocar", bloco: IDS.condensadorAgua, qtd: 1 }, recompensa: [{ item: "minecraft:dirt", quantidade: 2 }] },
      { id: "agua", objetivo: { tipo: "ter", item: "minecraft:water_bucket", qtd: 1 }, recompensa: [{ item: "minecraft:bone_meal", quantidade: 3 }] },
      { id: "noite", objetivo: { tipo: "noites", qtd: 1 }, recompensa: [{ item: "minecraft:bread", quantidade: 4 }] },
      { id: "cacador", objetivo: { tipo: "matar", familia: "monster", qtd: 5 }, recompensa: [{ item: "minecraft:sugar_cane", quantidade: 2 }] },
      {
        id: "trigo",
        objetivo: { tipo: "ter", item: "minecraft:wheat", qtd: 3 },
        recompensa: [{ item: "minecraft:dirt", quantidade: 2 }, { item: "minecraft:bone_meal", quantidade: 4 }],
      },
      {
        id: "papel",
        objetivo: { tipo: "ter", item: "minecraft:paper", qtd: 3 },
        recompensa: [{ item: "minecraft:pumpkin_seeds", quantidade: 2 }],
        escolha: [{ item: "minecraft:bread", quantidade: 4 }, { item: IDS.aguaBoa, quantidade: 2 }, { item: IDS.sacolaComum, quantidade: 1 }],
      },
    ],
  },
  {
    id: "maquinas", // Fase 3: máquinas
    icone: IDS.peneira,
    requer: ["bancada"],
    missoes: [
      { id: "peneira", objetivo: { tipo: "colocar", bloco: IDS.peneira, qtd: 1 }, recompensa: [{ item: "minecraft:bone_meal", quantidade: 4 }] },
      { id: "garimpo", objetivo: { tipo: "acao", acao: "peneirar", qtd: 20 }, recompensa: [{ item: "minecraft:iron_ingot", quantidade: 2 }] },
      // 1.46.0: as malhas do Ex Nihilo: Sequentia.
      { id: "ens_malha", requer: ["garimpo"], objetivo: { tipo: "acao", acao: "ens_malha", qtd: 1 }, recompensa: [{ item: "minecraft:gravel", quantidade: 32 }] },
      { id: "ens_diamante", requer: ["ens_malha"], objetivo: { tipo: "acao", acao: "ens_diamante", qtd: 1 }, recompensa: [{ item: "minecraft:diamond", quantidade: 1 }] },
      { id: "argila", objetivo: { tipo: "ter", item: "minecraft:clay_ball", qtd: 8 }, recompensa: [{ item: "minecraft:bone_meal", quantidade: 6 }] },
      { id: "compostor", objetivo: { tipo: "colocar", bloco: IDS.compostor, qtd: 1 }, recompensa: [{ item: "minecraft:rotten_flesh", quantidade: 8 }] },
      { id: "adubo", objetivo: { tipo: "acao", acao: "compostar", qtd: 3 }, recompensa: [{ item: "minecraft:oak_sapling", quantidade: 2 }] },
      {
        id: "condensador_avancado",
        objetivo: { tipo: "colocar", bloco: IDS.condensadorAvancado, qtd: 1 },
        recompensa: [{ item: "minecraft:iron_ingot", quantidade: 2 }],
      },
      {
        id: "estufa",
        objetivo: { tipo: "colocar", bloco: IDS.estufa, qtd: 1 },
        recompensa: [{ item: "minecraft:carrot", quantidade: 2 }, { item: "minecraft:potato", quantidade: 2 }],
      },
      {
        id: "fazenda",
        objetivo: { tipo: "ter", item: "minecraft:wheat", qtd: 32 },
        recompensa: [{ item: "minecraft:iron_ingot", quantidade: 4 }],
        escolha: [{ item: IDS.sacolaBoa, quantidade: 1 }, { item: "minecraft:copper_ingot", quantidade: 8 }, { item: "minecraft:bone_meal", quantidade: 16 }],
      },
    ],
  },
  {
    id: "nihilo", // Fase 12: Ex Nihilo + Ex Aliquo
    icone: "cl:martelo_madeira",
    requer: ["bancada"],
    missoes: [
      { id: "en_martelo", objetivo: { tipo: "acao", acao: "martelar", qtd: 16 }, recompensa: [{ item: "minecraft:bone_meal", quantidade: 4 }] },
      { id: "en_poeira", requer: ["en_martelo"], objetivo: { tipo: "ter", item: IDS.poeira, qtd: 8 }, recompensa: [{ item: "minecraft:string", quantidade: 4 }] },
      { id: "en_pedrinhas", requer: ["en_martelo"], objetivo: { tipo: "ter", item: IDS.pedrinha, qtd: 8 }, recompensa: [{ item: "minecraft:dirt", quantidade: 4 }] },
      { id: "en_minerio", requer: ["en_poeira"], objetivo: { tipo: "ter", item: "minecraft:raw_iron", qtd: 1 }, recompensa: [{ item: IDS.sacolaComum, quantidade: 1 }] },
      { id: "en_barril", requer: ["en_martelo"], objetivo: { tipo: "colocar", bloco: IDS.barrilMadeira, qtd: 1 }, recompensa: [{ item: "minecraft:oak_sapling", quantidade: 2 }] },
      { id: "en_composto", requer: ["en_barril"], objetivo: { tipo: "acao", acao: "barril_terra", qtd: 1 }, recompensa: [{ item: "minecraft:bone_meal", quantidade: 6 }] },
      { id: "en_argila", requer: ["en_barril", "en_poeira"], objetivo: { tipo: "acao", acao: "barril_argila", qtd: 1 }, recompensa: [{ item: "minecraft:clay_ball", quantidade: 4 }] },
      { id: "en_cadinho", requer: ["en_argila"], objetivo: { tipo: "colocar", bloco: IDS.cadinho, qtd: 1 }, recompensa: [{ item: "minecraft:torch", quantidade: 8 }] },
      {
        id: "en_lava",
        requer: ["en_cadinho"],
        objetivo: { tipo: "acao", acao: "cadinho_lava", qtd: 1 },
        recompensa: [{ item: IDS.sacolaBoa, quantidade: 1 }],
        escolha: [{ item: "minecraft:iron_ingot", quantidade: 4 }, { item: "minecraft:smooth_stone_slab", quantidade: 6 }],
      },
      { id: "en_obsidiana", requer: ["en_lava"], objetivo: { tipo: "acao", acao: "barril_obsidiana", qtd: 1 }, recompensa: [{ item: "minecraft:diamond", quantidade: 1 }] },
      { id: "en_cajado", requer: ["en_barril"], objetivo: { tipo: "ter", item: IDS.cajado, qtd: 1 }, recompensa: [{ item: "minecraft:oak_sapling", quantidade: 2 }] },
      { id: "en_quartzo", requer: ["en_lava"], objetivo: { tipo: "ter", item: "minecraft:quartz", qtd: 8 }, recompensa: [{ item: "minecraft:glowstone_dust", quantidade: 4 }] },
      { id: "en_cajado_osso", requer: ["en_cajado"], objetivo: { tipo: "ter", item: "cl:cajado_osso", qtd: 1 }, recompensa: [{ item: "minecraft:bone_meal", quantidade: 8 }] },
      { id: "en_bicho", requer: ["en_cajado"], objetivo: { tipo: "ter", item: IDS.bichoSeda, qtd: 1 }, recompensa: [{ item: "minecraft:bone_meal", quantidade: 8 }] },
      { id: "en_linha", requer: ["en_bicho"], objetivo: { tipo: "entregar", item: "minecraft:string", qtd: 16 }, recompensa: [{ item: IDS.sacolaOtima, quantidade: 1 }] },
    ],
  },
  {
    id: "enviromine", // Fase 13: EnviroMine + Hunger Overhaul
    icone: IDS.camelPack,
    requer: ["agua"],
    missoes: [
      { id: "em_caldeirao", objetivo: { tipo: "acao", acao: "caldeirao", qtd: 4 }, recompensa: [{ item: "minecraft:glass_bottle", quantidade: 4 }] },
      { id: "em_variedade", objetivo: { tipo: "acao", acao: "comida_nova", qtd: 10 }, recompensa: [{ item: IDS.sacolaBoa, quantidade: 1 }] },
      { id: "em_camel", objetivo: { tipo: "ter", item: IDS.camelPack, qtd: 1 }, recompensa: [{ item: IDS.sacolaComum, quantidade: 1 }] },
      { id: "em_encher", objetivo: { tipo: "acao", acao: "camel_encher", qtd: 1 }, recompensa: [{ item: IDS.aguaBoa, quantidade: 2 }] },
      { id: "ho_comer", requer: ["agua"], objetivo: { tipo: "acao", acao: "bem_alimentado", qtd: 5 }, recompensa: [{ item: "minecraft:bread", quantidade: 3 }] },
      { id: "em_filtros", requer: ["ferro"], objetivo: { tipo: "ter", item: IDS.filtro, qtd: 4 }, recompensa: [{ item: "minecraft:charcoal", quantidade: 4 }] },
      {
        id: "em_mascara",
        objetivo: { tipo: "ter", item: IDS.mascara, qtd: 1 },
        recompensa: [{ item: IDS.sacolaBoa, quantidade: 1 }],
        escolha: [{ item: IDS.filtro, quantidade: 4 }, { item: IDS.aguaExcelente, quantidade: 2 }],
      },
    ],
  },
  {
    id: "tinkers", // Fase 15: Tinkers' Construct + Iguana Tweaks
    icone: "cl:picareta_silex",
    requer: ["peneira"],
    missoes: [
      { id: "tc_padrao", objetivo: { tipo: "acao", acao: "padrao", qtd: 1 }, recompensa: [{ item: "minecraft:flint", quantidade: 4 }] },
      { id: "tc_peca", requer: ["tc_padrao"], objetivo: { tipo: "acao", acao: "peca", qtd: 3 }, recompensa: [{ item: "minecraft:bone", quantidade: 4 }] },
      { id: "tc_picareta", requer: ["tc_peca"], objetivo: { tipo: "ter", item: "cl:picareta_silex", qtd: 1 }, recompensa: [{ item: IDS.sacolaComum, quantidade: 1 }] },
      { id: "tc_montar", requer: ["tc_picareta"], objetivo: { tipo: "acao", acao: "montar_ferramenta", qtd: 3 }, recompensa: [{ item: "minecraft:flint", quantidade: 8 }] },
      { id: "tc_nivel", requer: ["tc_picareta"], objetivo: { tipo: "acao", acao: "ferramenta_nivel", qtd: 1 }, recompensa: [{ item: IDS.sacolaBoa, quantidade: 1 }] },
      { id: "tc_consertar", requer: ["tc_picareta"], objetivo: { tipo: "acao", acao: "consertar", qtd: 1 }, recompensa: [{ item: "minecraft:iron_ingot", quantidade: 2 }] },
      { id: "tc_varal", objetivo: { tipo: "acao", acao: "varal", qtd: 8 }, recompensa: [{ item: IDS.sacolaBoa, quantidade: 1 }] },
      {
        id: "tc_obsidiana",
        requer: ["tc_nivel"],
        objetivo: { tipo: "ter", item: "cl:picareta_obsidiana", qtd: 1 },
        recompensa: [{ item: IDS.sacolaOtima, quantidade: 1 }],
        escolha: [{ item: "minecraft:diamond", quantidade: 1 }, { item: "minecraft:obsidian", quantidade: 6 }],
      },
    ],
  },
  {
    id: "fundicao", // Fase 16: fundição do Tinkers' Construct
    icone: "cl:controlador_fundicao",
    requer: ["tc_padrao"],
    missoes: [
      { id: "fu_tijolos", objetivo: { tipo: "ter", item: "cl:tijolo_refratario", qtd: 32 }, recompensa: [{ item: "minecraft:lava_bucket", quantidade: 1 }] },
      { id: "fu_controlador", requer: ["fu_tijolos"], objetivo: { tipo: "acao", acao: "fundicao", qtd: 1 }, recompensa: [{ item: IDS.sacolaBoa, quantidade: 1 }] },
      { id: "fu_derreter", requer: ["fu_controlador"], objetivo: { tipo: "acao", acao: "derreter", qtd: 16 }, recompensa: [{ item: "minecraft:raw_copper", quantidade: 4 }] },
      { id: "fu_molde", requer: ["fu_controlador"], objetivo: { tipo: "acao", acao: "molde", qtd: 1 }, recompensa: [{ item: "minecraft:gold_ingot", quantidade: 2 }] },
      { id: "fu_bronze", requer: ["fu_derreter"], objetivo: { tipo: "acao", acao: "bronze", qtd: 1 }, recompensa: [{ item: "minecraft:gold_ingot", quantidade: 4 }] },
      {
        id: "fu_picareta",
        requer: ["fu_bronze", "fu_molde"],
        objetivo: { tipo: "ter", item: "cl:picareta_bronze", qtd: 1 },
        recompensa: [{ item: IDS.sacolaOtima, quantidade: 1 }],
        escolha: [{ item: "minecraft:diamond", quantidade: 1 }, { item: "minecraft:emerald", quantidade: 2 }],
      },
      { id: "fu_modificar", requer: ["fu_controlador"], objetivo: { tipo: "acao", acao: "modificar", qtd: 1 }, recompensa: [{ item: "minecraft:redstone", quantidade: 16 }] },
    ],
  },
  {
    id: "tinkers3", // 1.26.0: Tinkers' Construct 3 completo, parte 1
    icone: "cl:martelo_veio_cobalto",
    requer: ["fu_tijolos"],
    missoes: [
      { id: "tc3_colher", objetivo: { tipo: "acao", acao: "tc_colher", qtd: 8 }, recompensa: [{ item: "minecraft:bone_meal", quantidade: 16 }] },
      { id: "tc3_composto", objetivo: { tipo: "acao", acao: "tc_composto", qtd: 1 }, recompensa: [{ item: "minecraft:clay_ball", quantidade: 16 }] },
      { id: "tc3_ferro_porco", requer: ["tc3_composto"], objetivo: { tipo: "ter", item: "cl:lingote_ferro_porco", qtd: 1 }, recompensa: [{ item: "minecraft:honey_bottle", quantidade: 4 }] },
      { id: "tc3_cobalto", objetivo: { tipo: "ter", item: "cl:lingote_cobalto", qtd: 4 }, recompensa: [{ item: IDS.sacolaBoa, quantidade: 1 }] },
      { id: "tc3_manyullyn", requer: ["tc3_cobalto"], objetivo: { tipo: "ter", item: "cl:lingote_manyullyn", qtd: 1 }, recompensa: [{ item: IDS.sacolaEpica, quantidade: 1 }] },
      { id: "tc3_cabeca", objetivo: { tipo: "acao", acao: "tc_cabeca", qtd: 1 }, recompensa: [{ item: "minecraft:bone", quantidade: 16 }] },
      // 1.27.0: o mundo dos slimes.
      { id: "tc3_ilha", objetivo: { tipo: "ter", item: "cl:terra_slime_terra", qtd: 1 }, recompensa: [{ item: "minecraft:slime_ball", quantidade: 8 }] },
      { id: "tc3_slime_ceu", objetivo: { tipo: "ter", item: "cl:bola_slime_ceu", qtd: 8 }, recompensa: [{ item: "cl:tijolo_refratario", quantidade: 16 }] },
      { id: "tc3_aco_slime", requer: ["tc3_slime_ceu"], objetivo: { tipo: "ter", item: "cl:lingote_aco_slime", qtd: 1 }, recompensa: [{ item: IDS.sacolaBoa, quantidade: 1 }] },
      { id: "tc3_geodo", objetivo: { tipo: "ter", item: "cl:cristal_slime_terra", qtd: 4 }, recompensa: [{ item: "minecraft:amethyst_shard", quantidade: 8 }] },
      { id: "tc3_muda", objetivo: { tipo: "acao", acao: "tc_arvore_slime", qtd: 1 }, recompensa: [{ item: "minecraft:bone_meal", quantidade: 16 }] },
      // 1.28.0: armaduras, arcos e arremessáveis.
      { id: "tc3_placa", objetivo: { tipo: "ter", item: "cl:malha", qtd: 1 }, recompensa: [{ item: "minecraft:iron_chain", quantidade: 8 }] },
      { id: "tc3_arco", objetivo: { tipo: "ter", item: "cl:arco_longo_madeira", qtd: 1 }, recompensa: [{ item: "minecraft:arrow", quantidade: 32 }] },
      { id: "tc3_slime_botas", requer: ["tc3_slime_ceu"], objetivo: { tipo: "acao", acao: "tc_quicar", qtd: 1 }, recompensa: [{ item: "cl:bola_slime_ceu", quantidade: 8 }] },
      { id: "tc3_shuriken", objetivo: { tipo: "acao", acao: "tc_shuriken", qtd: 1 }, recompensa: [{ item: "minecraft:flint", quantidade: 16 }] },
      // 1.29.0: a Fundição inteira.
      { id: "tc3_fusor", objetivo: { tipo: "ter", item: "cl:fusor", qtd: 1 }, recompensa: [{ item: "minecraft:coal", quantidade: 16 }] },
      { id: "tc3_fantastica", objetivo: { tipo: "ter", item: "cl:controlador_fundicao_fantastica", qtd: 1 }, recompensa: [{ item: "minecraft:lava_bucket", quantidade: 1 }] },
      { id: "tc3_molde_areia", objetivo: { tipo: "ter", item: "cl:molde_areia_lingote", qtd: 1 }, recompensa: [{ item: "minecraft:sand", quantidade: 16 }] },
      // 1.30.0: Bigorna, habilidades, livros e ferramentas antigas.
      { id: "tc3_bigorna", objetivo: { tipo: "ter", item: "cl:bigorna", qtd: 1 }, recompensa: [{ item: "minecraft:iron_ingot", quantidade: 8 }] },
      { id: "tc3_habilidade", requer: ["tc3_bigorna"], objetivo: { tipo: "acao", acao: "tc3_habilidade", qtd: 1 }, recompensa: [{ item: IDS.sacolaEpica, quantidade: 1 }] },
      { id: "tc3_enciclopedia", objetivo: { tipo: "ter", item: "cl:livro_enciclopedia", qtd: 1 }, recompensa: [{ item: "minecraft:experience_bottle", quantidade: 8 }] },
      { id: "tc3_antiga", objetivo: { tipo: "acao", acao: "tc_antiga", qtd: 1 }, recompensa: [{ item: "minecraft:gold_ingot", quantidade: 8 }] },
    ],
  },
  {
    id: "thermal", // Fase 17: Thermal Expansion
    icone: "cl:pulverizador",
    requer: ["fu_tijolos"],
    missoes: [
      { id: "te_estrutura", objetivo: { tipo: "ter", item: "cl:estrutura_maquina", qtd: 1 }, recompensa: [{ item: "minecraft:redstone", quantidade: 8 }] },
      { id: "te_celula", requer: ["te_estrutura"], objetivo: { tipo: "colocar", bloco: "cl:celula_energia_basica", qtd: 1 }, recompensa: [{ item: "minecraft:copper_ingot", quantidade: 8 }] },
      { id: "te_pulverizar", requer: ["te_estrutura"], objetivo: { tipo: "acao", acao: "pulverizar", qtd: 8 }, recompensa: [{ item: IDS.sacolaBoa, quantidade: 1 }] },
      { id: "te_tesseract", requer: ["te_celula"], objetivo: { tipo: "acao", acao: "tesseract", qtd: 1 }, recompensa: [{ item: "minecraft:ender_pearl", quantidade: 4 }] },
      { id: "te_torre", requer: ["te_celula"], objetivo: { tipo: "colocar", bloco: "cl:torre_defesa", qtd: 1 }, recompensa: [{ item: "minecraft:arrow", quantidade: 16 }] },
      { id: "te_dinamo", requer: ["te_estrutura"], objetivo: { tipo: "acao", acao: "dinamo", qtd: 1 }, recompensa: [{ item: "minecraft:redstone_block", quantidade: 2 }] },
      { id: "te_maquinas", requer: ["te_pulverizar"], objetivo: { tipo: "acao", acao: "te_operacao", qtd: 64 }, recompensa: [{ item: IDS.sacolaOtima, quantidade: 1 }] },
      {
        id: "te_ressonante",
        requer: ["te_celula", "te_maquinas"],
        objetivo: { tipo: "ter", item: "cl:celula_energia_ressonante", qtd: 1 },
        recompensa: [{ item: IDS.sacolaEpica, quantidade: 1 }],
        escolha: [{ item: "minecraft:diamond", quantidade: 3 }, { item: "minecraft:emerald", quantidade: 4 }],
      },
    ],
  },
  {
    id: "mekanism", // 1.3.0: Mekanism leve
    icone: "cl:camara_purificacao",
    requer: ["te_estrutura"],
    missoes: [
      { id: "me_separador", objetivo: { tipo: "acao", acao: "eletrolise", qtd: 4 }, recompensa: [{ item: "cl:cilindro_vazio", quantidade: 8 }] },
      { id: "me_salmoura", objetivo: { tipo: "ter", item: "cl:balde_salmoura", qtd: 1 }, recompensa: [{ item: "minecraft:bucket", quantidade: 2 }] },
      { id: "me_cubo", objetivo: { tipo: "colocar", bloco: "cl:cubo_energia_basico", qtd: 1 }, recompensa: [{ item: "minecraft:redstone", quantidade: 16 }] },
      { id: "me_purificar", requer: ["me_separador"], objetivo: { tipo: "acao", acao: "purificar", qtd: 8 }, recompensa: [{ item: IDS.sacolaOtima, quantidade: 1 }] },
      { id: "me_injetar", requer: ["me_purificar", "me_salmoura"], objetivo: { tipo: "acao", acao: "injetar", qtd: 8 }, recompensa: [{ item: IDS.sacolaEpica, quantidade: 1 }] },
      { id: "me_jetpack", requer: ["me_separador"], objetivo: { tipo: "acao", acao: "jetpack", qtd: 1 }, recompensa: [{ item: "cl:cilindro_hidrogenio", quantidade: 4 }] },
      // 1.21.0: Mekanism 10
      { id: "mk10_enriquecer", objetivo: { tipo: "colocar", bloco: "cl:camara_enriquecimento", qtd: 1 }, recompensa: [{ item: "minecraft:raw_iron", quantidade: 8 }] },
      { id: "mk10_aglomerado", requer: ["mk10_enriquecer", "me_separador"], objetivo: { tipo: "ter", item: "cl:torrao_ferro", qtd: 6 }, recompensa: [{ item: "cl:cilindro_oxigenio", quantidade: 2 }] },
      { id: "mk10_estilhaco", requer: ["mk10_aglomerado"], objetivo: { tipo: "ter", item: "cl:fragmento_ferro", qtd: 8 }, recompensa: [{ item: "cl:cilindro_acido", quantidade: 2 }] },
      { id: "mk10_circuito", requer: ["mk10_enriquecer"], objetivo: { tipo: "ter", item: "cl:circuito_controle_elite", qtd: 1 }, recompensa: [{ item: "minecraft:diamond", quantidade: 2 }] },
      { id: "mk10_serraria", objetivo: { tipo: "colocar", bloco: "cl:serraria_precisao", qtd: 1 }, recompensa: [{ item: "minecraft:oak_log", quantidade: 16 }] },
      // 1.49.0: Mekanism completo, parte 1 (minério ×5 e a química)
      { id: "mkq_oxidador", requer: ["mk10_circuito"], objetivo: { tipo: "colocar", bloco: "cl:oxidador_quimico", qtd: 1 }, recompensa: [{ item: "minecraft:gunpowder", quantidade: 16 }] },
      { id: "mkq_acido", requer: ["mkq_oxidador"], objetivo: { tipo: "ter", item: "cl:cilindro_acido_sulfurico", qtd: 1 }, recompensa: [{ item: "cl:cilindro_vazio", quantidade: 8 }] },
      { id: "mkq_cristal", requer: ["mkq_acido"], objetivo: { tipo: "ter", item: "cl:cristal_ferro", qtd: 5 }, recompensa: [{ item: "minecraft:iron_ore", quantidade: 8 }] },
      { id: "mkq_pead", requer: ["mkq_oxidador"], objetivo: { tipo: "ter", item: "cl:pellet_pead", qtd: 1 }, recompensa: [{ item: "cl:biocombustivel", quantidade: 16 }] },
      // 1.50.0: Mekanism completo, parte 2 (melhorias e fábricas)
      { id: "mk_melhoria", requer: ["mk10_circuito"], objetivo: { tipo: "acao", acao: "mk_melhoria", qtd: 1 }, recompensa: [{ item: "cl:po_osmio", quantidade: 4 }] },
      { id: "mk_fabrica", requer: ["mk_melhoria"], objetivo: { tipo: "acao", acao: "mk_fabrica", qtd: 1 }, recompensa: [{ item: "cl:circuito_controle_basico", quantidade: 4 }] },
      // 1.51.0: Mekanism completo, parte 3 (armazenamento, logística e utilidades)
      { id: "mk_chumbo", requer: ["mk10_enriquecer"], objetivo: { tipo: "ter", item: "cl:lingote_chumbo", qtd: 8 }, recompensa: [{ item: "cl:po_osmio", quantidade: 4 }] },
      { id: "mk_caixa", requer: ["mk10_circuito"], objetivo: { tipo: "colocar", bloco: "cl:caixa_basica", qtd: 1 }, recompensa: [{ item: "cl:liga_enriquecida", quantidade: 4 }] },
      { id: "mk_cabo", requer: ["mk10_circuito"], objetivo: { tipo: "colocar", bloco: "cl:cabo_universal_basico", qtd: 1 }, recompensa: [{ item: "minecraft:redstone", quantidade: 16 }] },
      { id: "mk_cano", requer: ["mk_cabo", "mkq_oxidador"], objetivo: { tipo: "acao", acao: "mk_cano", qtd: 1 }, recompensa: [{ item: "cl:cilindro_vazio", quantidade: 4 }] },
      { id: "mk_transportador", requer: ["mk_cabo"], objetivo: { tipo: "acao", acao: "mk_transportador", qtd: 1 }, recompensa: [{ item: "cl:liga_enriquecida", quantidade: 4 }] },
      { id: "mk_minerador", requer: ["mk_transportador", "mk_chumbo"], objetivo: { tipo: "acao", acao: "mk_minerador", qtd: 1 }, recompensa: [{ item: "minecraft:diamond", quantidade: 4 }] },
      { id: "mk_teletransporte", requer: ["mk_minerador"], objetivo: { tipo: "acao", acao: "mk_teletransporte", qtd: 1 }, recompensa: [{ item: "minecraft:ender_pearl", quantidade: 4 }] },
      { id: "mk_entrelacador", requer: ["mk_teletransporte"], objetivo: { tipo: "colocar", bloco: "cl:entrelacador_quantico", qtd: 1 }, recompensa: [{ item: "cl:liga_atomica", quantidade: 2 }] },
      // 1.52.0: Mekanism completo, parte 4 (urânio, multiblocos e reatores)
      { id: "mk_uranio", requer: ["mk_chumbo"], objetivo: { tipo: "ter", item: "cl:lingote_uranio", qtd: 8 }, recompensa: [{ item: "cl:fluorita", quantidade: 8 }] },
      { id: "mk_multibloco", requer: ["mk_cano"], objetivo: { tipo: "acao", acao: "mk_multibloco", qtd: 1 }, recompensa: [{ item: "cl:vidro_estrutural", quantidade: 8 }] },
      { id: "mk_inducao", requer: ["mk_multibloco"], objetivo: { tipo: "acao", acao: "mk_inducao", qtd: 1 }, recompensa: [{ item: "cl:liga_atomica", quantidade: 4 }] },
      { id: "mk_fissil", requer: ["mk_uranio", "mkq_acido"], objetivo: { tipo: "ter", item: "cl:cilindro_combustivel_fissil", qtd: 1 }, recompensa: [{ item: "cl:cilindro_vazio", quantidade: 8 }] },
      { id: "mk_hazmat", requer: ["mk_uranio"], objetivo: { tipo: "acao", acao: "mk_hazmat", qtd: 1 }, recompensa: [{ item: "cl:dosimetro", quantidade: 1 }] },
      { id: "mk_fissao", requer: ["mk_fissil", "mk_multibloco"], objetivo: { tipo: "acao", acao: "mk_fissao", qtd: 1 }, recompensa: [{ item: "cl:contador_geiger", quantidade: 1 }] },
      { id: "mk_turbina", requer: ["mk_fissao"], objetivo: { tipo: "acao", acao: "mk_turbina", qtd: 1 }, recompensa: [{ item: "cl:bobina_eletromagnetica", quantidade: 4 }] },
      { id: "mk_antimateria", requer: ["mk_fissao"], objetivo: { tipo: "ter", item: "cl:pastilha_antimateria", qtd: 1 }, recompensa: [{ item: "minecraft:nether_star", quantidade: 1 }] },
      { id: "mk_fusao", requer: ["mk_turbina"], objetivo: { tipo: "acao", acao: "mk_fusao", qtd: 1 }, recompensa: [{ item: "cl:liga_atomica", quantidade: 8 }] },
      // 1.53.0: Mekanism completo, parte 5 (equipamentos, QIO e Robit)
      { id: "mk_robit", requer: ["mk_teletransporte"], objetivo: { tipo: "acao", acao: "mk_robit", qtd: 1 }, recompensa: [{ item: "cl:lingote_aco", quantidade: 8 }] },
      { id: "mk_qio", requer: ["mk_inducao"], objetivo: { tipo: "acao", acao: "mk_qio", qtd: 1 }, recompensa: [{ item: "cl:unidade_qio_base", quantidade: 1 }] },
      { id: "mk_meka", requer: ["mk_antimateria"], objetivo: { tipo: "ter", item: "cl:ferramenta_meka", qtd: 1 }, recompensa: [{ item: "cl:base_modulo", quantidade: 4 }] },
      { id: "mk_modulo", requer: ["mk_meka"], objetivo: { tipo: "acao", acao: "mk_modulo", qtd: 1 }, recompensa: [{ item: "cl:pastilha_polonio", quantidade: 2 }] },
      { id: "mk_mekasuit", requer: ["mk_modulo"], objetivo: { tipo: "acao", acao: "mk_mekasuit", qtd: 1 }, recompensa: [{ item: "cl:liga_atomica", quantidade: 16 }] },
      { id: "mk_sismico", requer: ["mk_chumbo"], objetivo: { tipo: "acao", acao: "mk_sismico", qtd: 1 }, recompensa: [{ item: "minecraft:iron_ingot", quantidade: 16 }] },
    ],
  },
  {
    id: "mekanism_extra", // 1.7.0: Mekanism Generators e Mekanism Tools
    icone: "cl:gerador_eolico",
    requer: ["me_separador"],
    missoes: [
      { id: "mx_osmio", objetivo: { tipo: "ter", item: "cl:lingote_osmio", qtd: 8 }, recompensa: [{ item: "minecraft:redstone", quantidade: 12 }] },
      { id: "mx_circuito", requer: ["mx_osmio"], objetivo: { tipo: "ter", item: "cl:circuito_controle_basico", qtd: 1 }, recompensa: [{ item: "cl:liga_enriquecida", quantidade: 4 }] },
      { id: "mx_calor", requer: ["mx_osmio"], objetivo: { tipo: "colocar", bloco: "cl:gerador_calor", qtd: 1 }, recompensa: [{ item: "minecraft:coal", quantidade: 16 }] },
      { id: "mx_bio", requer: ["mx_circuito"], objetivo: { tipo: "ter", item: "cl:biocombustivel", qtd: 16 }, recompensa: [{ item: "minecraft:wheat_seeds", quantidade: 16 }] },
      { id: "mx_vento", requer: ["mx_circuito"], objetivo: { tipo: "colocar", bloco: "cl:gerador_eolico", qtd: 1 }, recompensa: [{ item: IDS.sacolaOtima, quantidade: 1 }] },
      { id: "mx_sol", requer: ["mx_circuito"], objetivo: { tipo: "colocar", bloco: "cl:gerador_solar_avancado", qtd: 1 }, recompensa: [{ item: IDS.sacolaEpica, quantidade: 1 }] },
      { id: "mx_paxel", requer: ["mx_osmio"], objetivo: { tipo: "ter", item: "cl:mk_paxel_osmio", qtd: 1 }, recompensa: [{ item: "cl:lingote_osmio", quantidade: 6 }] },
      { id: "mx_armadura", objetivo: { tipo: "ter", item: "cl:mk_peitoral_aco", qtd: 1 }, recompensa: [{ item: "cl:lingote_aco", quantidade: 6 }] },
      { id: "mx_obsidiana", requer: ["mx_paxel"], objetivo: { tipo: "ter", item: "cl:mk_espada_obsidiana", qtd: 1 }, recompensa: [{ item: IDS.sacolaEpica, quantidade: 1 }] },
    ],
  },
  {
    id: "enderio", // 1.8.0: Ender IO
    icone: "cl:fundidora_ligas",
    requer: ["te_estrutura"],
    missoes: [
      { id: "eio_capacitor", objetivo: { tipo: "ter", item: "cl:capacitor_basico", qtd: 1 }, recompensa: [{ item: "minecraft:redstone", quantidade: 8 }] },
      { id: "eio_fundidora", objetivo: { tipo: "colocar", bloco: "cl:fundidora_ligas", qtd: 1 }, recompensa: [{ item: "cl:silicio", quantidade: 4 }] },
      { id: "eio_aco_eletrico", objetivo: { tipo: "ter", item: "cl:ferro_condutor", qtd: 8 }, recompensa: [{ item: "minecraft:glowstone_dust", quantidade: 8 }] },
      { id: "eio_aco_negro", requer: ["eio_fundidora"], objetivo: { tipo: "ter", item: "cl:aco_negro", qtd: 8 }, recompensa: [{ item: "minecraft:obsidian", quantidade: 4 }] },
      { id: "eio_vibrante", requer: ["eio_aco_eletrico"], objetivo: { tipo: "ter", item: "cl:liga_vibrante", qtd: 4 }, recompensa: [{ item: IDS.sacolaOtima, quantidade: 1 }] },
      { id: "eio_banco", requer: ["eio_capacitor"], objetivo: { tipo: "colocar", bloco: "cl:banco_capacitores_basico", qtd: 1 }, recompensa: [{ item: "cl:capacitor_basico", quantidade: 4 }] },
      { id: "eio_ancora", requer: ["eio_aco_negro"], objetivo: { tipo: "acao", acao: "ancora", qtd: 1 }, recompensa: [{ item: "minecraft:ender_pearl", quantidade: 4 }] },
      { id: "eio_painel", requer: ["eio_vibrante"], objetivo: { tipo: "colocar", bloco: "cl:painel_fotovoltaico_vibrante", qtd: 1 }, recompensa: [{ item: IDS.sacolaEpica, quantidade: 1 }] },
      // 1.20.0: Ender IO 9
      { id: "eio_graos", objetivo: { tipo: "ter", item: "cl:graos_infinito", qtd: 4 }, recompensa: [{ item: "minecraft:flint_and_steel", quantidade: 1 }] },
      { id: "eio_almario", requer: ["eio_fundidora"], objetivo: { tipo: "ter", item: "cl:almario", qtd: 4 }, recompensa: [{ item: "minecraft:soul_sand", quantidade: 8 }] },
      { id: "eio_frasco", requer: ["eio_almario"], objetivo: { tipo: "acao", acao: "frasco_alma", qtd: 1 }, recompensa: [{ item: "cl:frasco_alma", quantidade: 1 }] },
      { id: "eio_cabeca", requer: ["eio_aco_negro"], objetivo: { tipo: "acao", acao: "cabeca_ender", qtd: 1 }, recompensa: [{ item: "minecraft:bone", quantidade: 16 }] },
      { id: "eio_fatiar", requer: ["eio_almario"], objetivo: { tipo: "acao", acao: "fatiar", qtd: 1 }, recompensa: [{ item: "cl:silicio", quantidade: 8 }] },
      { id: "eio_vinculador", requer: ["eio_fatiar", "eio_frasco"], objetivo: { tipo: "acao", acao: "vincular", qtd: 1 }, recompensa: [{ item: "minecraft:experience_bottle", quantidade: 8 }] },
      { id: "eio_crisol", requer: ["eio_aco_negro"], objetivo: { tipo: "acao", acao: "crisol", qtd: 1 }, recompensa: [{ item: "minecraft:wheat_seeds", quantidade: 16 }] },
      { id: "eio_motor", requer: ["eio_fatiar", "eio_frasco"], objetivo: { tipo: "acao", acao: "motor_almas", qtd: 1 }, recompensa: [{ item: "cl:balde_destilado_nutrientes", quantidade: 1 }] },
      { id: "eio_gerador", requer: ["eio_vinculador"], objetivo: { tipo: "acao", acao: "gerador_alma", qtd: 1 }, recompensa: [{ item: IDS.sacolaOtima, quantidade: 1 }] },
      { id: "eio_xp", requer: ["eio_almario"], objetivo: { tipo: "acao", acao: "obelisco_xp", qtd: 1 }, recompensa: [{ item: "minecraft:experience_bottle", quantidade: 4 }] },
      { id: "eio_cajado", requer: ["eio_ancora"], objetivo: { tipo: "acao", acao: "cajado_viagem", qtd: 1 }, recompensa: [{ item: "minecraft:ender_pearl", quantidade: 4 }] },
      { id: "eio_estacao", requer: ["eio_fatiar"], objetivo: { tipo: "colocar", bloco: "cl:estacao_agricola", qtd: 1 }, recompensa: [{ item: "minecraft:bone_meal", quantidade: 32 }] },
    ],
  },
  {
    id: "create", // 1.9.0: Create
    icone: "cl:engrenagem",
    requer: ["peneira"],
    missoes: [
      { id: "cr_andesita", objetivo: { tipo: "ter", item: "cl:liga_andesita", qtd: 8 }, recompensa: [{ item: "minecraft:iron_nugget", quantidade: 16 }] },
      { id: "cr_manivela", requer: ["cr_andesita"], objetivo: { tipo: "acao", acao: "manivela", qtd: 1 }, recompensa: [{ item: "cl:eixo", quantidade: 8 }] },
      { id: "cr_mo", requer: ["cr_manivela"], objetivo: { tipo: "ter", item: "cl:farinha", qtd: 8 }, recompensa: [{ item: "minecraft:wheat", quantidade: 16 }] },
      { id: "cr_prensa", requer: ["cr_manivela"], objetivo: { tipo: "ter", item: "cl:chapa_ferro", qtd: 8 }, recompensa: [{ item: "minecraft:iron_ingot", quantidade: 8 }] },
      { id: "cr_latao", requer: ["cr_prensa"], objetivo: { tipo: "ter", item: "cl:lingote_latao", qtd: 4 }, recompensa: [{ item: "cl:lingote_zinco", quantidade: 4 }] },
      { id: "cr_moinho", requer: ["cr_manivela"], objetivo: { tipo: "acao", acao: "moinho16", qtd: 1 }, recompensa: [{ item: IDS.sacolaOtima, quantidade: 1 }] },
      { id: "cr_lavar", requer: ["cr_prensa"], objetivo: { tipo: "acao", acao: "lavar", qtd: 8 }, recompensa: [{ item: IDS.sacolaEpica, quantidade: 1 }] },
    ],
  },
  {
    id: "additions", // 1.11.0: Mekanism Additions e os condutos do Ender IO
    icone: "cl:plastico_vermelho",
    requer: ["me_separador"],
    missoes: [
      { id: "ad_plastico", objetivo: { tipo: "ter", item: "cl:plastico_branco", qtd: 16 }, recompensa: [{ item: "cl:folha_plastico", quantidade: 8 }] },
      { id: "ad_painel", requer: ["ad_plastico"], objetivo: { tipo: "colocar", bloco: "cl:painel_brilhante_branco", qtd: 1 }, recompensa: [{ item: "minecraft:glowstone_dust", quantidade: 8 }] },
      { id: "ad_estrada", requer: ["ad_plastico"], objetivo: { tipo: "colocar", bloco: "cl:estrada_plastico_preto", qtd: 8 }, recompensa: [{ item: "minecraft:slime_ball", quantidade: 4 }] },
      { id: "ad_balao", objetivo: { tipo: "acao", acao: "balao", qtd: 1 }, recompensa: [{ item: "minecraft:string", quantidade: 8 }] },
      { id: "ad_tnt", objetivo: { tipo: "ter", item: "cl:tnt_obsidiana", qtd: 1 }, recompensa: [{ item: "minecraft:obsidian", quantidade: 6 }] },
      { id: "ad_conduto", objetivo: { tipo: "acao", acao: "conduto", qtd: 1 }, recompensa: [{ item: "cl:aglutinante_conduite", quantidade: 16 }] },
      // 1.55.0: a tela da máquina.
      { id: "ad_tela", objetivo: { tipo: "acao", acao: "tela_maquina", qtd: 1 }, recompensa: [{ item: "minecraft:chest", quantidade: 2 }] },
      { id: "esp_maquina", objetivo: { tipo: "acao", acao: "esp_maquina", qtd: 1 }, recompensa: [{ item: "minecraft:hopper", quantidade: 1 }] },
    ],
  },
  {
    id: "farmers", // 1.12.0: Farmer's Delight
    icone: "cl:panela_cozinha",
    requer: ["bancada"],
    missoes: [
      { id: "fd_faca", objetivo: { tipo: "ter", item: "cl:faca_silex", qtd: 1 }, recompensa: [{ item: "cl:semente_repolho", quantidade: 4 }] },
      { id: "fd_cortar", requer: ["fd_faca"], objetivo: { tipo: "acao", acao: "cortar", qtd: 8 }, recompensa: [{ item: "minecraft:bowl", quantidade: 8 }] },
      { id: "fd_panela", objetivo: { tipo: "acao", acao: "cozinhar", qtd: 1 }, recompensa: [{ item: "cl:arroz", quantidade: 8 }] },
      { id: "fd_nutricao", requer: ["fd_panela"], objetivo: { tipo: "acao", acao: "nutricao", qtd: 1 }, recompensa: [{ item: IDS.sacolaOtima, quantidade: 1 }] },
      { id: "fd_caixote", objetivo: { tipo: "colocar", bloco: "cl:caixote_repolho", qtd: 4 }, recompensa: [{ item: "cl:palha", quantidade: 8 }] },
    ],
  },
  {
    id: "quark", // 1.12.0: Quark
    icone: "cl:jaspe_tijolos",
    requer: ["bancada"],
    missoes: [
      { id: "qk_jaspe", objetivo: { tipo: "ter", item: "cl:jaspe", qtd: 16 }, recompensa: [{ item: "minecraft:red_dye", quantidade: 4 }] },
      { id: "qk_colher", objetivo: { tipo: "acao", acao: "qk_colher", qtd: 16 }, recompensa: [{ item: "minecraft:bone_meal", quantidade: 16 }] },
      { id: "qk_picarango", objetivo: { tipo: "acao", acao: "picarango", qtd: 1 }, recompensa: [{ item: "minecraft:diamond", quantidade: 1 }] },
      { id: "qk_corda", objetivo: { tipo: "acao", acao: "corda", qtd: 1 }, recompensa: [{ item: "cl:corda", quantidade: 16 }] },
      { id: "qk_armazem", objetivo: { tipo: "colocar", bloco: "cl:caixote_maca", qtd: 4 }, recompensa: [{ item: IDS.sacolaOtima, quantidade: 1 }] },
    ],
  },
  {
    id: "ie", // 1.13.0: Immersive Engineering
    icone: "cl:forno_coque",
    requer: ["bancada"],
    missoes: [
      { id: "ie_martelo", objetivo: { tipo: "ter", item: "cl:martelo_engenheiro", qtd: 1 }, recompensa: [{ item: "minecraft:clay_ball", quantidade: 16 }] },
      { id: "ie_coque", requer: ["ie_martelo"], objetivo: { tipo: "acao", acao: "ie_coque", qtd: 1 }, recompensa: [{ item: "minecraft:coal", quantidade: 16 }] },
      { id: "ie_creosoto", requer: ["ie_coque"], objetivo: { tipo: "acao", acao: "creosoto", qtd: 1 }, recompensa: [{ item: "cl:semente_canhamo", quantidade: 4 }] },
      { id: "ie_tratada", requer: ["ie_creosoto"], objetivo: { tipo: "ter", item: "cl:tabuas_tratadas", qtd: 16 }, recompensa: [{ item: "minecraft:iron_ingot", quantidade: 8 }] },
      { id: "ie_alto", requer: ["ie_coque"], objetivo: { tipo: "acao", acao: "aco_alto", qtd: 1 }, recompensa: [{ item: "cl:coque", quantidade: 16 }] },
      { id: "ie_vento", requer: ["ie_tratada"], objetivo: { tipo: "acao", acao: "vento", qtd: 1 }, recompensa: [{ item: IDS.sacolaOtima, quantidade: 1 }] },
    ],
  },
  {
    id: "powah", // 1.18.0: Powah! (geradores, células e cabos em 7 níveis; Orbe Energizador)
    icone: "cl:furnator_inicial",
    requer: ["bancada"],
    missoes: [
      { id: "pw_pasta", objetivo: { tipo: "ter", item: "cl:pasta_dieletrica", qtd: 16 }, recompensa: [{ item: "minecraft:clay_ball", quantidade: 8 }] },
      { id: "pw_furnator", requer: ["pw_pasta"], objetivo: { tipo: "colocar", bloco: "cl:furnator_inicial", qtd: 1 }, recompensa: [{ item: "minecraft:coal", quantidade: 16 }] },
      { id: "pw_celula", requer: ["pw_pasta"], objetivo: { tipo: "colocar", bloco: "cl:celula_powah_inicial", qtd: 1 }, recompensa: [{ item: "minecraft:redstone", quantidade: 8 }] },
      { id: "pw_cabo", requer: ["pw_furnator"], objetivo: { tipo: "ter", item: "cl:cabo_powah_inicial", qtd: 12 }, recompensa: [{ item: "minecraft:iron_ingot", quantidade: 4 }] },
      { id: "pw_orbe", requer: ["pw_cabo"], objetivo: { tipo: "acao", acao: "aco_energizado", qtd: 1 }, recompensa: [{ item: "minecraft:gold_ingot", quantidade: 4 }] },
      { id: "pw_termo", requer: ["pw_cabo"], objetivo: { tipo: "acao", acao: "pw_termo", qtd: 1 }, recompensa: [{ item: "minecraft:water_bucket", quantidade: 1 }] },
      { id: "pw_solar", requer: ["pw_orbe"], objetivo: { tipo: "colocar", bloco: "cl:painel_solar_basico", qtd: 1 }, recompensa: [{ item: IDS.sacolaBoa, quantidade: 1 }] },
      { id: "pw_ardente", requer: ["pw_orbe"], objetivo: { tipo: "ter", item: "cl:cristal_ardente", qtd: 1 }, recompensa: [{ item: IDS.sacolaOtima, quantidade: 1 }] },
      // 1.19.0: o resto do Powah!
      { id: "pw_uraninita", requer: ["pw_pasta"], objetivo: { tipo: "ter", item: "cl:uraninita", qtd: 1 }, recompensa: [{ item: "minecraft:gravel", quantidade: 32 }] },
      { id: "pw_reator", requer: ["pw_uraninita", "pw_cabo"], objetivo: { tipo: "acao", acao: "pw_reator", qtd: 1 }, recompensa: [{ item: IDS.sacolaEpica, quantidade: 1 }] },
      { id: "pw_ender", requer: ["pw_cabo"], objetivo: { tipo: "acao", acao: "ender_canal", qtd: 1 }, recompensa: [{ item: "minecraft:ender_pearl", quantidade: 4 }] },
      { id: "pw_bateria", requer: ["pw_cabo"], objetivo: { tipo: "acao", acao: "bateria", qtd: 1 }, recompensa: [{ item: "minecraft:redstone_block", quantidade: 2 }] },
      { id: "pw_raio", requer: ["pw_orbe"], objetivo: { tipo: "acao", acao: "raio", qtd: 1 }, recompensa: [{ item: "minecraft:snowball", quantidade: 8 }] },
    ],
  },
  {
    id: "aircraft", // 1.13.0: Immersive Aircraft
    icone: "cl:biplano",
    requer: ["ie_martelo"],
    missoes: [
      { id: "ia_motor", objetivo: { tipo: "ter", item: "cl:motor_aeronave", qtd: 1 }, recompensa: [{ item: "minecraft:copper_ingot", quantidade: 8 }] },
      { id: "ia_giro", objetivo: { tipo: "acao", acao: "girocoptero", qtd: 1 }, recompensa: [{ item: "minecraft:string", quantidade: 8 }] },
      { id: "ia_biplano", requer: ["ia_motor"], objetivo: { tipo: "acao", acao: "biplano_alto", qtd: 1 }, recompensa: [{ item: "cl:coque", quantidade: 32 }] },
      { id: "ia_dirigivel", requer: ["ia_motor"], objetivo: { tipo: "acao", acao: "voo_lento", qtd: 1 }, recompensa: [{ item: IDS.sacolaEpica, quantidade: 1 }] },
    ],
  },
  {
    id: "mochilas", // 1.14.0: Sophisticated Backpacks e o templo do YUNG's
    icone: "cl:mochila",
    requer: ["ut_pedra"],
    missoes: [
      { id: "sb_base", objetivo: { tipo: "ter", item: "cl:melhoria_base", qtd: 1 }, recompensa: [{ item: "minecraft:leather", quantidade: 8 }] },
      { id: "sb_ima", requer: ["sb_base"], objetivo: { tipo: "acao", acao: "ima_mochila", qtd: 1 }, recompensa: [{ item: "minecraft:ender_pearl", quantidade: 2 }] },
      { id: "sb_comer", requer: ["sb_base"], objetivo: { tipo: "acao", acao: "comer_mochila", qtd: 1 }, recompensa: [{ item: "minecraft:golden_carrot", quantidade: 8 }] },
      { id: "sb_deposito", requer: ["sb_base"], objetivo: { tipo: "acao", acao: "deposito_mochila", qtd: 1 }, recompensa: [{ item: "minecraft:chest", quantidade: 4 }] },
      // 1.25.0: níveis e melhorias novas do Sophisticated Backpacks 3.26.
      { id: "sb_cobre", objetivo: { tipo: "ter", item: "cl:mochila_cobre", qtd: 1 }, recompensa: [{ item: "minecraft:iron_ingot", quantidade: 4 }] },
      { id: "sb_ouro", requer: ["sb_cobre"], objetivo: { tipo: "ter", item: "cl:mochila_ouro", qtd: 1 }, recompensa: [{ item: "minecraft:diamond", quantidade: 4 }] },
      { id: "sb_netherite", requer: ["sb_ouro"], objetivo: { tipo: "ter", item: "cl:mochila_netherite", qtd: 1 }, recompensa: [{ item: IDS.sacolaEpica, quantidade: 1 }] },
      { id: "sb_fornalha", requer: ["sb_base"], objetivo: { tipo: "acao", acao: "fundir_mochila", qtd: 1 }, recompensa: [{ item: "minecraft:coal", quantidade: 16 }] },
      { id: "sb_recarga", requer: ["sb_base"], objetivo: { tipo: "acao", acao: "recarga_mochila", qtd: 1 }, recompensa: [{ item: "minecraft:torch", quantidade: 32 }] },
      { id: "yung_piramide", objetivo: { tipo: "acao", acao: "templo_yung", qtd: 1 }, recompensa: [{ item: IDS.sacolaEpica, quantidade: 1 }] },
      // 1.31.0: a mochila que abre na mão.
      { id: "mochila_mao", objetivo: { tipo: "acao", acao: "mochila_mao", qtd: 1 }, recompensa: [{ item: "minecraft:leather", quantidade: 8 }] },
    ],
  },
  {
    id: "bc8", // 1.43.0: BuildCraft 8
    icone: "cl:enchedor",
    requer: ["bc_petroleo"],
    missoes: [
      { id: "bc8_motor", objetivo: { tipo: "acao", acao: "bc8_motor", qtd: 1 }, recompensa: [{ item: "minecraft:coal", quantidade: 16 }] },
      { id: "bc8_poco", objetivo: { tipo: "acao", acao: "bc8_poco", qtd: 32 }, recompensa: [{ item: "minecraft:iron_ingot", quantidade: 8 }] },
      { id: "bc8_comporta", objetivo: { tipo: "acao", acao: "bc8_comporta", qtd: 1 }, recompensa: [{ item: "minecraft:bucket", quantidade: 4 }] },
      { id: "bc8_enchedor", objetivo: { tipo: "acao", acao: "bc8_enchedor", qtd: 1 }, recompensa: [{ item: IDS.sacolaBoa, quantidade: 1 }] },
    ],
  },
  {
    id: "thermal11", // 1.42.0: Thermal Expansion 11
    icone: "cl:dinamo_stirling",
    requer: ["te_estrutura"],
    missoes: [
      { id: "th11_dinamo", objetivo: { tipo: "acao", acao: "th11_dinamo", qtd: 1 }, recompensa: [{ item: "minecraft:coal", quantidade: 16 }] },
      { id: "th11_lapidario", requer: ["th11_dinamo"], objetivo: { tipo: "acao", acao: "th11_lapidario", qtd: 1 }, recompensa: [{ item: "minecraft:emerald", quantidade: 2 }] },
      { id: "th11_insolador", objetivo: { tipo: "acao", acao: "th11_insolador", qtd: 1 }, recompensa: [{ item: "minecraft:bone_meal", quantidade: 32 }] },
      { id: "th11_pirolisador", objetivo: { tipo: "acao", acao: "th11_pirolisador", qtd: 1 }, recompensa: [{ item: "minecraft:bucket", quantidade: 2 }] },
    ],
  },
  {
    id: "xu2", // 1.40.0: Extra Utilities 2
    icone: "cl:tocha_magnum",
    requer: ["ut_pedra"],
    missoes: [
      { id: "xu2_espinho", objetivo: { tipo: "acao", acao: "xu2_espinho", qtd: 1 }, recompensa: [{ item: "minecraft:iron_ingot", quantidade: 8 }] },
      { id: "xu2_laco", objetivo: { tipo: "acao", acao: "xu2_laco", qtd: 1 }, recompensa: [{ item: "minecraft:lead", quantidade: 2 }] },
      { id: "xu2_lirio", objetivo: { tipo: "acao", acao: "xu2_lirio", qtd: 1 }, recompensa: [{ item: "minecraft:end_stone", quantidade: 16 }] },
      { id: "xu2_orquidea", objetivo: { tipo: "acao", acao: "xu2_orquidea", qtd: 1 }, recompensa: [{ item: "minecraft:redstone", quantidade: 16 }] },
      { id: "xu2_magnum", objetivo: { tipo: "acao", acao: "xu2_magnum", qtd: 1 }, recompensa: [{ item: IDS.sacolaBoa, quantidade: 1 }] },
    ],
  },
  {
    id: "cct", // 1.39.0: CC: Tweaked 1.121
    icone: "cl:monitor",
    requer: ["ut_pedra"],
    missoes: [
      { id: "cct_lenhador", objetivo: { tipo: "acao", acao: "cct_lenhador", qtd: 1 }, recompensa: [{ item: "minecraft:oak_sapling", quantidade: 16 }] },
      { id: "cct_agricultor", objetivo: { tipo: "acao", acao: "cct_agricultor", qtd: 8 }, recompensa: [{ item: "minecraft:bone_meal", quantidade: 32 }] },
      { id: "cct_guarda", objetivo: { tipo: "acao", acao: "cct_guarda", qtd: 1 }, recompensa: [{ item: "minecraft:iron_ingot", quantidade: 8 }] },
      { id: "cct_avancado", objetivo: { tipo: "ter", item: "cl:robo_avancado", qtd: 1 }, recompensa: [{ item: "minecraft:coal_block", quantidade: 16 }] },
      { id: "cct_monitor", objetivo: { tipo: "acao", acao: "cct_monitor", qtd: 1 }, recompensa: [{ item: "minecraft:glass_pane", quantidade: 16 }] },
      { id: "cct_impressora", objetivo: { tipo: "acao", acao: "cct_impressora", qtd: 1 }, recompensa: [{ item: "minecraft:paper", quantidade: 32 }] },
    ],
  },
  {
    id: "ie12", // 1.38.0: Immersive Engineering 12.4
    icone: "cl:gerador_diesel",
    requer: ["ie_martelo"],
    missoes: [
      { id: "ie12_prensa", objetivo: { tipo: "acao", acao: "ie12_prensa", qtd: 1 }, recompensa: [{ item: "cl:placa_aco", quantidade: 4 }] },
      { id: "ie12_salitre", objetivo: { tipo: "acao", acao: "ie12_salitre", qtd: 1 }, recompensa: [{ item: "minecraft:sandstone", quantidade: 32 }] },
      { id: "ie12_biodiesel", requer: ["ie12_salitre"], objetivo: { tipo: "ter", item: "cl:balde_biodiesel", qtd: 1 }, recompensa: [{ item: "minecraft:bucket", quantidade: 4 }] },
      { id: "ie12_diesel", requer: ["ie12_biodiesel"], objetivo: { tipo: "acao", acao: "ie12_diesel", qtd: 1 }, recompensa: [{ item: IDS.sacolaEpica, quantidade: 1 }] },
      { id: "ie12_termo", objetivo: { tipo: "acao", acao: "ie12_termo", qtd: 1 }, recompensa: [{ item: "minecraft:packed_ice", quantidade: 8 }] },
      { id: "ie12_campanula", objetivo: { tipo: "acao", acao: "ie12_campanula", qtd: 1 }, recompensa: [{ item: "minecraft:bone_meal", quantidade: 32 }] },
    ],
  },
  {
    id: "quark4", // 1.37.0: Quark 4.1
    icone: "cl:corindo_violeta",
    requer: ["qk_jaspe"],
    missoes: [
      { id: "qk4_corindo", objetivo: { tipo: "acao", acao: "qk4_corindo", qtd: 1 }, recompensa: [{ item: "minecraft:redstone", quantidade: 16 }] },
      { id: "qk4_lampada", requer: ["qk4_corindo"], objetivo: { tipo: "acao", acao: "qk4_lampada", qtd: 1 }, recompensa: [{ item: "minecraft:glowstone", quantidade: 4 }] },
      { id: "qk4_caixa", objetivo: { tipo: "acao", acao: "qk4_caixa", qtd: 1 }, recompensa: [{ item: IDS.sacolaBoa, quantidade: 1 }] },
      { id: "qk4_banquinho", objetivo: { tipo: "acao", acao: "qk4_banquinho", qtd: 1 }, recompensa: [{ item: "minecraft:white_wool", quantidade: 8 }] },
      { id: "qk4_colher", objetivo: { tipo: "acao", acao: "qk4_colher", qtd: 16 }, recompensa: [{ item: "minecraft:iron_ingot", quantidade: 4 }] },
      { id: "qk4_bolsa", objetivo: { tipo: "acao", acao: "qk4_bolsa", qtd: 32 }, recompensa: [{ item: "minecraft:bone_meal", quantidade: 32 }] },
      { id: "qk4_cocho", objetivo: { tipo: "acao", acao: "qk4_cocho", qtd: 1 }, recompensa: [{ item: "minecraft:wheat", quantidade: 32 }] },
      { id: "qk4_barra", objetivo: { tipo: "acao", acao: "qk4_barra", qtd: 1 }, recompensa: [{ item: "minecraft:piston", quantidade: 4 }] },
      { id: "qk4_nuvem", objetivo: { tipo: "acao", acao: "qk4_nuvem", qtd: 1 }, recompensa: [{ item: "minecraft:glass_bottle", quantidade: 8 }] },
      { id: "qk4_batatinha", objetivo: { tipo: "acao", acao: "qk4_batatinha", qtd: 1 }, recompensa: [{ item: "minecraft:baked_potato", quantidade: 16 }] },
    ],
  },
  {
    id: "extreme", // 1.36.0: Extreme Reactors 2.4
    icone: "cl:controlador_turbina",
    requer: ["peneira"],
    missoes: [
      { id: "er_turbina", objetivo: { tipo: "acao", acao: "er_turbina", qtd: 1 }, recompensa: [{ item: "minecraft:iron_block", quantidade: 4 }] },
      { id: "er_vapor", requer: ["er_turbina"], objetivo: { tipo: "acao", acao: "er_vapor", qtd: 1 }, recompensa: [{ item: IDS.sacolaEpica, quantidade: 1 }] },
      { id: "er_ludicrita", objetivo: { tipo: "acao", acao: "er_ludicrita", qtd: 1 }, recompensa: [{ item: "minecraft:end_crystal", quantidade: 1 }] },
    ],
  },
  {
    id: "waystones2", // 1.35.0: Waystones 26
    icone: "cl:pedra_partilha_ametista",
    requer: ["ut_pedra"],
    missoes: [
      { id: "wy2_partilha", objetivo: { tipo: "acao", acao: "wy2_partilha", qtd: 1 }, recompensa: [{ item: "minecraft:amethyst_shard", quantidade: 8 }] },
      { id: "wy2_placa", objetivo: { tipo: "acao", acao: "wy2_placa", qtd: 1 }, recompensa: [{ item: "cl:fragmento_dormente", quantidade: 2 }] },
      { id: "wy2_pergaminho", objetivo: { tipo: "acao", acao: "wy2_pergaminho", qtd: 1 }, recompensa: [{ item: "cl:pergaminho_vazio", quantidade: 4 }] },
    ],
  },
  {
    id: "farmers2", // 1.34.0: Farmer's Delight 1.3.0
    icone: "cl:torta_maca",
    requer: ["fd_faca"],
    missoes: [
      { id: "fd2_torta", objetivo: { tipo: "acao", acao: "fd2_torta", qtd: 1 }, recompensa: [{ item: "minecraft:apple", quantidade: 8 }] },
      { id: "fd2_banquete", objetivo: { tipo: "acao", acao: "fd2_banquete", qtd: 1 }, recompensa: [{ item: "minecraft:bowl", quantidade: 8 }] },
      { id: "fd2_solo", objetivo: { tipo: "acao", acao: "fd2_solo", qtd: 1 }, recompensa: [{ item: "minecraft:bone_meal", quantidade: 32 }] },
      { id: "fd2_selvagem", objetivo: { tipo: "acao", acao: "fd2_selvagem", qtd: 1 }, recompensa: [{ item: IDS.sacolaBoa, quantidade: 1 }] },
    ],
  },
  {
    id: "jetpacks", // 1.33.0: Iron Jetpacks, TorchMaster e Túmulo
    icone: "cl:jetpack_ferro",
    requer: ["ut_pedra"],
    missoes: [
      { id: "ij_jetpack", objetivo: { tipo: "acao", acao: "ij_voar", qtd: 1 }, recompensa: [{ item: "minecraft:redstone", quantidade: 32 }] },
      { id: "ij_diamante", requer: ["ij_jetpack"], objetivo: { tipo: "ter", item: "cl:jetpack_diamante", qtd: 1 }, recompensa: [{ item: IDS.sacolaLendaria, quantidade: 1 }] },
      { id: "tm_mega", objetivo: { tipo: "acao", acao: "tm_mega", qtd: 1 }, recompensa: [{ item: "minecraft:torch", quantidade: 64 }] },
      { id: "tm_lanterna", objetivo: { tipo: "acao", acao: "tm_lanterna", qtd: 1 }, recompensa: [{ item: "minecraft:glowstone", quantidade: 8 }] },
    ],
  },
  {
    id: "gavetas", // 1.32.0: Iron Chests e Storage Drawers (o id "armazenamento" é do JABBA e AE)
    icone: "cl:bau_ferro",
    requer: ["ut_pedra"],
    missoes: [
      { id: "ic_cobre", objetivo: { tipo: "acao", acao: "ic_cobre", qtd: 1 }, recompensa: [{ item: "minecraft:copper_ingot", quantidade: 8 }] },
      { id: "ic_melhoria", requer: ["ic_cobre"], objetivo: { tipo: "acao", acao: "ic_melhoria", qtd: 1 }, recompensa: [{ item: "minecraft:iron_ingot", quantidade: 8 }] },
      { id: "ic_diamante", requer: ["ic_melhoria"], objetivo: { tipo: "ter", item: "cl:bau_diamante", qtd: 1 }, recompensa: [{ item: IDS.sacolaEpica, quantidade: 1 }] },
      { id: "sd_gaveta", objetivo: { tipo: "acao", acao: "sd_guardar", qtd: 10 }, recompensa: [{ item: "cl:gaveta_2", quantidade: 2 }] },
      { id: "sd_melhoria", requer: ["sd_gaveta"], objetivo: { tipo: "acao", acao: "sd_melhoria", qtd: 1 }, recompensa: [{ item: "minecraft:obsidian", quantidade: 8 }] },
      { id: "sd_compacta", requer: ["sd_gaveta"], objetivo: { tipo: "acao", acao: "sd_compacta", qtd: 1 }, recompensa: [{ item: "minecraft:iron_ingot", quantidade: 9 }] },
      { id: "sd_controlador", requer: ["sd_gaveta"], objetivo: { tipo: "acao", acao: "sd_controlador", qtd: 1 }, recompensa: [{ item: IDS.sacolaOtima, quantidade: 1 }] },
    ],
  },
  {
    id: "artefatos", // 1.31.0: Artifacts
    icone: "cl:nuvem_garrafa",
    requer: ["ut_pedra"],
    missoes: [
      { id: "art_estojo", objetivo: { tipo: "ter", item: "cl:estojo_artefatos", qtd: 1 }, recompensa: [{ item: "minecraft:gold_ingot", quantidade: 4 }] },
      { id: "art_primeiro", objetivo: { tipo: "acao", acao: "art_equipar", qtd: 1 }, recompensa: [{ item: IDS.sacolaBoa, quantidade: 1 }] },
      { id: "art_cinco", requer: ["art_primeiro"], objetivo: { tipo: "acao", acao: "art_diferente", qtd: 5 }, recompensa: [{ item: IDS.sacolaEpica, quantidade: 1 }] },
      { id: "art_cheio", requer: ["art_cinco"], objetivo: { tipo: "acao", acao: "art_cheio", qtd: 1 }, recompensa: [{ item: IDS.sacolaLendaria, quantidade: 1 }] },
    ],
  },
  {
    id: "utilidades", // 1.10.0: Waystones, Backpacks, ComputerCraft, Extra Utilities e Weather2
    icone: "cl:pedra_caminho",
    requer: ["peneira"],
    missoes: [
      { id: "ut_pedra", objetivo: { tipo: "colocar", bloco: "cl:pedra_caminho", qtd: 1 }, recompensa: [{ item: "minecraft:ender_pearl", quantidade: 2 }] },
      { id: "ut_viajar", requer: ["ut_pedra"], objetivo: { tipo: "acao", acao: "waystone", qtd: 1 }, recompensa: [{ item: "cl:pergaminho_retorno", quantidade: 2 }] },
      { id: "ut_mochila", objetivo: { tipo: "ter", item: "cl:mochila", qtd: 1 }, recompensa: [{ item: "minecraft:leather", quantidade: 8 }] },
      { id: "ut_robo", objetivo: { tipo: "ter", item: "cl:robo_minerador", qtd: 1 }, recompensa: [{ item: "minecraft:coal", quantidade: 16 }] },
      { id: "ut_tunel", requer: ["ut_robo"], objetivo: { tipo: "acao", acao: "robo", qtd: 1 }, recompensa: [{ item: IDS.sacolaOtima, quantidade: 1 }] },
      { id: "ut_lixeira", objetivo: { tipo: "colocar", bloco: "cl:lixeira", qtd: 1 }, recompensa: [{ item: "minecraft:cobblestone", quantidade: 32 }] },
      { id: "ut_varinha", objetivo: { tipo: "acao", acao: "varinha", qtd: 1 }, recompensa: [{ item: "minecraft:obsidian", quantidade: 2 }] },
      { id: "ut_comprimido", objetivo: { tipo: "ter", item: "cl:pedregulho_comprimido_3", qtd: 1 }, recompensa: [{ item: "minecraft:iron_ingot", quantidade: 8 }] },
      { id: "ut_redemoinho", objetivo: { tipo: "acao", acao: "redemoinho", qtd: 1 }, recompensa: [{ item: IDS.sacolaEpica, quantidade: 1 }] },
    ],
  },
  {
    id: "buildcraft", // 1.3.0: BuildCraft (petróleo, refinaria, motor e pedreira)
    icone: "cl:pedreira",
    requer: ["te_estrutura"],
    missoes: [
      { id: "bc_petroleo", objetivo: { tipo: "ter", item: "cl:balde_petroleo", qtd: 1 }, recompensa: [{ item: "minecraft:bucket", quantidade: 3 }] },
      { id: "bc_combustivel", requer: ["bc_petroleo"], objetivo: { tipo: "ter", item: "cl:balde_combustivel", qtd: 1 }, recompensa: [{ item: "cl:engrenagem_ferro", quantidade: 2 }] },
      { id: "bc_motor", requer: ["bc_combustivel"], objetivo: { tipo: "acao", acao: "motor", qtd: 10 }, recompensa: [{ item: IDS.sacolaOtima, quantidade: 1 }] },
      { id: "bc_pedreira", requer: ["bc_motor"], objetivo: { tipo: "acao", acao: "pedreira", qtd: 256 }, recompensa: [{ item: IDS.sacolaEpica, quantidade: 1 }] },
    ],
  },
  {
    id: "galacticraft", // 1.6.0: Galacticraft (só até a Lua)
    icone: "cl:foguete_t1",
    requer: ["bc_petroleo"],
    missoes: [
      { id: "gc_aluminio", objetivo: { tipo: "ter", item: "cl:lingote_aluminio", qtd: 8 }, recompensa: [{ item: "minecraft:redstone", quantidade: 8 }] },
      { id: "gc_compressor", requer: ["gc_aluminio"], objetivo: { tipo: "colocar", bloco: "cl:compressor", qtd: 1 }, recompensa: [{ item: "minecraft:coal", quantidade: 8 }] },
      { id: "gc_placa", objetivo: { tipo: "acao", acao: "placa_reforcada", qtd: 2 }, recompensa: [{ item: "cl:lingote_aco", quantidade: 6 }] },
      { id: "gc_wafer", requer: ["gc_aluminio"], objetivo: { tipo: "ter", item: "cl:wafer_basico", qtd: 3 }, recompensa: [{ item: "cl:silicio", quantidade: 4 }] },
      { id: "gc_oxigenio", requer: ["gc_wafer", "gc_compressor"], objetivo: { tipo: "acao", acao: "encher_tanque", qtd: 1 }, recompensa: [{ item: "cl:lata_estanho", quantidade: 2 }] },
      { id: "gc_equipamento", requer: ["gc_oxigenio"], objetivo: { tipo: "ter", item: "cl:equipamento_oxigenio", qtd: 1 }, recompensa: [{ item: IDS.sacolaOtima, quantidade: 1 }] },
      { id: "gc_foguete", requer: ["gc_placa", "gc_wafer"], objetivo: { tipo: "ter", item: "cl:foguete_t1", qtd: 1 }, recompensa: [{ item: "cl:balde_combustivel", quantidade: 2 }] },
      {
        id: "gc_lancar",
        requer: ["gc_foguete", "gc_equipamento"],
        objetivo: { tipo: "acao", acao: "lua", qtd: 1 },
        recompensa: [{ item: IDS.sacolaEpica, quantidade: 1 }],
        escolha: [{ item: "cl:tanque_oxigenio_medio", quantidade: 1 }, { item: "cl:plataforma_lancamento", quantidade: 9 }],
      },
      { id: "gc_queijo", requer: ["gc_lancar"], objetivo: { tipo: "ter", item: "cl:coalhada_queijo", qtd: 8 }, recompensa: [{ item: "minecraft:golden_apple", quantidade: 1 }] },
      // 1.41.0 (Galacticraft 5): a safira e o basalto da Lua. 1.64.0: só depois de chegar lá (estavam antes do Compressor, e o
      // foguete esperava por coisas que só a Lua tem).
      { id: "gc5_safira", requer: ["gc_lancar"], objetivo: { tipo: "ter", item: "cl:safira_lunar", qtd: 3 }, recompensa: [{ item: "minecraft:diamond", quantidade: 1 }] },
      { id: "gc5_basalto", requer: ["gc5_safira"], objetivo: { tipo: "colocar", bloco: "cl:tijolos_basalto_lunar", qtd: 8 }, recompensa: [{ item: "cl:rocha_lunar", quantidade: 32 }] },
      { id: "gc_volta", requer: ["gc_lancar"], objetivo: { tipo: "acao", acao: "voltar_lua", qtd: 1 }, recompensa: [{ item: IDS.sacolaLendaria, quantidade: 1 }] },
      // 1.6.1: a Lua de verdade e o Núcleo de Salto.
      { id: "gc_bolha", requer: ["gc_oxigenio"], objetivo: { tipo: "colocar", bloco: "cl:distribuidor_oxigenio", qtd: 1 }, recompensa: [{ item: "cl:cilindro_oxigenio", quantidade: 4 }] },
      { id: "gc_evoluidos", requer: ["gc_lancar"], objetivo: { tipo: "matar", familia: "evoluido", qtd: 10 }, recompensa: [{ item: IDS.sacolaOtima, quantidade: 1 }] },
      // 1.17.0: os evoluídos novos do Galacticraft (com traje espacial, como os outros).
      { id: "gc_enderman", requer: ["gc_lancar"], objetivo: { tipo: "matar", familia: "enderman_evoluido", qtd: 1 }, recompensa: [{ item: "minecraft:ender_pearl", quantidade: 2 }] },
      { id: "gc_bruxa", requer: ["gc_lancar"], objetivo: { tipo: "matar", familia: "bruxa_evoluida", qtd: 1 }, recompensa: [{ item: "minecraft:glass_bottle", quantidade: 4 }, { item: IDS.sacolaBoa, quantidade: 1 }] },
      { id: "gc_base", requer: ["gc_lancar"], objetivo: { tipo: "acao", acao: "base_lua", qtd: 1 }, recompensa: [{ item: "minecraft:torch", quantidade: 16 }] },
      { id: "gc_chefe", requer: ["gc_base"], objetivo: { tipo: "acao", acao: "chefe_lua", qtd: 1 }, recompensa: [{ item: IDS.sacolaEpica, quantidade: 1 }] },
      { id: "gc_nucleo", requer: ["gc_chefe"], objetivo: { tipo: "ter", item: "cl:nucleo_salto", qtd: 1 }, recompensa: [{ item: "cl:balde_combustivel", quantidade: 1 }] },
      // 1.55.0: Vila Lunar, Ruínas Lunares e as outras masmorras da Lua (Galacticraft 5).
      { id: "gc_vila", requer: ["gc_lancar"], objetivo: { tipo: "acao", acao: "vila_lua", qtd: 1 }, recompensa: [{ item: "cl:safira_lunar", quantidade: 4 }] },
      { id: "gc_aldeao", requer: ["gc_vila"], objetivo: { tipo: "acao", acao: "aldeao_lua", qtd: 1 }, recompensa: [{ item: "cl:safira_lunar", quantidade: 3 }] },
      { id: "gc_ruinas", requer: ["gc_lancar"], objetivo: { tipo: "acao", acao: "ruinas_lua", qtd: 1 }, recompensa: [{ item: IDS.sacolaBoa, quantidade: 1 }] },
      { id: "gc_estanho", requer: ["gc_vila"], objetivo: { tipo: "colocar", bloco: "cl:decoracao_estanho", qtd: 16 }, recompensa: [{ item: "cl:placa_estanho", quantidade: 4 }] },
      { id: "gc_chefes", requer: ["gc_chefe"], objetivo: { tipo: "acao", acao: "chefe_lua", qtd: 3 }, recompensa: [{ item: IDS.sacolaLendaria, quantidade: 1 }] },
      {
        id: "gc_instalar",
        requer: ["gc_nucleo"],
        objetivo: { tipo: "acao", acao: "nucleo_salto", qtd: 1 },
        recompensa: [{ item: IDS.sacolaLendaria, quantidade: 1 }],
        escolha: [{ item: "minecraft:diamond_block", quantidade: 1 }, { item: "minecraft:totem_of_undying", quantidade: 1 }],
      },
    ],
  },
  {
    id: "armazenamento", // Fase 18: JABBA, AutoPackager, Applied Energistics
    icone: "cl:barril_armazenamento",
    requer: ["te_estrutura"],
    missoes: [
      { id: "ar_barril", objetivo: { tipo: "acao", acao: "barril_mil", qtd: 1 }, recompensa: [{ item: "cl:upgrade_armazenamento", quantidade: 1 }] },
      { id: "ar_upgrade", requer: ["ar_barril"], objetivo: { tipo: "acao", acao: "barril_upgrade", qtd: 1 }, recompensa: [{ item: "minecraft:iron_ingot", quantidade: 8 }] },
      { id: "ar_carrinho", requer: ["ar_barril"], objetivo: { tipo: "acao", acao: "carrinho", qtd: 1 }, recompensa: [{ item: IDS.sacolaBoa, quantidade: 1 }] },
      { id: "ar_empacotar", requer: ["ar_barril"], objetivo: { tipo: "acao", acao: "empacotar", qtd: 64 }, recompensa: [{ item: "minecraft:redstone", quantidade: 16 }] },
      { id: "ar_certus", objetivo: { tipo: "ter", item: "cl:cristal_certus", qtd: 4 }, recompensa: [{ item: "minecraft:lapis_lazuli", quantidade: 8 }] },
      { id: "ar_autocraft", requer: ["ar_certus"], objetivo: { tipo: "acao", acao: "autocraft", qtd: 1 }, recompensa: [{ item: "cl:padrao_me_vazio", quantidade: 4 }] },
      { id: "ar_celula", requer: ["ar_certus"], objetivo: { tipo: "acao", acao: "celula_me", qtd: 1 }, recompensa: [{ item: IDS.sacolaOtima, quantidade: 1 }] },
      {
        id: "ar_sem_fio",
        requer: ["ar_celula"],
        objetivo: { tipo: "acao", acao: "sem_fio", qtd: 1 },
        recompensa: [{ item: IDS.sacolaEpica, quantidade: 1 }],
        escolha: [{ item: "cl:celula_me_4k", quantidade: 1 }, { item: "minecraft:diamond", quantidade: 3 }],
      },
      // 1.22.0: Applied Energistics 2 de hoje
      { id: "ae2_prensa", requer: ["ar_certus"], objetivo: { tipo: "colocar", bloco: "cl:inscritor", qtd: 1 }, recompensa: [{ item: "minecraft:iron_block", quantidade: 2 }] },
      { id: "ae2_logico", requer: ["ae2_prensa"], objetivo: { tipo: "acao", acao: "ae2_logico", qtd: 1 }, recompensa: [{ item: "cl:silicio", quantidade: 8 }] },
      { id: "ae2_fluix", requer: ["ar_certus"], objetivo: { tipo: "acao", acao: "ae2_fluix", qtd: 1 }, recompensa: [{ item: "minecraft:quartz", quantidade: 8 }] },
      { id: "ae2_256k", requer: ["ar_celula"], objetivo: { tipo: "ter", item: "cl:celula_me_256k", qtd: 1 }, recompensa: [{ item: IDS.sacolaEpica, quantidade: 1 }] },
    ],
  },
  {
    id: "mfr", // Fase 19: MineFactory Reloaded
    icone: "cl:colheitadeira",
    requer: ["te_estrutura"],
    missoes: [
      { id: "mf_resina", objetivo: { tipo: "ter", item: "cl:resina", qtd: 8 }, recompensa: [{ item: "minecraft:coal", quantidade: 8 }] },
      { id: "mf_plastico", requer: ["mf_resina"], objetivo: { tipo: "ter", item: "cl:folha_plastico", qtd: 8 }, recompensa: [{ item: IDS.sacolaBoa, quantidade: 1 }] },
      { id: "mf_plantar", requer: ["mf_plastico"], objetivo: { tipo: "acao", acao: "mf_plantar", qtd: 32 }, recompensa: [{ item: "cl:fertilizante", quantidade: 8 }] },
      { id: "mf_colher", requer: ["mf_plastico"], objetivo: { tipo: "acao", acao: "mf_colher", qtd: 64 }, recompensa: [{ item: "cl:semente_arroz", quantidade: 4 }] },
      { id: "mf_triturar", requer: ["mf_plastico"], objetivo: { tipo: "acao", acao: "mf_triturar", qtd: 10 }, recompensa: [{ item: IDS.sacolaOtima, quantidade: 1 }] },
      { id: "mf_fertilizante", requer: ["mf_plastico"], objetivo: { tipo: "acao", acao: "mf_fertilizante", qtd: 8 }, recompensa: [{ item: "minecraft:bone_block", quantidade: 4 }] },
      { id: "mf_alcance", requer: ["mf_plantar"], objetivo: { tipo: "acao", acao: "alcance", qtd: 1 }, recompensa: [{ item: IDS.sacolaOtima, quantidade: 1 }] },
    ],
  },
  {
    id: "pneumatic", // Fase 20: PneumaticCraft
    icone: "cl:compressor_ar",
    requer: ["te_estrutura"],
    missoes: [
      { id: "pn_compressor", objetivo: { tipo: "acao", acao: "pressao2", qtd: 1 }, recompensa: [{ item: "minecraft:coal_block", quantidade: 2 }] },
      // 1.44.0: PneumaticCraft: Repressurized 8.2.
      { id: "pnc_pressao10", requer: ["pn_compressor"], objetivo: { tipo: "acao", acao: "pnc_pressao10", qtd: 1 }, recompensa: [{ item: "cl:lingote_ferro_comprimido", quantidade: 8 }] },
      { id: "pnc_liquido", requer: ["pn_compressor"], objetivo: { tipo: "acao", acao: "pnc_liquido", qtd: 1 }, recompensa: [{ item: "minecraft:bucket", quantidade: 4 }] },
      { id: "pnc_gelo_azul", objetivo: { tipo: "ter", item: "minecraft:blue_ice", qtd: 1 }, recompensa: [{ item: "minecraft:packed_ice", quantidade: 16 }] },
      { id: "pn_camara", requer: ["pn_compressor"], objetivo: { tipo: "acao", acao: "camara", qtd: 1 }, recompensa: [{ item: IDS.sacolaBoa, quantidade: 1 }] },
      { id: "pn_ferro", requer: ["pn_camara"], objetivo: { tipo: "acao", acao: "ferro_comprimido", qtd: 8 }, recompensa: [{ item: "minecraft:iron_ingot", quantidade: 8 }] },
      { id: "pn_eletronica", requer: ["pn_ferro"], objetivo: { tipo: "acao", acao: "eletronica", qtd: 2 }, recompensa: [{ item: IDS.sacolaOtima, quantidade: 1 }] },
      {
        id: "pn_diamante",
        requer: ["pn_camara"],
        objetivo: { tipo: "acao", acao: "diamante_carvao", qtd: 1 },
        recompensa: [{ item: IDS.sacolaEpica, quantidade: 1 }],
        escolha: [{ item: "minecraft:coal_block", quantidade: 8 }, { item: "cl:tubo_pressao_avancado", quantidade: 8 }],
      },
    ],
  },
  {
    id: "sync", // Fase 21: Sync
    icone: "cl:armazem_corpos",
    requer: ["pn_compressor"],
    missoes: [
      { id: "sy_nucleo", objetivo: { tipo: "ter", item: "cl:nucleo_sync", qtd: 1 }, recompensa: [{ item: "minecraft:golden_apple", quantidade: 1 }] },
      { id: "sy_corpo", requer: ["sy_nucleo"], objetivo: { tipo: "acao", acao: "corpo_criado", qtd: 1 }, recompensa: [{ item: IDS.sacolaOtima, quantidade: 1 }] },
      { id: "sy_trocar", requer: ["sy_corpo"], objetivo: { tipo: "acao", acao: "trocar_corpo", qtd: 1 }, recompensa: [{ item: "minecraft:ender_pearl", quantidade: 2 }] },
      { id: "sy_reviver", requer: ["sy_corpo"], objetivo: { tipo: "acao", acao: "reviver_corpo", qtd: 1 }, recompensa: [{ item: IDS.sacolaEpica, quantidade: 1 }] },
    ],
  },
  {
    id: "reator", // Fase 22: Big Reactors
    icone: "cl:controlador_reator",
    requer: ["te_estrutura"],
    missoes: [
      { id: "br_yellorium", objetivo: { tipo: "ter", item: "cl:lingote_yellorium", qtd: 16 }, recompensa: [{ item: "cl:barra_grafite", quantidade: 8 }] },
      { id: "br_controlador", objetivo: { tipo: "ter", item: "cl:controlador_reator", qtd: 1 }, recompensa: [{ item: IDS.sacolaBoa, quantidade: 1 }] },
      { id: "br_reator", requer: ["br_yellorium", "br_controlador"], objetivo: { tipo: "acao", acao: "reator", qtd: 1 }, recompensa: [{ item: IDS.sacolaOtima, quantidade: 1 }] },
      { id: "br_energia", requer: ["br_reator"], objetivo: { tipo: "acao", acao: "reator_10e", qtd: 100 }, recompensa: [{ item: "cl:celula_energia_redstone", quantidade: 1 }] },
      {
        id: "br_blutonio",
        requer: ["br_reator"],
        objetivo: { tipo: "acao", acao: "blutonio", qtd: 1 },
        recompensa: [{ item: IDS.sacolaLendaria, quantidade: 1 }],
        escolha: [{ item: "cl:bloco_grafite", quantidade: 8 }, { item: "cl:lingote_yellorium", quantidade: 8 }],
      },
    ],
  },
  {
    id: "decoracao", // Fase 23: Chisel, BiblioCraft e ChickenChunks
    icone: "cl:cinzel",
    requer: ["tc_padrao"],
    missoes: [
      { id: "dc_cinzel", objetivo: { tipo: "acao", acao: "cinzelar", qtd: 32 }, recompensa: [{ item: "cl:marmore_liso", quantidade: 16 }] },
      // 1.45.0: Chisel 1.18.
      { id: "ch18_diamante", requer: ["dc_cinzel"], objetivo: { tipo: "ter", item: "cl:cinzel_diamante", qtd: 1 }, recompensa: [{ item: "minecraft:diamond", quantidade: 1 }] },
      { id: "ch18_auto", requer: ["dc_cinzel"], objetivo: { tipo: "acao", acao: "ch18_auto", qtd: 16 }, recompensa: [{ item: "minecraft:sandstone", quantidade: 32 }] },
      { id: "ch18_templo", objetivo: { tipo: "colocar", bloco: "cl:templo_tijolos", qtd: 16 }, recompensa: [{ item: "minecraft:cyan_dye", quantidade: 8 }] },
      { id: "dc_marmore", objetivo: { tipo: "ter", item: "cl:marmore", qtd: 32 }, recompensa: [{ item: IDS.sacolaBoa, quantidade: 1 }] },
      { id: "dc_estante", objetivo: { tipo: "acao", acao: "estante", qtd: 1 }, recompensa: [{ item: "minecraft:book", quantidade: 4 }, { item: "minecraft:experience_bottle", quantidade: 8 }] },
      { id: "dc_cabide", objetivo: { tipo: "acao", acao: "cabide", qtd: 1 }, recompensa: [{ item: "minecraft:iron_ingot", quantidade: 8 }] },
      { id: "dc_lampada", objetivo: { tipo: "acao", acao: "lampada_cor", qtd: 1 }, recompensa: [{ item: "minecraft:glowstone_dust", quantidade: 4 }] },
      { id: "dc_carregador", requer: ["dc_cinzel"], objetivo: { tipo: "acao", acao: "carregador", qtd: 1 }, recompensa: [{ item: IDS.sacolaOtima, quantidade: 1 }] },
    ],
  },
  {
    id: "harvestcraft", // Fase 14: Pam's HarvestCraft
    icone: "cl:milho",
    requer: ["peneira"],
    missoes: [
      { id: "hc_tamara", objetivo: { tipo: "acao", acao: "tamara", qtd: 8 }, recompensa: [{ item: "cl:muda_tamareira", quantidade: 1 }, { item: "minecraft:bone_meal", quantidade: 6 }] },
      { id: "hc_colher", objetivo: { tipo: "acao", acao: "colher", qtd: 1 }, recompensa: [{ item: "minecraft:bone_meal", quantidade: 4 }] },
      { id: "hc_colheita", requer: ["hc_colher"], objetivo: { tipo: "acao", acao: "colher", qtd: 10 }, recompensa: [{ item: "cl:semente_tomate", quantidade: 2 }, { item: "cl:semente_cebola", quantidade: 2 }] },
      { id: "hc_panela", objetivo: { tipo: "colocar", bloco: "cl:panela", qtd: 1 }, recompensa: [{ item: "minecraft:brick", quantidade: 4 }] },
      { id: "hc_sal", requer: ["hc_panela"], objetivo: { tipo: "ter", item: "cl:sal", qtd: 4 }, recompensa: [{ item: IDS.aguaBoa, quantidade: 2 }] },
      { id: "hc_caldo", requer: ["hc_panela"], objetivo: { tipo: "ter", item: "cl:caldo", qtd: 1 }, recompensa: [{ item: "minecraft:bone", quantidade: 4 }] },
      { id: "hc_pilao", requer: ["hc_colher"], objetivo: { tipo: "ter", item: "cl:fuba", qtd: 2 }, recompensa: [{ item: "cl:semente_milho", quantidade: 2 }] },
      { id: "hc_tortilha", requer: ["hc_pilao"], objetivo: { tipo: "ter", item: "cl:tortilha", qtd: 2 }, recompensa: [{ item: "cl:semente_feijao", quantidade: 2 }] },
      { id: "hc_suco", objetivo: { tipo: "consumir", item: "cl:suco_cacto", qtd: 1 }, recompensa: [{ item: "cl:semente_fruta_cacto", quantidade: 2 }] },
      // 1.47.0: HarvestCraft 2 (hortas silvestres, árvores frutíferas, Rolo de Massa)
      { id: "hc2_horta", objetivo: { tipo: "acao", acao: "hc2_horta", qtd: 1 }, recompensa: [{ item: "minecraft:bone_meal", quantidade: 8 }] },
      { id: "hc2_rolo", requer: ["hc_panela"], objetivo: { tipo: "colocar", bloco: "cl:rolo", qtd: 1 }, recompensa: [{ item: "cl:semente_canola", quantidade: 2 }] },
      { id: "hc2_macarrao", requer: ["hc2_rolo"], objetivo: { tipo: "ter", item: "cl:macarrao", qtd: 2 }, recompensa: [{ item: "minecraft:wheat", quantidade: 8 }] },
      { id: "hc2_arvore", objetivo: { tipo: "acao", acao: "hc2_arvore", qtd: 1 }, recompensa: [{ item: "minecraft:bone_meal", quantidade: 8 }] },
      { id: "hc2_fruta", requer: ["hc2_arvore"], objetivo: { tipo: "acao", acao: "hc2_fruta", qtd: 10 }, recompensa: [{ item: "minecraft:oak_sapling", quantidade: 2 }] },
      { id: "hc_sopa", requer: ["hc_caldo"], objetivo: { tipo: "consumir", item: "cl:sopa_tomate", qtd: 1 }, recompensa: [{ item: IDS.sacolaComum, quantidade: 1 }] },
      {
        id: "hc_burrito",
        requer: ["hc_tortilha", "hc_sal"],
        objetivo: { tipo: "consumir", item: "cl:burrito", qtd: 1 },
        recompensa: [{ item: IDS.sacolaBoa, quantidade: 1 }],
        escolha: [{ item: "cl:semente_arroz", quantidade: 3 }, { item: "cl:semente_pimenta", quantidade: 3 }, { item: "cl:semente_amendoim", quantidade: 3 }],
      },
    ],
  },
  {
    id: "comida", // Fase 4: comida e vida
    icone: IDS.frutaCacto,
    requer: ["noite"],
    missoes: [
      { id: "capsula", objetivo: { tipo: "acao", acao: "capsula", qtd: 1 }, recompensa: [{ item: "minecraft:glass_bottle", quantidade: 4 }] },
      { id: "garrafa", objetivo: { tipo: "ter", item: IDS.aguaBoa, qtd: 3 }, recompensa: [{ item: "minecraft:bread", quantidade: 4 }] },
      { id: "fruta", objetivo: { tipo: "ter", item: IDS.frutaCacto, qtd: 3 }, recompensa: [{ item: "minecraft:melon_seeds", quantidade: 2 }] },
      { id: "rebanho", objetivo: { tipo: "acao", acao: "procriar", qtd: 1 }, recompensa: [{ item: "minecraft:lead", quantidade: 2 }] },
      { id: "couro", objetivo: { tipo: "ter", item: "minecraft:leather", qtd: 3 }, recompensa: [{ item: "minecraft:iron_ingot", quantidade: 2 }] },
      { id: "despensa", objetivo: { tipo: "ter", item: "minecraft:bread", qtd: 10 }, recompensa: [{ item: "minecraft:sweet_berries", quantidade: 4 }] },
      { id: "criador", objetivo: { tipo: "acao", acao: "procriar", qtd: 5 }, recompensa: [{ item: "minecraft:name_tag", quantidade: 1 }] },
      {
        id: "sinais",
        objetivo: { tipo: "acao", acao: "capsula", qtd: 3 },
        recompensa: [{ item: "minecraft:diamond", quantidade: 1 }],
        escolha: [{ item: IDS.sacolaBoa, quantidade: 1 }, { item: IDS.aguaExcelente, quantidade: 2 }],
      },
      { id: "hidratado", objetivo: { tipo: "consumir", item: IDS.aguaBoa, qtd: 5 }, recompensa: [{ item: IDS.sacolaComum, quantidade: 1 }] },
    ],
  },
  {
    id: "energia", // Fase 5: energia
    icone: IDS.bateria,
    requer: ["ferro"],
    missoes: [
      { id: "painel", objetivo: { tipo: "colocar", bloco: IDS.painelSolar, qtd: 1 }, recompensa: [{ item: "minecraft:redstone", quantidade: 4 }] },
      { id: "bateria", objetivo: { tipo: "colocar", bloco: IDS.bateria, qtd: 1 }, recompensa: [{ item: "minecraft:copper_ingot", quantidade: 4 }] },
      { id: "cabos", objetivo: { tipo: "colocar", bloco: IDS.cabo, qtd: 8 }, recompensa: [{ item: "minecraft:iron_ingot", quantidade: 2 }] },
      { id: "gerador", objetivo: { tipo: "colocar", bloco: IDS.gerador, qtd: 1 }, recompensa: [{ item: "minecraft:coal", quantidade: 8 }] },
      { id: "moinho", objetivo: { tipo: "colocar", bloco: IDS.moinho, qtd: 1 }, recompensa: [{ item: "minecraft:redstone", quantidade: 6 }] },
      {
        id: "peneira_automatica",
        objetivo: { tipo: "colocar", bloco: IDS.peneiraAutomatica, qtd: 1 },
        recompensa: [{ item: "minecraft:iron_ingot", quantidade: 4 }],
      },
      { id: "automacao", objetivo: { tipo: "acao", acao: "peneirar", qtd: 64 }, recompensa: [{ item: "minecraft:gold_ingot", quantidade: 2 }] },
      {
        id: "turbo",
        objetivo: { tipo: "acao", acao: "turbo", qtd: 10 },
        recompensa: [{ item: "minecraft:diamond", quantidade: 1 }],
        escolha: [{ item: IDS.sacolaOtima, quantidade: 1 }, { item: "minecraft:redstone", quantidade: 16 }],
      },
    ],
  },
  {
    id: "exploracao", // Fase 6: exploração e perigos
    icone: IDS.geradorMonstros,
    requer: ["noite"],
    missoes: [
      { id: "cidade", objetivo: { tipo: "acao", acao: "cidade", qtd: 1 }, recompensa: [{ item: "minecraft:torch", quantidade: 16 }] },
      { id: "spawner", objetivo: { tipo: "acao", acao: "spawner", qtd: 1 }, recompensa: [{ item: "minecraft:iron_ingot", quantidade: 4 }] },
      { id: "masmorra", objetivo: { tipo: "acao", acao: "masmorra", qtd: 1 }, recompensa: [{ item: "minecraft:gold_ingot", quantidade: 2 }] },
      // 1.55.0: a Masmorra dos Esqueletos do YUNG's Better Dungeons.
      { id: "yung_masmorra", requer: ["masmorra"], objetivo: { tipo: "acao", acao: "masmorra_esqueletos", qtd: 1 }, recompensa: [{ item: IDS.sacolaOtima, quantidade: 1 }] },
      { id: "destrocos", requer: ["masmorra"], objetivo: { tipo: "acao", acao: "destrocos", qtd: 1 }, recompensa: [{ item: "minecraft:redstone", quantidade: 4 }] },
      { id: "tempestade", objetivo: { tipo: "acao", acao: "tempestade", qtd: 1 }, recompensa: [{ item: IDS.aguaBoa, quantidade: 4 }] },
      { id: "exterminador", objetivo: { tipo: "acao", acao: "spawner", qtd: 5 }, recompensa: [{ item: "minecraft:diamond", quantidade: 1 }] },
      {
        id: "profundezas",
        objetivo: { tipo: "acao", acao: "masmorra_funda", qtd: 1 },
        recompensa: [{ item: "minecraft:golden_apple", quantidade: 1 }],
        escolha: [{ item: IDS.sacolaOtima, quantidade: 1 }, { item: "minecraft:gold_ingot", quantidade: 6 }],
      },
    ],
  },
  {
    id: "deserto", // Fase 7: perigos do deserto
    icone: IDS.coracaoFarao,
    requer: ["cacador"],
    missoes: [
      { id: "mumias", objetivo: { tipo: "matar", familia: "mumia", qtd: 5 }, recompensa: [{ item: "minecraft:gold_ingot", quantidade: 2 }] },
      // O id ficou do escorpião (tirado na 1.1.0); agora são husks.
      { id: "escorpioes", objetivo: { tipo: "matar", familia: "husk", qtd: 5 }, recompensa: [{ item: IDS.aguaBoa, quantidade: 3 }] },
      { id: "golem", objetivo: { tipo: "matar", familia: "golem_areia", qtd: 1 }, recompensa: [{ item: "minecraft:glass", quantidade: 8 }] },
      { id: "faixas", objetivo: { tipo: "ter", item: IDS.faixaMumia, qtd: 4 }, recompensa: [{ item: "minecraft:gold_ingot", quantidade: 2 }] },
      { id: "idolo", objetivo: { tipo: "colocar", bloco: IDS.idolo, qtd: 1 }, recompensa: [{ item: "minecraft:golden_apple", quantidade: 2 }] },
      {
        id: "farao",
        objetivo: { tipo: "matar", familia: "farao", qtd: 1 },
        recompensa: [{ item: "minecraft:diamond", quantidade: 3 }],
        escolha: [{ item: IDS.sacolaEpica, quantidade: 1 }, { item: "minecraft:iron_block", quantidade: 4 }],
      },
    ],
  },
  {
    id: "nave", // Fase 8: consertar a nave
    icone: IDS.motorNave,
    requer: ["painel"],
    missoes: [
      { id: "montadora", objetivo: { tipo: "colocar", bloco: IDS.montadora, qtd: 1 }, recompensa: [{ item: "minecraft:redstone", quantidade: 8 }] },
      { id: "terminal", objetivo: { tipo: "colocar", bloco: IDS.terminal, qtd: 1 }, recompensa: [{ item: "minecraft:chest", quantidade: 4 }] },
      { id: "placas", objetivo: { tipo: "ter", item: IDS.placaCasco, qtd: 4 }, recompensa: [{ item: "minecraft:copper_ingot", quantidade: 6 }] },
      { id: "casco", objetivo: { tipo: "acao", acao: "reparo_casco", qtd: 1 }, recompensa: [{ item: "minecraft:iron_ingot", quantidade: 8 }] },
      { id: "circuitos", objetivo: { tipo: "ter", item: IDS.circuito, qtd: 4 }, recompensa: [{ item: "minecraft:gold_ingot", quantidade: 3 }] },
      { id: "computador", objetivo: { tipo: "acao", acao: "reparo_computador", qtd: 1 }, recompensa: [{ item: "minecraft:diamond", quantidade: 1 }] },
      { id: "combustivel", objetivo: { tipo: "acao", acao: "reparo_combustivel", qtd: 1 }, recompensa: [{ item: IDS.aguaExcelente, quantidade: 4 }] },
      {
        id: "motor",
        objetivo: { tipo: "acao", acao: "reparo_motor", qtd: 1 },
        recompensa: [{ item: "minecraft:golden_apple", quantidade: 2 }],
        escolha: [{ item: IDS.sacolaLendaria, quantidade: 1 }, { item: "minecraft:diamond", quantidade: 8 }],
      },
    ],
  },
  {
    id: "final", // Fase 10: a decolagem e o modo infinito
    icone: IDS.painelNave,
    requer: ["motor"],
    missoes: [
      {
        id: "fn_decolar",
        objetivo: { tipo: "acao", acao: "decolar", qtd: 1 },
        recompensa: [{ item: IDS.sacolaLendaria, quantidade: 1 }],
        escolha: [{ item: "minecraft:diamond_block", quantidade: 2 }, { item: "minecraft:enchanted_golden_apple", quantidade: 1 }],
      },
      { id: "fn_noites", requer: ["fn_decolar"], objetivo: { tipo: "noites", qtd: 30 }, recompensa: [{ item: IDS.sacolaLendaria, quantidade: 1 }] },
      { id: "fn_reator", requer: ["fn_decolar"], objetivo: { tipo: "acao", acao: "reator_10e", qtd: 1000 }, recompensa: [{ item: "cl:bloco_yellorium", quantidade: 4 }] },
      { id: "fn_me", requer: ["fn_decolar"], objetivo: { tipo: "ter", item: "cl:celula_me_64k", qtd: 1 }, recompensa: [{ item: IDS.sacolaEpica, quantidade: 2 }] },
      { id: "fn_corpos", requer: ["fn_decolar"], objetivo: { tipo: "acao", acao: "corpo_criado", qtd: 3 }, recompensa: [{ item: IDS.sacolaEpica, quantidade: 1 }] },
    ],
  },
  {
    id: "extras", // 1.2.0: ideias do projeto (bússola do avião, saco de dormir, meteoritos) e a Caixa de Entrega
    icone: "cl:bussola_aviao",
    requer: ["montadora"],
    missoes: [
      { id: "ex_bussola", objetivo: { tipo: "ter", item: "cl:bussola_aviao", qtd: 1 }, recompensa: [{ item: "minecraft:torch", quantidade: 8 }] },
      { id: "ex_saco", objetivo: { tipo: "acao", acao: "saco_dormir", qtd: 1 }, recompensa: [{ item: "minecraft:string", quantidade: 6 }] },
      { id: "ex_meteorito", objetivo: { tipo: "quebrar", bloco: "cl:meteorito", qtd: 4 }, recompensa: [{ item: IDS.sacolaOtima, quantidade: 1 }] },
      { id: "ex_blaze", objetivo: { tipo: "matar", familia: "blaze", qtd: 4 }, recompensa: [{ item: "minecraft:blaze_rod", quantidade: 2 }] },
      { id: "ex_entrega", objetivo: { tipo: "colocar", bloco: "cl:caixa_entrega", qtd: 1 }, recompensa: [{ item: "minecraft:chest", quantidade: 2 }] },
      { id: "ob_asa", objetivo: { tipo: "acao", acao: "asa_delta", qtd: 1 }, recompensa: [{ item: "minecraft:leather", quantidade: 4 }] },
      { id: "ob_elevador", objetivo: { tipo: "acao", acao: "elevador", qtd: 1 }, recompensa: [{ item: "minecraft:ender_pearl", quantidade: 1 }] },
      { id: "ob_tumulo", objetivo: { tipo: "acao", acao: "tumulo", qtd: 1 }, recompensa: [{ item: "minecraft:bone", quantidade: 4 }] },
    ],
  },
  {
    id: "equipamento", // Fase 11: Diário 2.0, Catálogo e organizador
    icone: IDS.catalogo,
    requer: [],
    missoes: [
      { id: "catalogo", objetivo: { tipo: "ter", item: IDS.catalogo, qtd: 1 }, recompensa: [{ item: IDS.sacolaComum, quantidade: 1 }] },
      { id: "organizar", objetivo: { tipo: "acao", acao: "organizar", qtd: 1 }, recompensa: [{ item: IDS.sacolaComum, quantidade: 1 }] },
      {
        id: "sacolas",
        objetivo: { tipo: "acao", acao: "sacola", qtd: 3 },
        recompensa: [],
        escolha: [{ item: "minecraft:iron_ingot", quantidade: 4 }, { item: "minecraft:copper_ingot", quantidade: 8 }, { item: IDS.aguaBoa, quantidade: 3 }],
      },
      { id: "sucata", objetivo: { tipo: "entregar", item: "minecraft:iron_nugget", qtd: 18 }, recompensa: [{ item: IDS.sacolaBoa, quantidade: 1 }] },
    ],
  },
];

export const MISSOES: ReadonlyArray<Missao> = CAPITULOS.flatMap((c) =>
  c.missoes.map((m, k) => ({ ...m, cap: c.id, requer: m.requer ?? (k === 0 ? c.requer : [c.missoes[k - 1].id]) })),
);
export const MISSAO_POR_ID: ReadonlyMap<string, Missao> = new Map(MISSOES.map((m) => [m.id, m]));

// Ordem da lista única das versões até a 0.16 (o progresso era o índice nela): só para migrar.
export const ORDEM_V1: ReadonlyArray<string> = [
  "condensador", "agua", "muda", "lenha", "bancada", "picareta", "forno", "ferro", "noite", "cacador", "trigo", "papel",
  "peneira", "garimpo", "argila", "compostor", "adubo", "condensador_avancado", "estufa", "fazenda", "capsula", "garrafa",
  "fruta", "rebanho", "couro", "despensa", "criador", "sinais", "painel", "bateria", "cabos", "gerador", "moinho",
  "peneira_automatica", "automacao", "turbo", "cidade", "spawner", "masmorra", "destrocos", "tempestade", "exterminador",
  "profundezas", "mumias", "escorpioes", "golem", "faixas", "idolo", "farao", "montadora", "terminal", "placas", "casco",
  "circuitos", "computador", "combustivel", "motor",
];
