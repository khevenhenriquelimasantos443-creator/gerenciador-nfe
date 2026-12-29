// Ponto de entrada do Behavior Pack. Cada fase registra seus módulos aqui.
import { system, world } from "@minecraft/server";
import { compostor } from "./blocos/compostor.js";
import { condensadorAgua, condensadorAvancado } from "./blocos/condensador.js";
import { bateria, gerador, moinho, painelSolar, peneiraAutomatica } from "./blocos/energia.js";
import { estufa } from "./blocos/estufa.js";
import { geradorMonstros, registrarGeradorMonstros } from "./blocos/gerador_monstros.js";
import { barril } from "./blocos/barril.js";
import { cadinho } from "./blocos/cadinho.js";
import { montadora } from "./blocos/montadora.js";
import { folhaInfestada, registrarNihilo } from "./blocos/nihilo.js";
import { planta, registrarPlantacao } from "./blocos/plantacao.js";
import { registrarFerramentas } from "./tinkers/ferramenta.js";
import { bigornaComp, construtorPecasComp, estacaoFerramentasComp, mesaModificadoresComp, mesaMoldesComp, registrarTesteModificadores } from "./tinkers/mesas.js";
import { registrarLimpezaTelasTinkers } from "./tinkers/telas_tc.js";
import { registrarEspacos } from "./maquinas/espacos.js";
import { registrarVaral, varal } from "./tinkers/varal.js";
import { celulaEnergia, dinamo, extrusora, fornalhaRedstone, fundidoraInducao, precipitador, pulverizador, registrarThermal, serraria } from "./maquinas/thermal.js";
import { barrilArmazenamento, registrarJabba } from "./armazenamento/jabba.js";
import { bauMe, driveMe, pontoAcesso, registrarAE } from "./armazenamento/ae.js";
import { empacotador, registrarEmpacotador } from "./maquinas/empacotador.js";
import { compressor, interfaceCamara, registrarPneumatic, valvula } from "./maquinas/pneumatic.js";
import { armazemCorpos, construtorCorpos, registrarSync } from "./maquinas/sync.js";
import { cabide, carregador, cinzelAutomatico, estante, guardaItens, luminaria, registrarDecoracao } from "./maquinas/decoracao.js";
import { barraControle, controladorReator, portaAcesso, portaRefrigeracao, registrarReator, reprocessador, tomada } from "./maquinas/reator.js";
import { colheitadeira, colocador, compostadora, esgoto, esteira, fertilizadora, plantadeira, quebrador, rancheiro, registrarMFR, triturador } from "./maquinas/mfr.js";
import { aquecedorComp, baciaComp, fundicaoComp, fusorComp, ligadorComp, mesaComp, registrarFundicao, tanqueComp, torneiraComp } from "./tinkers/fundicao.js";
import { peneira, registrarPeneira } from "./blocos/peneira.js";
import { terminal } from "./blocos/terminal.js";
import { registrarCatalogo } from "./catalogo/catalogo.js";
import { registrarFaltantes } from "./catalogo/faltantes.js";
import { IDS, VERSAO } from "./config.js";
import { registrarBoasVindas } from "./jogador/boas_vindas.js";
import { registrarAguas } from "./jogador/aguas.js";
import { registrarAmbiente } from "./jogador/ambiente.js";
import { registrarFome } from "./jogador/fome.js";
import { registrarComandos } from "./jogador/comandos.js";
import { registrarHud } from "./jogador/hud.js";
import { registrarOrganizador } from "./jogador/organizador.js";
import { registrarSede } from "./jogador/sede.js";
import { registrarTemperatura } from "./jogador/temperatura.js";
import { registrarCapsulas } from "./mundo/capsulas.js";
import { registrarMusica } from "./jogador/musica.js";
import { idoloAmaldicoado, registrarFarao } from "./mundo/farao.js";
import { registrarMonstros } from "./mundo/monstros.js";
import { registrarVitrine } from "./jogador/vitrine.js";
import { marcoPonto, registrarPontos } from "./mundo/pontos.js";
import { painelNave } from "./mundo/reparo.js";
import { registrarDecolagem } from "./mundo/decolagem.js";
import { registrarSemNether } from "./mundo/nether.js";
import { registrarEnergiaExtra, tesseract, torreDefesa } from "./maquinas/energia_extra.js";
import { montadorMolecular, registrarAutocraft } from "./armazenamento/autocraft.js";
import { cachoTamaras, mudaTamareira, registrarTamareira } from "./harvest/tamareira.js";
import { frutoHc, hortaHc, mudaHc, registrarHc2 } from "./harvest/hc2.js";
import { quimicaComp, registrarMekanismQuimica, tanqueComp as tanqueMkComp } from "./maquinas/mekanism_quimica.js";
import { caixaEntrega, registrarEntrega } from "./missoes/entrega.js";
import { registrarVariedade } from "./jogador/variedade.js";
import { registrarCaldeirao } from "./jogador/caldeirao.js";
import { registrarExtras } from "./mundo/extras.js";
import { bomba, motor, pedreira, refinaria, registrarBuildcraft } from "./maquinas/buildcraft.js";
import { componenteElevador, registrarOpenBlocks, tumulo } from "./jogador/openblocks.js";
import { evaporador, registrarMekanism, separador } from "./maquinas/mekanism.js";
import { COMPONENTES_MK10, fabricaComp, infusor10, injecao10, purificacao10, registrarMekanism10, triturador10 } from "./maquinas/mekanism10.js";
import { registrarMelhorias } from "./maquinas/mekanism_upgrades.js";
import { registrarMekanismUtilidades, transmissorComp, utilComp } from "./maquinas/mekanism_utilidades.js";
import { pecaEstrutura, registrarMultiblocos } from "./maquinas/mekanism_multiblocos.js";
import { nuclearComp, registrarNuclear } from "./maquinas/mekanism_nuclear.js";
import { registrarRadiacao } from "./maquinas/mekanism_radiacao.js";
import { estacaoComp, registrarEquipamentos } from "./maquinas/mekanism_equipamentos.js";
import { qioComp, registrarQio } from "./maquinas/mekanism_qio.js";
import { registrarRobit } from "./maquinas/mekanism_robit.js";
import { registrarTempestade } from "./mundo/tempestade.js";
import { registrarMissoes } from "./missoes/diario.js";
import { registrarHordaNoturna } from "./mundo/horda_noturna.js";
import { registrarNatural } from "./mundo/natural.js";
import { registrarRelevo } from "./mundo/relevo.js";
import { registroCompleto } from "./util/componentes.js";
import { comPerfil, registrarPerfil } from "./util/perfil.js";
import { registrarRede } from "./util/rede.js";
import { bancadaNasa, carregador as carregadorCombustivel, coletor, compressor as compressorGC, compressorEletrico, compressorOxigenio, distribuidor, fabricador, registrarMaquinasGC } from "./galacticraft/maquinas.js";
import { registrarDimensaoLua, registrarLua } from "./galacticraft/lua.js";
import { registrarEntradas } from "./util/entradas.js";
import { registrarOxigenio } from "./galacticraft/oxigenio.js";
import { registrarFoguete } from "./galacticraft/foguete.js";
import { bauTesouro, registrarBase } from "./galacticraft/base.js";
import { registrarVilaLunar } from "./galacticraft/vila.js";
import { registrarTelas } from "./maquinas/tela.js";
import { registrarMasmorraYung } from "./mundo/masmorra_yung.js";
import { ancora, fundidora, moinhoSag, painel as painelFotovoltaico, registrarEnderIO, stirling } from "./maquinas/enderio.js";
import { COMPONENTES_EIO9, registrarEnderIO9 } from "./maquinas/enderio9.js";
import { cristalBrotandoComp, mudaSlimeComp, slimeCongeladoComp } from "./tinkers/slime.js";
import { registrarArmas } from "./tinkers/armas.js";
import { registrarArtefatos } from "./utilidades/artefatos.js";
import { registrarBancadaCheia } from "./utilidades/bancada_cheia.js";
import { bauGrandeComp, registrarBausGrandes } from "./utilidades/baus_grandes.js";
import { gavetaComp, registrarGavetas } from "./utilidades/gavetas.js";
import { registrarJetpacks } from "./utilidades/jetpacks.js";
import { registrarTurbina, turbina, turbinaParte } from "./maquinas/turbina.js";
import { altoFalanteComp, impressoraComp, monitorComp, registrarCcTweaked } from "./utilidades/cctweaked.js";
import { candelabroComp, espinhoComp, lirioComp, orquideaComp, registrarXu2, tochaMagnumComp } from "./utilidades/xu2.js";
import { dinamoDesencantamento, dinamoGourmand, dinamoLapidario, dinamoMagmatico, dinamoStirling, insolador, pirolisador, registrarThermal11 } from "./maquinas/thermal11.js";
import { comporta, enchedor, marcoComp, motorRedstone, motorStirling, pocoMineracao, registrarBuildcraft8 } from "./maquinas/buildcraft8.js";
import { campanula, espremedorIe, fermentador, geradorDiesel, geradorTermeletrico, prensaMetal, refinariaIe, registrarImmersive12, serrariaIe, trituradorIe } from "./maquinas/immersive12.js";
import { cestoComp, porcoesComp, redeComp, registrarFarmersNovo, soloComp } from "./maquinas/farmers_novo.js";
import { lanternaComp, megaTochaComp, registrarTochas } from "./utilidades/tochas.js";
import { banquinhoComp, batatinhaComp, caixaMonstrosComp, calhaComp, cochoComp, corindoComp, lampadaCristalComp, nuvemComp, registrarQuark4 } from "./utilidades/quark4.js";
import { bauTcComp, punjiComp, registrarExtrasTC } from "./tinkers/extras_tc.js";
import { carregador as carregadorAe, inscritor, registrarAE2 } from "./armazenamento/ae2.js";
import { controlador as controladorVelocidade, fonteGenerica as fonteCinetica, furadeira, manivela, misturador, mo, prensa, registrarCreate, rodas as rodasTrituradoras, ventilador } from "./maquinas/create.js";
import { pedraCaminho, pedraPartilha, pedraPorto, placaDobra, registrarWaystones } from "./utilidades/waystones.js";
import { registrarMochila } from "./utilidades/mochila.js";
import { registrarRobo } from "./utilidades/robo.js";
import { lixeira, registrarExtraUtils } from "./utilidades/extrautils.js";
import { registrarRedemoinho } from "./mundo/redemoinho.js";
import { registrarMekanismAdditions, tntObsidiana } from "./maquinas/mekanism_additions.js";
import { condutoItem, registrarCondutos } from "./maquinas/condutos.js";
import { fogao, panela, registrarFarmers, tabua } from "./maquinas/farmers.js";
import { registrarQuark } from "./utilidades/quark.js";
import { altoForno, dinamoCinetico, fornoCoque, moinhoVento, registrarImmersive, rodaHidraulica } from "./maquinas/immersive.js";
import { registrarAeronaves } from "./utilidades/aeronaves.js";
import { registrarMelhoriasMochila } from "./utilidades/melhorias_mochila.js";
import { registrarTemploYung } from "./mundo/templo_yung.js";
import { registrarFerramentasVanilla } from "./jogador/ferramentas_vanilla.js";
import { registrarJogadores } from "./util/jogadores.js";
import { descarregador as descarregadorPw, ender as enderPw, funil as funilPw, furnator as furnatorPw, magmator as magmatorPw, orbe as orbePw, painelSolar as painelSolarPw, reator as reatorPw, registrarPowah, registrarPowahCompleto, termogerador as termogeradorPw, transmissor as transmissorPw } from "./maquinas/powah.js";
import { geradorBio, geradorCalor, geradorEolico, geradorGas, geradorSolar, geradorSolarAvancado, registrarMekanismExtra } from "./maquinas/mekanism_extra.js";

