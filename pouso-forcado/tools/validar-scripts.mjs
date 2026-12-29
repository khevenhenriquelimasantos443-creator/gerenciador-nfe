// Parte do validador que lê o código (scripts/**/*.ts) e as listas compiladas (missões, Catálogo, componentes). Ver validar.mjs.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { join, relative } from "node:path";
import { comApiFalsa } from "./api-falsa.mjs";
import { listaSalva } from "./nomes-salvos.mjs";

const ts = createRequire(import.meta.url)("typescript");
const listar = (p) => readdirSync(p).flatMap((n) => (statSync(join(p, n)).isDirectory() ? listar(join(p, n)) : [join(p, n)]));

// Primeiro argumento destas chamadas: o que ele é.
const CHAMADAS = {
  playSound: "som", spawnParticle: "particula", addEffect: "efeito", removeEffect: "efeito", getEffect: "efeito", setType: "bloco", setBlockType: "bloco",
  getProperty: "propriedade", setProperty: "propriedade", startsWith: "comeco", spawnEntity: "entidade", getState: "estado", withState: "estado", nascerDoAddon: "entidade2", queueMusic: "som", playMusic: "som",
};
// Nomes cl: que não são de nenhum arquivo dos packs: a dimensão da Lua e os eventos de teste (os salvos vêm de nomes_salvos.json).
// Estruturas que o código guarda no mundo: o baú no Carrinho e o bloco na Caixa de Papelão.
const LIVRES = [/^cl:lua$/, /^cl:teste_/, /^cl:carrinho_/, /^cl:cx$/, /^cl:cx_/, /^cl:cofre_/]; // cl:cofre_: estruturas de util/cofre.ts
// Nomes do jogo que as listas oficiais não trazem: escondidos (livro escrito, gigante, ilusionista), câmera livre e
// nomes antigos ou do Java que o código testa ao lado do novo (sem efeito no Bedrock).
const DO_JOGO = new Set(["written_book", "giant", "illusioner", "free", "grass", "dirt_path", "growth", "light_block"]);
const ALTERNATIVOS = new Set(["cl:idade"]); // state testado ao lado do que existe (farmers_novo.ts)

