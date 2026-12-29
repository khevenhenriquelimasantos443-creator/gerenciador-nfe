// Guarda dos nomes salvos no mundo: se um nome de dado salvo sumir ou mudar, quem já joga perde o que estava guardado nele.
//   node tools/nomes-salvos.mjs            confere o código com tools/dados/nomes_salvos.json e com a seção 9 da passagem
//   node tools/nomes-salvos.mjs --gravar   acrescenta à lista os nomes novos do código (nunca tira nenhum)
//   node tools/nomes-salvos.mjs --publicado <pasta com BP e RP> <versão>   refaz tools/dados/publicado.json (IDs e states da versão que está no ar)
// O tools/validar.mjs chama a mesma conferência, então o build falha se um nome sumir.
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const ts = createRequire(import.meta.url)("typescript");
const AJUDAS = new Set(["ler", "gravar", "lerEm", "gravarEm", "lerGrande", "gravarGrande", "esquecer", "chaveBloco"]); // util/dados.ts
const JSONS = new Set(["lerJson", "gravarJson"]); // util/dados.ts: (mundo, entidade ou item; nome)
const MARCAS = new Set(["addTag", "hasTag", "removeTag"]);

/** Todos os nomes salvos usados em scripts/: { propriedades, por_bloco, marcas }, cada um com os arquivos que o usam. */
export function nomesDoCodigo(raiz = RAIZ) {
  const cfg = ts.getParsedCommandLineOfConfigFile(join(raiz, "tsconfig.json"), {}, { ...ts.sys, onUnRecoverableConfigFileDiagnostic() {} });
  const prog = ts.createProgram(cfg.fileNames, cfg.options), ck = prog.getTypeChecker();
  const fontes = prog.getSourceFiles().filter((s) => !s.isDeclarationFile && !s.fileName.includes("node_modules"));
  const rel = (s) => relative(join(raiz, "scripts"), s.fileName).replaceAll("\\", "/");
  const simbolo = (n) => {
    let s = ck.getSymbolAtLocation(n);
    if (s && s.flags & ts.SymbolFlags.Alias) s = ck.getAliasedSymbol(s);
    return s;
  };
  // Quem chama cada função (para seguir um nome que chega por parâmetro).
  const chamadas = new Map();
  const andar = (n, fn) => (fn(n), ts.forEachChild(n, (x) => andar(x, fn)));
  for (const s of fontes) andar(s, (n) => {
    if (!ts.isCallExpression(n)) return;
    const d = ck.getResolvedSignature(n)?.declaration;
    if (d) chamadas.has(d) ? chamadas.get(d).push(n) : chamadas.set(d, [n]);
  });
  /** Valores possíveis de uma expressão de texto; a parte que só se sabe no jogo vira "*". */
  const valores = (e, nivel = 0) => {
    if (!e || nivel > 9) return ["*"];
    if (ts.isStringLiteralLike(e) || ts.isNumericLiteral(e)) return [e.text];
    if (ts.isAsExpression(e) || ts.isParenthesizedExpression(e) || ts.isNonNullExpression(e) || ts.isSatisfiesExpression(e)) return valores(e.expression, nivel + 1);
    if (ts.isConditionalExpression(e)) return [...valores(e.whenTrue, nivel + 1), ...valores(e.whenFalse, nivel + 1)];
    const juntar = (partes) => partes.reduce((a, b) => a.flatMap((x) => b.map((y) => x + y)), [""]);
    if (ts.isTemplateExpression(e)) return juntar([[e.head.text], ...e.templateSpans.flatMap((s) => [valores(s.expression, nivel + 1), [s.literal.text]])]);
    if (ts.isBinaryExpression(e) && e.operatorToken.kind === ts.SyntaxKind.PlusToken) return juntar([valores(e.left, nivel + 1), valores(e.right, nivel + 1)]);
    if (ts.isIdentifier(e) || ts.isPropertyAccessExpression(e) || ts.isElementAccessExpression(e)) {
      const d = simbolo(ts.isElementAccessExpression(e) ? e.argumentExpression : e)?.valueDeclaration;
      const t = ck.getTypeAtLocation(e);
      if (t.isStringLiteral?.()) return [t.value];
      if (t.isUnion?.() && t.types.every((x) => x.isStringLiteral())) return t.types.map((x) => x.value);
      if (d && ts.isParameter(d) && ts.isIdentifier(d.name)) {
        const k = d.parent.parameters.indexOf(d), l = chamadas.get(d.parent) ?? [];
        const v = l.flatMap((c) => (c.arguments[k] ? valores(c.arguments[k], nivel + 1) : d.initializer ? valores(d.initializer, nivel + 1) : []));
        if (v.length) return [...new Set(v)];
      }
      if (d && (ts.isVariableDeclaration(d) || ts.isPropertyAssignment(d)) && d.initializer) return valores(d.initializer, nivel + 1);
      // for (const x of ["a", "b"]) e LISTA.forEach não têm valor inicial: olha a lista.
      if (d && ts.isVariableDeclaration(d) && ts.isForOfStatement(d.parent.parent)) {
        const l = d.parent.parent.expression;
        if (ts.isArrayLiteralExpression(l)) return l.elements.flatMap((x) => valores(x, nivel + 1));
      }
      return ["*"];
    }
    if (ts.isCallExpression(e)) {
      const s = ck.getResolvedSignature(e)?.declaration;
      const r = s?.body && (ts.isBlock(s.body) ? s.body.statements.find(ts.isReturnStatement)?.expression : s.body);
      return r ? valores(r, nivel + 1) : ["*"];
    }
    return ["*"];
  };
  const saida = { propriedades: {}, por_bloco: {}, marcas: {} };
  const anotar = (grupo, nome, s) => {
    // cl:corpo:<id>, cl:mk_qio:<freq>#0...: o que vem depois do nome é variável. Texto grande vai em pedaços (#0, #1, #n).
    let n = nome.replace(/#.*$/, "").replace(/\*+/g, "*").replace(/^(cl:vitrine_y)\d+$/, "$1*");
    if (!/^cl:\w+:\*:\*,\*,\*$/.test(n)) n = n.replace(/^(cl:\w+):.*$/, "$1:*");
    if (n.startsWith("*") || n.startsWith("cl:*")) return; // montado por util/dados.ts: contado em por_bloco
    if (grupo === "por_bloco" && n.startsWith("cl:")) grupo = "propriedades"; // lista do mundo inteiro, em pedaços
    if (grupo === "marcas" && n.startsWith("minecraft:")) return; // etiqueta de item do jogo
    (saida[grupo][n] ??= new Set()).add(rel(s));
  };
  for (const s of fontes) andar(s, (n) => {
    if (!ts.isCallExpression(n) || !n.arguments[0]) return;
    const nome = ts.isPropertyAccessExpression(n.expression) ? n.expression.name.text : ts.isIdentifier(n.expression) ? n.expression.text : "";
    if (/^(get|set)DynamicProperty$/.test(nome)) for (const v of valores(n.arguments[0])) anotar("propriedades", v, s);
    else if (JSONS.has(nome) && n.arguments[1]) for (const v of valores(n.arguments[1])) anotar("propriedades", v, s);
    else if (MARCAS.has(nome)) for (const v of valores(n.arguments[0])) anotar("marcas", v, s);
    else if (AJUDAS.has(nome)) {
      const de = simbolo(n.expression)?.valueDeclaration?.getSourceFile();
      if (de && rel(de) === "util/dados.ts") for (const v of valores(n.arguments[0])) anotar("por_bloco", v, s);
    }
  });
  // cl:<tipo>:<dimensão>:x,y,z montado à mão (barril, cadinho, jabba, construtor) também é dado por bloco.
  for (const k of Object.keys(saida.propriedades)) {
    const m = /^cl:(\w+):\*:\*,\*,\*$/.exec(k);
    if (m) (saida.por_bloco[m[1]] ??= new Set()), saida.propriedades[k].forEach((x) => saida.por_bloco[m[1]].add(x)), delete saida.propriedades[k];
  }
  const nomes = Object.fromEntries(Object.entries(saida).map(([g, o]) => [g, Object.fromEntries(Object.keys(o).sort().map((k) => [k, [...o[k]].sort()]))]));

  // 1.64.0: quem apaga o dado de um bloco quando ele some de qualquer jeito (jogador, explosão, máquina, líquido): as listas de
  // levarNoItem e limparAoQuebrar, ou uma gravação de "nada" alcançada a partir de quebrado() ou do onBreak de um componente.
  const limpos = new Set(), vistas = new Set();
  const limpo = (e) => valores(e).forEach((v) => limpos.add(/^cl:(\w+):/.exec(v)?.[1] ?? v));
  const podeSerNada = (e) => {
    if (!e) return false;
    const t = ck.getTypeAtLocation(e);
    return !!(t.flags & ts.TypeFlags.Undefined) || !!(t.isUnion?.() && t.types.some((x) => x.flags & ts.TypeFlags.Undefined));
  };
  const corpo = (e) => {
    if (ts.isArrowFunction(e) || ts.isFunctionExpression(e)) return e;
    const d = simbolo(ts.isPropertyAccessExpression(e) ? e.name : e)?.valueDeclaration;
    if (!d || d.getSourceFile().isDeclarationFile) return undefined;
    if (ts.isFunctionDeclaration(d) || ts.isMethodDeclaration(d)) return d;
    const ini = ts.isVariableDeclaration(d) || ts.isPropertyAssignment(d) ? d.initializer : undefined;
    return ini && (ts.isArrowFunction(ini) || ts.isFunctionExpression(ini)) ? ini : undefined;
  };
  const DADO = { gravar: [0, 2], gravarEm: [0, 3], gravarJson: [1, 2], setDynamicProperty: [0, 1] }; // onde estão o nome e o valor
  const seguir = (f) => {
    // Dentro de util/dados.ts o nome é sempre um parâmetro (valeria para todos): conta quem chama.
    if (!f?.body || vistas.has(f) || rel(f.getSourceFile()) === "util/dados.ts") return;
    vistas.add(f);
    andar(f.body, (n) => {
      if (!ts.isCallExpression(n)) return;
      const nome = ts.isPropertyAccessExpression(n.expression) ? n.expression.name.text : ts.isIdentifier(n.expression) ? n.expression.text : "";
      if (DADO[nome] && podeSerNada(n.arguments[DADO[nome][1]])) limpo(n.arguments[DADO[nome][0]]);
      seguir(corpo(n.expression));
      for (const a of n.arguments) if (ts.isIdentifier(a)) seguir(corpo(a));
    });
  };
  for (const s of fontes) andar(s, (n) => {
    if (ts.isCallExpression(n) && ts.isIdentifier(n.expression)) {
      const nome = n.expression.text, lista = n.arguments[1];
      if (nome === "quebrado" && n.arguments[0]) seguir(corpo(n.arguments[0]));
      if ((nome === "levarNoItem" || nome === "limparAoQuebrar") && lista && ts.isArrayLiteralExpression(lista)) lista.elements.forEach((x) => limpo(x));
    }
    if ((ts.isPropertyAssignment(n) || ts.isMethodDeclaration(n)) && ts.isIdentifier(n.name) && n.name.text === "onBreak") seguir(ts.isMethodDeclaration(n) ? n : corpo(n.initializer));
  });
  if (vistas.size < 60) throw new Error(`nomes salvos: só ${vistas.size} funções de quebra achadas; a busca deve ter falhado`);
  return { ...nomes, limpos };
}
/** Dados por posição que não precisam sumir com o bloco, e por quê. */
const FICAM = {
  mklq: "quanto falta para o laser quebrar um bloco qualquer do mundo; o laser apaga quando ele quebra",
  gas: "das câmaras antigas do Mekanism, que nenhum bloco usa mais (as de hoje guardam em mk10_q)",
};

const LISTA = join(RAIZ, "tools/dados/nomes_salvos.json");
export const listaSalva = () => (existsSync(LISTA) ? JSON.parse(readFileSync(LISTA, "utf8")) : { propriedades: {}, por_bloco: {}, marcas: {} });

/** Compara a lista guardada com o código e com a seção 9 da passagem. Devolve [tipo, detalhe] de cada problema. */
export function conferirNomes() {
  const codigo = nomesDoCodigo(), lista = listaSalva(), problemas = [];
  const doc = readFileSync(join(RAIZ, "docs/PASSAGEM_POUSO.md"), "utf8");
  const s9 = doc.slice(doc.indexOf("## 9. Dados salvos"), doc.indexOf("## 10."));
  // `cl:missoes`, `missoes`, `corpo:<id>`, `viu_<sítio>`, `tc:*`: tudo o que vier entre crases na seção 9.
  const citados = [...s9.matchAll(/`([^`]+)`/g)].map((m) => m[1].replace(/^cl:/, "").replace(/<[^>]*>/g, "*")).filter((c) => c !== "*");
  const noDoc = (n) => {
    const x = n.replace(/^cl:/, "").replace(/#.*$/, "");
    return citados.some((c) => c === x || c.replace(/#.*$/, "") === x || (c.endsWith("*") && x.startsWith(c.slice(0, -1))));
  };
  for (const grupo of ["propriedades", "por_bloco", "marcas"]) {
    for (const n of Object.keys(lista[grupo])) if (!codigo[grupo][n]) problemas.push(["nome salvo que sumiu ou mudou (quem já joga perde o que estava nele)", `${n} (${grupo}, era de ${lista[grupo][n].join(", ")})`]);
    for (const n of Object.keys(codigo[grupo])) {
      if (!lista[grupo][n]) problemas.push(["nome salvo novo fora da lista (rode node tools/nomes-salvos.mjs --gravar e escreva na seção 9 da passagem)", `${n} (${grupo}, ${codigo[grupo][n].join(", ")})`]);
      if (!noDoc(n)) problemas.push(["nome salvo que a seção 9 da passagem não cita", `${n} (${grupo}, ${codigo[grupo][n].join(", ")})`]);
      if (grupo === "por_bloco" && !codigo.limpos.has(n) && !FICAM[n]) problemas.push(["dado de bloco que ninguém apaga quando ele some (o próximo bloco posto ali nasce com ele): use limparAoQuebrar ou levarNoItem", `${n} (${codigo[grupo][n].join(", ")})`]);
    }
  }
  return problemas;
}

const PUBLICADO = join(RAIZ, "tools/dados/publicado.json");
export const publicado = () => (existsSync(PUBLICADO) ? JSON.parse(readFileSync(PUBLICADO, "utf8")) : undefined);

/** O que um mundo salvo guarda por ID: itens (pilha máxima), blocos (states), entidades (tamanho do inventário) e UUIDs. */
export function retratoDoPack(pasta) {
  const listar = (p) => readdirSync(p).flatMap((n) => (statSync(join(p, n)).isDirectory() ? listar(join(p, n)) : [join(p, n)]));
  const ler = (sub) => listar(join(pasta, sub)).filter((a) => a.endsWith(".json")).map((a) => JSON.parse(readFileSync(a, "utf8")));
  const r = { uuids: {}, itens: {}, blocos: {}, entidades: {} };
  for (const p of ["BP", "RP"]) {
    const m = JSON.parse(readFileSync(join(pasta, p, "manifest.json"), "utf8"));
    r.uuids[p] = [m.header.uuid, ...m.modules.map((x) => x.uuid)];
  }
  for (const d of ler("BP/items")) {
    const i = d["minecraft:item"], n = i.components["minecraft:max_stack_size"];
    r.itens[i.description.identifier] = typeof n === "object" ? n.value : n ?? 64;
  }
  for (const d of ler("BP/blocks")) {
    const { identifier, states = {}, traits = {} } = d["minecraft:block"].description, e = {};
    for (const [n, v] of Object.entries(states)) e[n] = Array.isArray(v) ? v : Array.isArray(v.values) ? v.values : Array.from({ length: v.values.max - v.values.min + 1 }, (_, k) => v.values.min + k);
    for (const [n, t] of Object.entries(traits)) e[`${n} (traço)`] = t.enabled_states;
    r.blocos[identifier] = e;
  }
  for (const d of ler("BP/entities")) {
    const e = d["minecraft:entity"], tamanhos = [e.components, ...Object.values(e.component_groups ?? {})].map((c) => c?.["minecraft:inventory"]?.inventory_size ?? 0);
    r.entidades[e.description.identifier] = Math.max(0, ...tamanhos);
  }
  return r;
}

/** O que sumiu ou encolheu desde a versão publicada: cada caso é perda para quem já tem mundo. */
export function conferirPublicado() {
  const antes = publicado(), agora = retratoDoPack(RAIZ), p = [];
  if (!antes) return [["falta a lista da versão publicada", "tools/dados/publicado.json"]];
  const v = antes.versao;
  for (const [k, u] of Object.entries(antes.uuids)) if (JSON.stringify(u) !== JSON.stringify(agora.uuids[k])) p.push(["UUID diferente do publicado", `${k}: ${agora.uuids[k].join(", ")}`]);
  for (const [id, n] of Object.entries(antes.itens)) {
    if (agora.itens[id] === undefined) agora.blocos[id] || p.push([`item da ${v} que sumiu`, id]);
    else if (agora.itens[id] < n) p.push([`pilha menor que na ${v} (o jogo pode cortar a pilha salva)`, `${id}: ${n} -> ${agora.itens[id]}`]);
  }
  for (const [id, est] of Object.entries(antes.blocos)) {
    const e = agora.blocos[id];
    if (!e) { p.push([`bloco da ${v} que sumiu`, id]); continue; }
    for (const [n, vals] of Object.entries(est)) {
      if (!e[n]) p.push([`state da ${v} que sumiu`, `${id}: ${n}`]);
      else if (JSON.stringify(e[n].slice(0, vals.length)) !== JSON.stringify(vals)) p.push([`valores de state diferentes dos da ${v}`, `${id}: ${n}: ${vals} -> ${e[n]}`]);
    }
  }
  for (const [id, n] of Object.entries(antes.entidades)) {
    if (agora.entidades[id] === undefined) p.push([`entidade da ${v} que sumiu`, id]);
    else if (agora.entidades[id] < n) p.push([`inventário de entidade menor que na ${v}`, `${id}: ${n} -> ${agora.entidades[id]}`]);
  }
  return p;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const pub = process.argv.indexOf("--publicado");
  if (pub > 0) {
    const r = { versao: process.argv[pub + 2], ...retratoDoPack(process.argv[pub + 1]) };
    writeFileSync(PUBLICADO, JSON.stringify(r) + "\n");
    console.log(`publicado.json: ${r.versao}, ${Object.keys(r.itens).length} itens, ${Object.keys(r.blocos).length} blocos, ${Object.keys(r.entidades).length} entidades`);
  } else if (process.argv.includes("--gravar")) {
    const codigo = nomesDoCodigo(), lista = listaSalva();
    let novos = 0;
    for (const g of ["propriedades", "por_bloco", "marcas"]) {
      for (const [n, a] of Object.entries(codigo[g])) lista[g][n] || novos++, (lista[g][n] = a);
      lista[g] = Object.fromEntries(Object.keys(lista[g]).sort().map((k) => [k, lista[g][k]]));
    }
    const saida = { aviso: "Nomes de dados salvos no mundo, no jogador, em entidades e itens. NUNCA tire nem mude um: quem já joga perde o que está nele. Gerado por tools/nomes-salvos.mjs --gravar (só acrescenta).", ...lista };
    writeFileSync(LISTA, JSON.stringify(saida, null, 1) + "\n");
    console.log(`${novos} nomes novos; ao todo ${["propriedades", "por_bloco", "marcas"].map((g) => `${Object.keys(lista[g]).length} ${g}`).join(", ")}`);
  } else {
    const p = [...conferirNomes(), ...conferirPublicado()];
    for (const [t, d] of p) console.log(`${t}: ${d}`);
    console.log(p.length ? `${p.length} problemas` : "nomes salvos: tudo certo");
    process.exit(p.length ? 1 : 0);
  }
}