// 1.16.2: se outra cópia do Pouso Forçado (outra versão) estiver ligada no mesmo mundo, os comandos já existem:
// avisa o jogador ao entrar, em vez de rodar tudo em dobro sem ninguém saber.
let outraCopia = false;
world.afterEvents.playerSpawn.subscribe(({ player }) => {
  if (outraCopia) player.sendMessage({ translate: "cl.duas_versoes", with: [VERSAO] });
});
system.beforeEvents.startup.subscribe(({ blockComponentRegistry: registro, customCommandRegistry, dimensionRegistry }) => {
  try {
    registrarComandos(customCommandRegistry);
  } catch (e) {
    if (!String(e).includes("already registered")) throw e;
    outraCopia = true;
    console.warn(`[Pouso Forçado ${VERSAO}] outra versão do add-on está ligada neste mundo`);
    return;
  }
  registrarDimensaoLua(dimensionRegistry); // 1.6.0: a Lua do Galacticraft
  const blockComponentRegistry = registroCompleto(registro); // 1.64.0: aviso de quebra e medição em todos
  blockComponentRegistry.registerCustomComponent("cl:elevador", componenteElevador); // 1.16.4: onStepOn
  // 1.18.0: Powah!
  blockComponentRegistry.registerCustomComponent("cl:pw_furnator", comPerfil("powah: furnator", furnatorPw));
  blockComponentRegistry.registerCustomComponent("cl:pw_magmator", comPerfil("powah: magmator", magmatorPw));
  blockComponentRegistry.registerCustomComponent("cl:pw_termogerador", comPerfil("powah: termogerador", termogeradorPw));
  blockComponentRegistry.registerCustomComponent("cl:pw_solar", comPerfil("powah: solar", painelSolarPw));
  blockComponentRegistry.registerCustomComponent("cl:pw_orbe", comPerfil("powah: orbe", orbePw));
  blockComponentRegistry.registerCustomComponent("cl:pw_reator", comPerfil("powah: reator", reatorPw));
  blockComponentRegistry.registerCustomComponent("cl:pw_ender", enderPw);
  blockComponentRegistry.registerCustomComponent("cl:pw_descarregador", comPerfil("powah: descarregador", descarregadorPw));
  blockComponentRegistry.registerCustomComponent("cl:pw_funil", comPerfil("powah: funil", funilPw));
  blockComponentRegistry.registerCustomComponent("cl:pw_transmissor", comPerfil("powah: transmissor", transmissorPw));
  // 1.20.0: Ender IO 9
  for (const [id, c] of Object.entries(COMPONENTES_EIO9)) blockComponentRegistry.registerCustomComponent(id, comPerfil(`eio: ${id.slice(7)}`, c));
  // 1.27.0: mundo dos slimes do Tinkers 3.
  blockComponentRegistry.registerCustomComponent("cl:muda_slime", mudaSlimeComp);
  blockComponentRegistry.registerCustomComponent("cl:cristal_brotando", cristalBrotandoComp);
  blockComponentRegistry.registerCustomComponent("cl:slime_congelado", slimeCongeladoComp);
  // 1.30.0: Tinkers 3 parte 5.
  blockComponentRegistry.registerCustomComponent("cl:bigorna", bigornaComp);
  blockComponentRegistry.registerCustomComponent("cl:mesa_modificadores", mesaModificadoresComp);
  blockComponentRegistry.registerCustomComponent("cl:bau_tc", bauTcComp);
  blockComponentRegistry.registerCustomComponent("cl:punji", punjiComp);
  // 1.32.0: Iron Chests e Storage Drawers.
  blockComponentRegistry.registerCustomComponent("cl:bau_grande", bauGrandeComp);
  blockComponentRegistry.registerCustomComponent("cl:gaveta", gavetaComp);
  // 1.43.0: BuildCraft 8.
  for (const [nome, comp] of [["cl:motor_redstone", motorRedstone], ["cl:motor_stirling", motorStirling], ["cl:poco_mineracao", pocoMineracao],
    ["cl:comporta", comporta], ["cl:enchedor", enchedor]] as const)
    blockComponentRegistry.registerCustomComponent(nome, comPerfil(`bc8: ${nome.slice(3)}`, comp));
  blockComponentRegistry.registerCustomComponent("cl:marco", marcoComp);
  // 1.42.0: Thermal Expansion 11.
  for (const [nome, comp] of [["cl:dinamo_stirling", dinamoStirling], ["cl:dinamo_magmatico", dinamoMagmatico], ["cl:dinamo_lapidario", dinamoLapidario],
    ["cl:dinamo_gourmand", dinamoGourmand], ["cl:dinamo_desencantamento", dinamoDesencantamento], ["cl:insolador", insolador], ["cl:pirolisador", pirolisador]] as const)
    blockComponentRegistry.registerCustomComponent(nome, comPerfil(`thermal11: ${nome.slice(3)}`, comp));
  // 1.40.0: Extra Utilities 2.
  for (const [nome, comp] of [["cl:espinho", espinhoComp], ["cl:lirio_ender", lirioComp], ["cl:orquidea", orquideaComp], ["cl:tocha_magnum", tochaMagnumComp], ["cl:candelabro", candelabroComp]] as const)
    blockComponentRegistry.registerCustomComponent(nome, comp);
  // 1.39.0: CC: Tweaked 1.121.
  blockComponentRegistry.registerCustomComponent("cl:monitor", monitorComp);
  blockComponentRegistry.registerCustomComponent("cl:impressora", impressoraComp);
  blockComponentRegistry.registerCustomComponent("cl:alto_falante", altoFalanteComp);
  // 1.38.0: Immersive Engineering 12.4.
  for (const [nome, comp] of [["cl:prensa_metal", prensaMetal], ["cl:triturador_ie", trituradorIe], ["cl:serraria_ie", serrariaIe], ["cl:espremedor_ie", espremedorIe],
    ["cl:fermentador", fermentador], ["cl:refinaria_ie", refinariaIe], ["cl:gerador_diesel", geradorDiesel], ["cl:gerador_termeletrico", geradorTermeletrico], ["cl:campanula", campanula]] as const)
    blockComponentRegistry.registerCustomComponent(nome, comPerfil(`ie12: ${nome.slice(3)}`, comp));
  // 1.37.0: Quark 4.1.
  for (const [nome, comp] of [["cl:corindo", corindoComp], ["cl:lampada_cristal", lampadaCristalComp], ["cl:banquinho", banquinhoComp], ["cl:batatinha", batatinhaComp],
    ["cl:caixa_monstros", caixaMonstrosComp], ["cl:calha_itens", calhaComp], ["cl:cocho", cochoComp], ["cl:nuvem", nuvemComp]] as const)
    blockComponentRegistry.registerCustomComponent(nome, comp);
  // 1.36.0: turbina do Extreme Reactors.
  blockComponentRegistry.registerCustomComponent("cl:turbina", turbina);
  blockComponentRegistry.registerCustomComponent("cl:turbina_parte", turbinaParte);
  // 1.34.0: Farmer's Delight 1.3.0.
  blockComponentRegistry.registerCustomComponent("cl:fd_porcoes", porcoesComp);
  blockComponentRegistry.registerCustomComponent("cl:fd_solo", soloComp);
  blockComponentRegistry.registerCustomComponent("cl:fd_rede", redeComp);
  blockComponentRegistry.registerCustomComponent("cl:fd_cesto", cestoComp);
  // 1.33.0: TorchMaster.
  blockComponentRegistry.registerCustomComponent("cl:tocha_mega", megaTochaComp);
  blockComponentRegistry.registerCustomComponent("cl:lanterna_feral", lanternaComp);
  // O nome do componente é o mesmo ID do bloco (ver "cl:..." em BP/blocks/*.json).
  // comPerfil: o tick de cada máquina entra no /cl:diagnostico.
  blockComponentRegistry.registerCustomComponent(IDS.condensadorAgua, comPerfil(IDS.condensadorAgua, condensadorAgua));
  blockComponentRegistry.registerCustomComponent(IDS.condensadorAvancado, comPerfil(IDS.condensadorAvancado, condensadorAvancado));
  blockComponentRegistry.registerCustomComponent(IDS.peneira, comPerfil(IDS.peneira, peneira));
  blockComponentRegistry.registerCustomComponent(IDS.compostor, comPerfil(IDS.compostor, compostor));
  blockComponentRegistry.registerCustomComponent(IDS.estufa, comPerfil(IDS.estufa, estufa));
  blockComponentRegistry.registerCustomComponent(IDS.painelSolar, comPerfil(IDS.painelSolar, painelSolar));
  blockComponentRegistry.registerCustomComponent(IDS.gerador, comPerfil(IDS.gerador, gerador));
  blockComponentRegistry.registerCustomComponent(IDS.bateria, comPerfil(IDS.bateria, bateria));
  blockComponentRegistry.registerCustomComponent(IDS.peneiraAutomatica, comPerfil(IDS.peneiraAutomatica, peneiraAutomatica));
  blockComponentRegistry.registerCustomComponent(IDS.moinho, comPerfil(IDS.moinho, moinho));
  blockComponentRegistry.registerCustomComponent(IDS.geradorMonstros, comPerfil(IDS.geradorMonstros, geradorMonstros));
  blockComponentRegistry.registerCustomComponent(IDS.idolo, comPerfil(IDS.idolo, idoloAmaldicoado));
  blockComponentRegistry.registerCustomComponent(IDS.montadora, comPerfil(IDS.montadora, montadora));
  blockComponentRegistry.registerCustomComponent(IDS.painelNave, comPerfil(IDS.painelNave, painelNave));
  blockComponentRegistry.registerCustomComponent(IDS.terminal, comPerfil(IDS.terminal, terminal));
  blockComponentRegistry.registerCustomComponent(IDS.barrilMadeira, comPerfil(IDS.barrilMadeira, barril));
  blockComponentRegistry.registerCustomComponent(IDS.barrilPedra, comPerfil(IDS.barrilPedra, barril));
  blockComponentRegistry.registerCustomComponent(IDS.cadinho, comPerfil(IDS.cadinho, cadinho));
  blockComponentRegistry.registerCustomComponent(IDS.folhaInfestada, comPerfil(IDS.folhaInfestada, folhaInfestada));
  blockComponentRegistry.registerCustomComponent("cl:planta", comPerfil("plantação", planta));
  blockComponentRegistry.registerCustomComponent("cl:mesa_moldes", mesaMoldesComp);
  blockComponentRegistry.registerCustomComponent("cl:construtor_pecas", construtorPecasComp);
  blockComponentRegistry.registerCustomComponent("cl:estacao_ferramentas", estacaoFerramentasComp);
  blockComponentRegistry.registerCustomComponent("cl:varal", varal);
  blockComponentRegistry.registerCustomComponent("cl:tesseract", tesseract);
  blockComponentRegistry.registerCustomComponent("cl:montador_molecular", montadorMolecular);
  blockComponentRegistry.registerCustomComponent("cl:muda_tamareira", mudaTamareira);
  blockComponentRegistry.registerCustomComponent("cl:cacho_tamaras", cachoTamaras);
  blockComponentRegistry.registerCustomComponent("cl:horta", hortaHc);
  blockComponentRegistry.registerCustomComponent("cl:muda_hc", mudaHc);
  blockComponentRegistry.registerCustomComponent("cl:fruto_hc", frutoHc);
  blockComponentRegistry.registerCustomComponent("cl:mk_quimica", quimicaComp);
  blockComponentRegistry.registerCustomComponent("cl:mk_tanque", tanqueMkComp);
  blockComponentRegistry.registerCustomComponent("cl:mk_fabrica", fabricaComp);
  blockComponentRegistry.registerCustomComponent("cl:mk_transmissor", transmissorComp);
  blockComponentRegistry.registerCustomComponent("cl:mk_util", utilComp);
  blockComponentRegistry.registerCustomComponent("cl:mk_nuclear", nuclearComp);
  blockComponentRegistry.registerCustomComponent("cl:peca_estrutura", pecaEstrutura);
  blockComponentRegistry.registerCustomComponent("cl:mk_equip", estacaoComp);
  blockComponentRegistry.registerCustomComponent("cl:mk_qio", qioComp);
  blockComponentRegistry.registerCustomComponent("cl:caixa_entrega", caixaEntrega);
  for (const [id, comp] of Object.entries({
    "cl:separador_eletrolitico": separador, "cl:evaporador": evaporador,
    "cl:camara_purificacao": purificacao10, "cl:camara_injecao": injecao10, "cl:infusor_metalurgico": infusor10, // 1.21.0: Mekanism 10
    ...COMPONENTES_MK10,
    "cl:ae2_inscritor": inscritor, "cl:ae2_carregador_ae": carregadorAe, // 1.22.0: AE2
    "cl:bomba": bomba, "cl:refinaria": refinaria, "cl:motor_combustao": motor, "cl:pedreira": pedreira,
  })) blockComponentRegistry.registerCustomComponent(id, comPerfil(id, comp));
  blockComponentRegistry.registerCustomComponent("cl:tumulo", tumulo);
  blockComponentRegistry.registerCustomComponent("cl:torre_defesa", comPerfil("cl:torre_defesa", torreDefesa));
  blockComponentRegistry.registerCustomComponent("cl:fundicao", comPerfil("cl:fundicao", fundicaoComp));
  blockComponentRegistry.registerCustomComponent("cl:tanque_refratario", tanqueComp);
  blockComponentRegistry.registerCustomComponent("cl:torneira", torneiraComp);
  blockComponentRegistry.registerCustomComponent("cl:mesa_fundicao", mesaComp);
  blockComponentRegistry.registerCustomComponent("cl:bacia_fundicao", baciaComp);
  // 1.29.0: Fusor, Aquecedor e Ligador do Tinkers 3.
  blockComponentRegistry.registerCustomComponent("cl:aquecedor", aquecedorComp);
  blockComponentRegistry.registerCustomComponent("cl:fusor", comPerfil("cl:fusor", fusorComp));
  blockComponentRegistry.registerCustomComponent("cl:ligador", comPerfil("cl:ligador", ligadorComp));
  for (const [id, comp] of Object.entries({
    "cl:pulverizador": pulverizador, "cl:fornalha_redstone": fornalhaRedstone, "cl:fundidora_inducao": fundidoraInducao, "cl:serraria": serraria,
    "cl:extrusora_ignea": extrusora, "cl:precipitador_glacial": precipitador, "cl:dinamo_redstone": dinamo,
  })) blockComponentRegistry.registerCustomComponent(id, comPerfil(id, comp));
  blockComponentRegistry.registerCustomComponent("cl:celula_energia", celulaEnergia);
  blockComponentRegistry.registerCustomComponent("cl:barril_armazenamento", comPerfil("cl:barril_armazenamento", barrilArmazenamento));
  blockComponentRegistry.registerCustomComponent("cl:empacotador", comPerfil("cl:empacotador", empacotador));
  blockComponentRegistry.registerCustomComponent("cl:drive_me", driveMe);
  blockComponentRegistry.registerCustomComponent("cl:bau_me", bauMe);
  blockComponentRegistry.registerCustomComponent("cl:ponto_acesso", pontoAcesso);
  blockComponentRegistry.registerCustomComponent("cl:compressor_ar", comPerfil("cl:compressor_ar", compressor));
  blockComponentRegistry.registerCustomComponent("cl:valvula_camara", comPerfil("cl:valvula_camara", valvula));
  blockComponentRegistry.registerCustomComponent("cl:interface_camara", comPerfil("cl:interface_camara", interfaceCamara));
  blockComponentRegistry.registerCustomComponent("cl:construtor_corpos", comPerfil("cl:construtor_corpos", construtorCorpos));
  blockComponentRegistry.registerCustomComponent("cl:armazem_corpos", armazemCorpos);
  blockComponentRegistry.registerCustomComponent("cl:controlador_reator", comPerfil("cl:controlador_reator", controladorReator));
  blockComponentRegistry.registerCustomComponent("cl:barra_controle", barraControle);
  blockComponentRegistry.registerCustomComponent("cl:porta_acesso_reator", portaAcesso);
  blockComponentRegistry.registerCustomComponent("cl:porta_refrigeracao", portaRefrigeracao);
  blockComponentRegistry.registerCustomComponent("cl:tomada_energia", tomada);
  blockComponentRegistry.registerCustomComponent("cl:reprocessador_cianita", comPerfil("cl:reprocessador_cianita", reprocessador));
  blockComponentRegistry.registerCustomComponent("cl:estante", estante);
  blockComponentRegistry.registerCustomComponent("cl:guarda_itens", guardaItens);
  blockComponentRegistry.registerCustomComponent("cl:cabide", cabide);
  blockComponentRegistry.registerCustomComponent("cl:luminaria", luminaria);
  blockComponentRegistry.registerCustomComponent("cl:cinzel_automatico", cinzelAutomatico); // 1.45.0: Chisel 1.18
  blockComponentRegistry.registerCustomComponent("cl:carregador_chunks", carregador);
  for (const [id, comp] of Object.entries({
    "cl:plantadeira": plantadeira, "cl:colheitadeira": colheitadeira, "cl:fertilizadora": fertilizadora, "cl:rancheiro": rancheiro,
    "cl:triturador_monstros": triturador, "cl:esgoto": esgoto, "cl:compostadora": compostadora, "cl:quebrador_blocos": quebrador,
    "cl:colocador_blocos": colocador, "cl:esteira": esteira,
  })) blockComponentRegistry.registerCustomComponent(id, comPerfil(id, comp));
  for (const [id, comp] of Object.entries({
    "cl:compressor": compressorGC, "cl:compressor_eletrico": compressorEletrico, "cl:fabricador_circuitos": fabricador,
    "cl:coletor_oxigenio": coletor, "cl:compressor_oxigenio": compressorOxigenio, "cl:carregador_combustivel": carregadorCombustivel,
    "cl:distribuidor_oxigenio": distribuidor,
  })) blockComponentRegistry.registerCustomComponent(id, comPerfil(id, comp));
  for (const [id, comp] of Object.entries({
    "cl:triturador_mk": triturador10, "cl:gerador_calor": geradorCalor, "cl:gerador_solar_mk": geradorSolar, "cl:gerador_solar_avancado": geradorSolarAvancado,
    "cl:gerador_bio": geradorBio, "cl:gerador_gas": geradorGas, "cl:gerador_eolico": geradorEolico,
    "cl:fundidora_ligas": fundidora, "cl:moinho_sag": moinhoSag, "cl:gerador_stirling": stirling,
    "cl:painel_fotovoltaico": painelFotovoltaico, "cl:painel_fotovoltaico_avancado": painelFotovoltaico, "cl:painel_fotovoltaico_vibrante": painelFotovoltaico,
  })) blockComponentRegistry.registerCustomComponent(id, comPerfil(id, comp));
  for (const [id, comp] of Object.entries({
    "cl:mo": mo, "cl:rodas_trituradoras": rodasTrituradoras, "cl:prensa_mecanica": prensa, "cl:misturador_mecanico": misturador,
    "cl:ventilador": ventilador, "cl:furadeira": furadeira, "cl:roda_dagua": fonteCinetica, "cl:rolamento_moinho": fonteCinetica,
  })) blockComponentRegistry.registerCustomComponent(id, comPerfil(id, comp));
  blockComponentRegistry.registerCustomComponent("cl:manivela", manivela);
  blockComponentRegistry.registerCustomComponent("cl:controlador_velocidade", controladorVelocidade);
  blockComponentRegistry.registerCustomComponent("cl:ancora_viagem", ancora);
  blockComponentRegistry.registerCustomComponent("cl:pedra_caminho", pedraCaminho);
  blockComponentRegistry.registerCustomComponent("cl:pedra_partilha", pedraPartilha); // 1.35.0: Waystones 26
  blockComponentRegistry.registerCustomComponent("cl:pedra_porto", pedraPorto);
  blockComponentRegistry.registerCustomComponent("cl:placa_dobra", placaDobra);
  blockComponentRegistry.registerCustomComponent("cl:conduto_item", comPerfil("cl:conduto_item", condutoItem));
  blockComponentRegistry.registerCustomComponent("cl:tnt_obsidiana", tntObsidiana);
  blockComponentRegistry.registerCustomComponent("cl:panela_cozinha", comPerfil("cl:panela_cozinha", panela));
  blockComponentRegistry.registerCustomComponent("cl:marco_ponto", marcoPonto);
  for (const [id, c] of [["cl:forno_coque", fornoCoque], ["cl:alto_forno", altoForno], ["cl:moinho_vento", moinhoVento], ["cl:roda_hidraulica", rodaHidraulica], ["cl:dinamo_cinetico", dinamoCinetico]] as const)
    blockComponentRegistry.registerCustomComponent(id, comPerfil(id, c));
  blockComponentRegistry.registerCustomComponent("cl:fogao", comPerfil("cl:fogao", fogao));
  blockComponentRegistry.registerCustomComponent("cl:tabua_cortar", tabua);
  blockComponentRegistry.registerCustomComponent("cl:lixeira", comPerfil("cl:lixeira", lixeira));
  blockComponentRegistry.registerCustomComponent("cl:bancada_nasa", bancadaNasa);
  blockComponentRegistry.registerCustomComponent("cl:bau_tesouro", bauTesouro);
});