export async function validarScripts(ctx) {
  const { RAIZ, V, VAN, erro, aviso, blocos, entidades, estadosDe, existeItem, existeBloco, existeEntidade, tagsItem, tagsBloco, TEXTOS, usadosLang, imagem, som, particulas, nevoas, estruturas, estruturasUsadas, saquesUsados, json, features } = ctx;
  if (!existsSync(join(RAIZ, "BP/scripts/main.js"))) {
    aviso("scripts não compilados (rode npm run build)", "BP/scripts");
    return "";
  }
  const estados = new Set([...Object.keys(V.estados), ...[...estadosDe.values()].flatMap((e) => Object.keys(e))]);
  const propsDeEntidade = new Set([...entidades.values()].flatMap(({ e }) => Object.keys(e.description.properties ?? {})));
  const nomesDeEvento = new Set([...entidades.values()].flatMap(({ e }) => Object.keys(e.events ?? {})));
  // Nomes de dados salvos: "cl:corpo:*" vale para tudo que começa com cl:corpo:
  const salvos = Object.values(listaSalva()).flatMap((g) => (typeof g === "object" ? Object.keys(g) : [])).map((n) => n.replace(/\*$/, ""));
  const ehSalvo = (t) => salvos.includes(t) || salvos.some((n) => /[:_]$/.test(n) && t.startsWith(n));
  const chavesVanilla = new Set(Object.values(V.itens).map((x) => x[1]));
  const existeTexto = (k) => TEXTOS.has(k) || chavesVanilla.has(k) || /^entity\.(\w+)\.name$/.test(k) && VAN.entidades.has(k.slice(7, -5)) || /^(gui|options|potion|enchantment|effect|commands|death|container|menu|item|tile)\./.test(k) && !k.includes("cl:");

  // -------- as listas compiladas, no Node --------
  const { componentes, comandos, repetidos, missoes, capitulos, quantosEventos, culturas } = await comApiFalsa(async ({ importar, registros }) => {
    const l = await importar("missoes/lista.js");
    const { CULTURAS } = await importar("harvest/gerado.js");
    const r = await registros();
    return { ...r, missoes: l.MISSOES, capitulos: l.CAPITULOS, quantosEventos: r.eventos.length, culturas: CULTURAS };
  });
  // Plantação fora da lista CULTURAS não cresce nem dá colheita (até a 1.63.3 eram 86 das 98).
  const plantadas = new Set(culturas.map((c) => c.planta));
  for (const id of blocos.keys()) if (id.startsWith("cl:planta_") && !plantadas.has(id)) erro("plantação que o código não conhece (não cresce nem dá colheita)", id);
  for (const n of repetidos) erro("componente registrado duas vezes", n);
  const usadosNoJson = new Set();
  for (const [id, { c, perms }] of blocos) {
    for (const comp of [c, ...perms.map((p) => p.components)]) for (const k of Object.keys(comp)) {
      if (!k.startsWith("cl:")) continue;
      usadosNoJson.add(k);
      const x = componentes.get(k);
      if (!x) { erro("bloco usa um componente que o código não registra (o jogo recusa o bloco)", `${id}: ${k}`); continue; }
      if (x.onTick && !c["minecraft:tick"]) erro("componente com onTick num bloco sem minecraft:tick (nunca roda)", `${id}: ${k}`);
      if (x.onEntityFallOn && !c["minecraft:entity_fall_on"]) erro("componente com onEntityFallOn num bloco sem minecraft:entity_fall_on (nunca roda)", `${id}: ${k}`);
      if (x.onRedstoneUpdate && !c["minecraft:redstone_consumer"]) erro("componente com onRedstoneUpdate num bloco sem minecraft:redstone_consumer (nunca roda)", `${id}: ${k}`);
    }
    if (c["minecraft:tick"] && !Object.keys(c).some((k) => componentes.get(k)?.onTick)) aviso("bloco com minecraft:tick sem nenhum componente com onTick (gasta à toa)", id);
  }
  for (const k of componentes.keys()) if (!usadosNoJson.has(k)) aviso("componente registrado que nenhum bloco usa", k);

  // -------- literais do código --------
  const nomesDeProp = new Set(), marcasDeEntidade = new Set();
  const conhecidos = (id) => existeItem(id) || existeBloco(id) || existeEntidade(id) || componentes.has(id) || comandos.includes(id) || estados.has(id) || tagsItem.has(id) || tagsBloco.has(id) || particulas.has(id) || nevoas.has(id) || estruturas.has(id) || features.has(id) || nomesDeEvento.has(id) || ctx.biomasDoAddon.has(id) || marcasDeEntidade.has(id) || nomesDeProp.has(id) || ctx.receitas.has(id);
  const todosIds = [...new Set([...blocos.keys(), ...ctx.itens.keys(), ...entidades.keys(), ...estruturas.keys(), ...estados, ...tagsItem.keys(), ...componentes.keys(), ...nomesDeEvento, ...particulas.keys(), ...features.keys(), ...ctx.receitas.keys(), ...Object.keys(V.itens).map((x) => `minecraft:${x}`), ...Object.keys(V.blocos).map((x) => `minecraft:${x}`), ...V.entidades.map((x) => `minecraft:${x}`)])];
  const chaves = [...TEXTOS.keys()];
  const texturas = [...ctx.imagensDoRP, ...V.texturas];
  const sonsTodos = [...Object.keys(json.get("RP/sounds/sound_definitions.json").sound_definitions), ...V.sons];
  const casar = (padrao, lista) => {
    const re = new RegExp(`^${padrao}$`);
    return lista.filter((x) => re.test(x));
  };
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const fontes = listar(join(RAIZ, "scripts")).filter((a) => a.endsWith(".ts")).map((a) => [relative(RAIZ, a).replaceAll("\\", "/"), ts.createSourceFile(a, readFileSync(a, "utf8"), ts.ScriptTarget.Latest, true)]);
  const nomeDaChamada = (n) => (ts.isPropertyAccessExpression(n.expression) ? n.expression.name.text : ts.isIdentifier(n.expression) ? n.expression.text : "");
  // 1ª volta: nomes livres que o próprio código define (marcas e propriedades salvas).
  for (const [, s] of fontes) {
    const v = (n) => {
      if (ts.isCallExpression(n) && n.arguments[0] && ts.isStringLiteralLike(n.arguments[0])) {
        const f = nomeDaChamada(n);
        if (f === "addTag") marcasDeEntidade.add(n.arguments[0].text);
        if (/^(get|set)DynamicProperty$/.test(f)) nomesDeProp.add(n.arguments[0].text);
      }
      ts.forEachChild(n, v);
    };
    v(s);
  }
  let literais = 0;
  const conferir = (t, onde, contexto) => {
    literais++;
    if (contexto === "som") return som(t, onde);
    if (contexto === "particula") return void (particulas.has(t) ? (particulas.get(t).usado = true) : VAN.particulas.has(t) || erro("partícula que não existe", `${t} (${onde})`));
    if (contexto === "efeito") return void (V.efeitos.includes(t.replace("minecraft:", "")) || erro("efeito que não existe", `${t} (${onde})`));
    if (contexto === "bloco") return void (existeBloco(t) || erro("bloco que não existe no código", `${t} (${onde})`));
    if (contexto === "entidade") return void (existeEntidade(t) || erro("entidade que não existe no código", `${t} (${onde})`));
    if (contexto === "propriedade") return void (propsDeEntidade.has(t) || erro("propriedade que nenhuma entidade tem", `${t} (${onde})`));
    if (contexto === "comeco" && /^(cl|minecraft):./.test(t)) return void (todosIds.some((x) => x.startsWith(t)) || ehSalvo(t) || LIVRES.some((r) => r.test(t)) || erro("começo de nome que nada tem", `${t} (${onde})`));
    if (contexto === "evento") return; // nome de scriptevent: é o próprio código que cria
    if (contexto === "estado") return void (estados.has(t) || erro("estado que nenhum bloco tem", `${t} (${onde})`));
    if (contexto === "texto") return void (usadosLang.add(t), existeTexto(t) || erro("texto que falta (aparece a chave crua no jogo)", `${t} (${onde})`));
    if (/^textures\/[\w/.-]+$/.test(t)) return imagem(t, onde);
    if (/^loot_tables\//.test(t)) return void (saquesUsados.add(t), json.has(`BP/${t}`) || VAN.saque.has(t) || erro("tabela de saque que não existe", `${t} (${onde})`));
    if (/^cl\/[\w/]+$/.test(t) && json.has(`BP/loot_tables/${t}.json`)) return void saquesUsados.add(`loot_tables/${t}.json`);
    if (/^cl\.[a-z0-9_]+(\.[a-z0-9_]+)*$/.test(t)) {
      if (TEXTOS.has(t)) return void usadosLang.add(t);
      if (sonsTodos.includes(t)) return void ctx.sonsUsados.add(t);
      return erro("texto que falta (aparece a chave crua no jogo)", `${t} (${onde})`);
    }
    if (/^(item|tile|entity)\.cl:[\w]+(\.name)?$/.test(t)) return void (usadosLang.add(t), TEXTOS.has(t) || erro("texto que falta (aparece a chave crua no jogo)", `${t} (${onde})`));
    if (estruturas.has(t)) estruturasUsadas.add(t);
    if (particulas.has(t)) particulas.get(t).usado = true;
    if (nevoas.has(t)) nevoas.get(t).usado = true;
    // Terminado em _ é começo de nome (id.startsWith("cl:motor_")): tem de existir algum que comece assim.
    const comeco = t.endsWith("_") && todosIds.some((x) => x.startsWith(t));
    if (/^cl:[a-z0-9_]+$/.test(t) && !conhecidos(t) && !comeco && !ALTERNATIVOS.has(t) && !LIVRES.some((r) => r.test(t)) && !ehSalvo(t)) erro("nome cl: que não é de nada que existe", `${t} (${onde})`);
    if (/^minecraft:[a-z0-9_]+$/.test(t) && !conhecidos(t) && !comeco && !conhecidosDoJogo(t)) erro("nome minecraft: que o jogo não tem", `${t} (${onde})`);
  };
  const tiposDoJogo = readFileSync(join(RAIZ, "node_modules/@minecraft/server/index.d.ts"), "utf8");
  const conhecidosDoJogo = (t) => {
    const n = t.slice(10);
    return V.biomas.includes(n) || V.efeitos.includes(n) || n in V.encantamentos || VAN.particulas.has(t) || VAN.nevoas.has(t) || ["overworld", "nether", "the_end", "skull"].includes(n) || DO_JOGO.has(n) || tiposDoJogo.includes(`'${t}'`) || estados.has(t);
  };
  for (const [arq, s] of fontes) {
    const gerado = /gerado\.ts$|_dados\.ts$/.test(arq);
    const linha = (n) => `${arq}:${s.getLineAndCharacterOfPosition(n.getStart()).line + 1}`;
    /** if (id === "cl:musica") dentro de scriptEventReceive.subscribe(...) */
    const ehEvento = (n) => {
      const p = n.parent;
      if (!ts.isBinaryExpression(p) || p.left.getText() !== "id") return false;
      for (let x = p; x; x = x.parent) if (ts.isCallExpression(x) && x.expression.getText().includes("scriptEventReceive")) return true;
      return false;
    };
    const contextoDe = (n) => {
      const p = n.parent;
      if (ehEvento(n)) return "evento";
      if (ts.isCallExpression(p) && p.arguments[0] === n) return CHAMADAS[nomeDaChamada(p)];
      if (ts.isCallExpression(p) && p.arguments[1] === n && nomeDaChamada(p) === "nascerDoAddon") return "entidade";
      if (ts.isPropertyAssignment(p) && p.initializer === n && p.name.getText().replace(/"/g, "") === "translate") return "texto";
      if (ts.isConditionalExpression(p) && p.condition !== n) return contextoDe(p);
      if (ts.isParenthesizedExpression(p) || ts.isAsExpression(p)) return contextoDe(p);
      if (ts.isBinaryExpression(p) && p.operatorToken.getText() === "??") return contextoDe(p);
      return undefined;
    };
    const v = (n) => {
      if (ts.isImportDeclaration(n)) return;
      if (ts.isStringLiteralLike(n)) conferir(n.text, linha(n), contextoDe(n));
      else if (ts.isTemplateExpression(n)) {
        const c = contextoDe(n), partes = [n.head.text, ...n.templateSpans.map((x) => x.literal.text)];
        const re = partes.map(esc).join("[\\w.:]*"), inicio = partes[0];
        if (c === "texto" || /^cl\.[a-z0-9_]+\./.test(inicio) || /^(item|tile|entity)\.(cl:)?/.test(inicio) && partes.join("").endsWith(".name")) {
          const l = casar(re, chaves);
          for (const k of l) usadosLang.add(k);
          if (!l.length && !casar(re, [...chavesVanilla]).length && !casar(re, sonsTodos).length && inicio.length > 2) erro("modelo de texto que não bate com nenhuma chave", `${n.getText()} (${linha(n)})`);
        } else if (c === "som") {
          const l = casar(re, sonsTodos);
          for (const k of l) ctx.sonsUsados.add(k);
          if (!l.length) erro("modelo de som que não bate com nenhum", `${n.getText()} (${linha(n)})`);
        } else if (/^textures\//.test(inicio)) {
          const l = casar(re.replaceAll("[\\w.:]*", "[\\w./:]*"), texturas);
          for (const k of l) imagem(k, linha(n));
          if (!l.length) erro("modelo de textura que não bate com nenhuma imagem", `${n.getText()} (${linha(n)})`);
        } else if (c === "comeco") {
          // `cl:${t}_`: as listas do próprio código dizem quais valores existem
        } else if (/^(cl|minecraft):/.test(inicio) && partes.every((x) => /^[\w:]*$/.test(x))) {
          const l = casar(re, todosIds);
          for (const k of l) if (estruturas.has(k)) estruturasUsadas.add(k);
          if (!l.length && !casar(re, [...tagsBloco]).length && !ehSalvo(partes[0]) && !ehSalvo(partes[0].replace(/:$/, "")) && !LIVRES.some((r) => r.test(partes[0]))) erro("modelo de nome que não bate com nada que existe", `${n.getText()} (${linha(n)})`);
        }
      }
      ts.forEachChild(n, v);
    };
    v(s);
    // BlockPermutation.resolve("bloco", { estado: valor }) e new ItemStack("item", n)
    const chamadas = (n) => {
      if (!gerado && ts.isCallExpression(n) && nomeDaChamada(n) === "resolve" && n.arguments[0] && ts.isStringLiteralLike(n.arguments[0])) {
        const id = n.arguments[0].text;
        if (!existeBloco(id)) erro("bloco que não existe no código", `${id} (${linha(n)})`);
        else if (n.arguments[1] && ts.isObjectLiteralExpression(n.arguments[1])) for (const p of n.arguments[1].properties) {
          const k = p.name?.getText().replace(/["']/g, "");
          const vals = id.startsWith("cl:") ? estadosDe.get(id)?.[k] : V.blocos[id.replace("minecraft:", "")]?.includes(k) ? V.estados[k] : undefined;
          if (!vals) erro("estado que o bloco não tem, no código", `${id}: ${k} (${linha(n)})`);
          else if (p.initializer && (ts.isStringLiteralLike(p.initializer) || ts.isNumericLiteral(p.initializer))) {
            const val = ts.isNumericLiteral(p.initializer) ? Number(p.initializer.text) : p.initializer.text;
            if (vals.length && !vals.includes(val)) erro("valor que o estado não tem, no código", `${id}: ${k} = ${val} (${linha(n)})`);
          }
        }
      }
      if (ts.isNewExpression(n) && n.expression.getText() === "ItemStack" && n.arguments?.[0] && ts.isStringLiteralLike(n.arguments[0])) {
        const id = n.arguments[0].text, qtd = n.arguments[1] && ts.isNumericLiteral(n.arguments[1]) ? Number(n.arguments[1].text) : 1;
        if (!existeItem(id)) erro("item que não existe no código", `${id} (${linha(n)})`);
        const max = V.itens[id.replace("minecraft:", "")]?.[0];
        if (max && qtd > max) erro("pilha maior que o máximo do item (o jogo dá erro)", `${id} x${qtd} de ${max} (${linha(n)})`);
      }
      ts.forEachChild(n, chamadas);
    };
    chamadas(s);
  }

  // -------- missões --------
  const ids = new Map(), caps = new Map(capitulos.map((c) => [c.id, c]));
  const nomeTexto = (k, onde) => (usadosLang.add(k), TEXTOS.has(k) || erro("texto que falta (aparece a chave crua no jogo)", `${k} (${onde})`));
  if (caps.size !== capitulos.length) erro("capítulo repetido", capitulos.map((c) => c.id).join(" "));
  for (const m of missoes) {
    if (ids.has(m.id)) erro("missão repetida", m.id);
    ids.set(m.id, m);
  }
  const familias = new Set([...entidades.values()].flatMap(({ e }) => [e.components, ...Object.values(e.component_groups ?? {})].flatMap((c) => c["minecraft:type_family"]?.family ?? [])));
  const diario = readFileSync(join(RAIZ, "scripts/missoes/diario.ts"), "utf8");
  for (const c of capitulos) {
    nomeTexto(`cl.capitulo.${c.id}.nome`, "capítulo");
    nomeTexto(`cl.capitulo.${c.id}.curto`, "capítulo");
    nomeTexto(`cl.capitulo.${c.id}.desc`, "capítulo");
    if (c.icone && !existeItem(c.icone)) erro("ícone de capítulo que não existe", `${c.id}: ${c.icone}`);
    for (const r of c.requer ?? []) if (!ids.has(r)) erro("capítulo exige missão que não existe", `${c.id}: ${r}`);
    if (!missoes.some((m) => m.cap === c.id)) erro("capítulo sem missão", c.id);
  }
  for (const m of missoes) {
    nomeTexto(`cl.missao.${m.id}.titulo`, "missão");
    nomeTexto(`cl.missao.${m.id}.desc`, "missão");
    if (!caps.has(m.cap)) erro("missão de capítulo que não existe", `${m.id}: ${m.cap}`);
    for (const r of m.requer ?? []) if (!ids.has(r)) erro("missão exige outra que não existe", `${m.id}: ${r}`);
    const o = m.objetivo;
    if ("item" in o && !existeItem(o.item)) erro("missão pede item que não existe", `${m.id}: ${o.item}`);
    if ("bloco" in o && !existeBloco(o.bloco)) erro("missão pede bloco que não existe", `${m.id}: ${o.bloco}`);
    if (o.tipo === "matar" && o.familia !== "monster" && !new RegExp(`\\b${o.familia}: "`).test(diario)) erro("missão de matar sem o nome do alvo (NOME_FAMILIA em diario.ts)", `${m.id}: ${o.familia}`);
    if (o.tipo === "matar" && o.familia.startsWith("cl") && !familias.has(o.familia)) erro("missão pede matar família que não existe", `${m.id}: ${o.familia}`);
    if (!Number.isInteger(o.qtd) || o.qtd < 1) erro("missão com quantidade inválida", `${m.id}: ${o.qtd}`);
    for (const p of [...(m.recompensa ?? []), ...(m.escolha ?? [])]) {
      if (!existeItem(p.item)) erro("recompensa que não existe", `${m.id}: ${p.item}`);
      if (!Number.isInteger(p.quantidade) || p.quantidade < 1) erro("recompensa com quantidade inválida", `${m.id}: ${p.item} x${p.quantidade}`);
    }
  }
  // Quem abre quem: a ordem do capítulo vale quando a missão não diz "requer". Círculo = missão que nunca abre.
  const antes = (m) => {
    if (m.requer?.length) return m.requer;
    const doCap = missoes.filter((x) => x.cap === m.cap), i = doCap.indexOf(m);
    return i > 0 ? [doCap[i - 1].id] : caps.get(m.cap)?.requer ?? [];
  };
  const cor = new Map();
  const visitar = (id, caminho) => {
    if (cor.get(id) === 2 || !ids.has(id)) return;
    if (cor.get(id) === 1) return erro("missões em círculo (nenhuma abre)", [...caminho.slice(caminho.indexOf(id)), id].join(" -> "));
    cor.set(id, 1);
    for (const r of antes(ids.get(id))) visitar(r, [...caminho, id]);
    cor.set(id, 2);
  };
  for (const id of ids.keys()) visitar(id, []);
  // Para chegar à Lua não se pode pedir o que só há lá: o foguete nunca sairia (foi assim da 1.41.0 à 1.63.3).
  const ateALua = new Set();
  const juntar = (id) => {
    if (ateALua.has(id) || !ids.has(id)) return;
    ateALua.add(id);
    antes(ids.get(id)).forEach(juntar);
  };
  juntar("gc_lancar");
  for (const id of ateALua) {
    const o = ids.get(id).objetivo, alvo = o.item ?? o.bloco ?? o.familia ?? "";
    if (/lunar|queijo|meteorito|evoluid/.test(alvo)) erro("missão de antes da Lua pede coisa que só há na Lua", `${id}: ${alvo}`);
  }
  // Ação pedida por missão tem de ser contada em algum lugar do código.
  const codigo = fontes.filter(([a]) => !/missoes\/lista\.ts$/.test(a)).map(([, s]) => s.text).join("\n");
  for (const m of codigo.matchAll(/\bfog @s push (cl:\w+)/g)) nevoas.has(m[1]) ? (nevoas.get(m[1]).usado = true) : erro("névoa que não existe", `${m[1]} (comando fog no código)`);
  for (const m of codigo.matchAll(/\bloot "?(cl\/[\w/]+)/g)) (saquesUsados.add(`loot_tables/${m[1]}.json`), json.has(`BP/loot_tables/${m[1]}.json`) || erro("tabela de saque que não existe", `${m[1]} (comando loot no código)`));
  const modelosDeAcao = [...codigo.matchAll(/`([a-z0-9_]+_)\$\{[^}`]*\}`/g)].map((m) => m[1]); // reparo_${sis.id}
  for (const a of new Set(missoes.filter((m) => m.objetivo.tipo === "acao").map((m) => m.objetivo.acao))) if (!codigo.includes(`"${a}"`) && !codigo.includes(`'${a}'`) && !modelosDeAcao.some((x) => a.startsWith(x))) erro("ação de missão que nenhum código conta", a);

  return `${componentes.size} componentes, ${comandos.length} comandos, ${missoes.length} missões em ${capitulos.length} capítulos, ${literais} textos de código em ${fontes.length} scripts, ${quantosEventos} eventos assinados`;
}