registrarPerfil();
registrarRede();
registrarBoasVindas();
registrarFerramentasVanilla();
registrarJogadores();
registrarPowah();
registrarPowahCompleto();
registrarHordaNoturna();
registrarRelevo();
registrarNatural();
registrarMissoes();
registrarSede();
registrarTemperatura();
registrarHud();
registrarAguas();
registrarGeradorMonstros();
registrarPontos();
registrarTempestade();
registrarCapsulas();
registrarMusica();
registrarMonstros();
registrarVitrine();
registrarFarao();
registrarCatalogo();
registrarFaltantes(); // 1.63.2: receitas das máquinas que o Catálogo ainda não mostrava
registrarOrganizador();
registrarNihilo();
registrarPeneira();
registrarPlantacao();
registrarFerramentas();
registrarVaral();
registrarFundicao();
registrarThermal();
registrarJabba();
registrarAE();
registrarEmpacotador();
registrarMFR();
registrarPneumatic();
registrarSync();
registrarReator();
registrarDecoracao();
registrarDecolagem();
registrarSemNether();
registrarEnergiaExtra();
registrarAutocraft();
registrarTamareira();
registrarHc2();
registrarMekanismQuimica();
registrarMekanismUtilidades();
registrarMultiblocos();
registrarNuclear();
registrarRadiacao();
registrarEquipamentos();
registrarQio();
registrarRobit();
registrarMelhorias();
registrarEntrega();
registrarVariedade();
registrarCaldeirao();
registrarExtras();
registrarMekanism();
registrarBuildcraft();
registrarOpenBlocks();
registrarAmbiente();
registrarFome();
registrarMaquinasGC();
registrarOxigenio();
registrarEntradas();
registrarLua();
registrarFoguete();
registrarBase();
registrarVilaLunar();
registrarTelas();
registrarMasmorraYung();
registrarMekanismExtra();
registrarEnderIO();
registrarEnderIO9();
registrarArmas(); // 1.28.0: armaduras, escudos, arcos e arremessáveis do Tinkers 3
registrarTesteModificadores();
registrarLimpezaTelasTinkers();
registrarEspacos();
registrarArtefatos(); // 1.31.0: Artifacts (Tela de Artefatos)
registrarBausGrandes(); // 1.32.0: Iron Chests
registrarBancadaCheia(); // 1.64.0: bloco cheio na bancada
registrarGavetas(); // 1.32.0: Storage Drawers
registrarJetpacks(); // 1.33.0: Iron Jetpacks
registrarFarmersNovo(); // 1.34.0: Farmer's Delight 1.3.0
registrarTurbina(); // 1.36.0: Extreme Reactors
registrarTochas(); // 1.33.0: TorchMaster
registrarQuark4(); // 1.37.0: Quark 4.1
registrarImmersive12(); // 1.38.0: Immersive Engineering 12.4
registrarCcTweaked(); // 1.39.0: CC: Tweaked 1.121
registrarXu2(); // 1.40.0: Extra Utilities 2
registrarThermal11(); // 1.42.0: Thermal Expansion 11
registrarBuildcraft8(); // 1.43.0: BuildCraft 8
registrarExtrasTC(); // 1.30.0: livros, ferramentas antigas, cajados, geringonças e baús do Tinkers 3
registrarMekanism10();
registrarAE2();
registrarCreate();
registrarWaystones();
registrarMochila();
registrarRobo();
registrarExtraUtils();
registrarRedemoinho();
registrarMekanismAdditions();
registrarCondutos();
registrarFarmers();
registrarQuark();
registrarImmersive();
registrarAeronaves();
registrarMelhoriasMochila();
registrarTemploYung();
