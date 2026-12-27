// Tira do próprio script do jogo os dados da wiki: missões do Diário e tudo o que o Catálogo mostra (receitas de bancada,
// fornalha e de todas as máquinas, drops e saques). Carrega BP/scripts num @minecraft/server falso, como o testar-carga.mjs.
// Saída: docs/wiki/site/dados/missoes.json e itens.json. Rode depois do build:  node tools/gerar-dados-wiki.mjs
import { appendFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPTS = join(RAIZ, "BP/scripts");
const SAIDA = join(RAIZ, "docs/wiki/site/dados");
const listar = (p) => readdirSync(p).flatMap((n) => (statSync(join(p, n)).isDirectory() ? listar(join(p, n)) : [join(p, n)]));

const lang = {};
// O arquivo do jogo vem antes (nomes de mobs); os do add-on valem por cima.
const DO_JOGO = join(RAIZ, "referencias/vanilla/pt_BR.lang");
for (const l of [existsSync(DO_JOGO) ? readFileSync(DO_JOGO, "utf8") : "", readFileSync(join(RAIZ, "RP/texts/pt_BR.lang"), "utf8")].join("\n").split(/\r?\n/)) {
  const i = l.indexOf("=");
  if (i > 0 && !l.startsWith("#")) lang[l.slice(0, i)] = l.slice(i + 1).replace(/\t#.*$/, "");
}

const nomes = new Set();
for (const arq of listar(SCRIPTS).filter((a) => a.endsWith(".js")))
  for (const m of readFileSync(arq, "utf8").matchAll(/import \{([^}]+)\} from "@minecraft\/server"/g)) for (const n of m[1].split(",")) if (n.trim()) nomes.add(n.trim());

const tmp = mkdtempSync(join(tmpdir(), "pf-wiki-"));
try {
  const mod = (p, codigo) => {
    const d = join(tmp, "node_modules/@minecraft", p);
    mkdirSync(d, { recursive: true });
    writeFileSync(join(d, "package.json"), '{"type":"module","main":"index.js"}');
    writeFileSync(join(d, "index.js"), codigo);
  };
  mod("server", [
    "const sinal = () => ({ subscribe: () => {} });",
    "const eventos = new Proxy({}, { get: () => sinal() });",
    "export const world = { afterEvents: eventos, beforeEvents: eventos };",
    "export const system = { runInterval: () => 0, runTimeout: () => 0, run: () => 0, currentTick: 0, afterEvents: eventos, beforeEvents: { startup: { subscribe() {} } } };",
    'export class ItemStack { constructor(id) { this.typeId = id; this.localizationKey = "@" + id; } }',
    ...[...nomes].filter((n) => !["world", "system", "ItemStack"].includes(n)).map((n) => `export const ${n} = new Proxy(function () {}, { get: (t, p) => (p === "prototype" ? {} : String(p)) });`),
  ].join("\n"));
  mod("server-ui", "export class ActionFormData {}\nexport class MessageFormData {}\nexport class ModalFormData {}");
  writeFileSync(join(tmp, "package.json"), '{"type":"module"}');
  cpSync(SCRIPTS, join(tmp, "scripts"), { recursive: true });
  appendFileSync(join(tmp, "scripts/catalogo/catalogo.js"), "\nexport { indice as _indice, modDe as _modDe };\n");
  const abrir = (p) => import(pathToFileURL(join(tmp, "scripts", p)).href);
  await abrir("main.js");
  const { _indice, _modDe, iconeDe } = await abrir("catalogo/catalogo.js");
  const { ITENS } = await abrir("catalogo/gerado.js");
  const { CAPITULOS, MISSOES } = await abrir("missoes/lista.js");

  const semTexto = new Set();
  const limpa = (s) => s.replace(/§./g, "").replace(/\\n|\n/g, " ").replace(/\s+/g, " ").trim();
  const nomeItem = (id) => ITENS[id]?.pt ?? (semTexto.add(id), id.replace(/^.*:/, "").replaceAll("_", " "));
  // RawMessage -> texto em português (translate com %s, %1, rawtext...).
  function texto(m) {
    if (typeof m === "string") return m;
    if (!m) return "";
    if (m.text !== undefined) return m.text;
    if (m.rawtext) return m.rawtext.map(texto).join("");
    if (m.translate.startsWith("@")) return nomeItem(m.translate.slice(1));
    const args = Array.isArray(m.with) ? m.with : (m.with?.rawtext ?? []).map(texto);
    let k = 0;
    const base = lang[m.translate] ?? (semTexto.add(m.translate), m.translate);
    return base.replace(/%%|%(\d)?\$?s|%(\d)/g, (t, a, b) => (t === "%%" ? "%" : args[a || b ? Number(a || b) - 1 : k++] ?? ""));
  }

  // ---- missões ----
  const NOME_FAMILIA = { mumia: "entity.cl:mumia.name" };
  const pilha = (p) => [p.quantidade, nomeItem(p.item)];
  function objetivo(o) {
    const n = o.qtd ?? 1;
    const alvo = o.bloco ?? o.item;
    const alt = alvo ? nomeItem(alvo) : "";
    switch (o.tipo) {
      case "colocar": return `Colocar ${n}x ${alt}`;
      case "quebrar": return `Quebrar ${n}x ${alt}`;
      case "ter": return `Ter ${n}x ${alt} na mochila`;
      case "entregar": return `Entregar ${n}x ${alt}`;
      case "consumir": return `Comer ou beber ${n}x ${alt}`;
      case "matar": return `Derrotar ${n}`;
      case "noites": return `Sobreviver a ${n} noite${n > 1 ? "s" : ""}`;
      default: return n > 1 ? `Fazer ${n} vezes` : "";
    }
  }
  const missoes = CAPITULOS.map((c) => ({
    id: c.id,
    m: MISSOES.filter((m) => m.cap === c.id).map((m) => {
      const t = lang[`cl.missao.${m.id}.titulo`], d = lang[`cl.missao.${m.id}.desc`];
      if (!t || !d) throw new Error(`missão sem texto: ${m.id}`);
      return { t: limpa(t), d: limpa(d), o: objetivo(m.objetivo), r: m.recompensa.map(pilha), ...(m.escolha ? { e: m.escolha.map(pilha) } : {}) };
    }),
  }));

  // ---- itens e receitas ----
  const GRUPO = { "#minecraft:planks": "Qualquer tábua", "#minecraft:stone_crafting_materials": "Qualquer pedra" };
  const receitas = _indice();
  const ids = new Set(Object.keys(ITENS).filter((i) => i.startsWith("cl:")));
  for (const r of receitas) {
    for (const l of [...r.entradas, ...r.saidas]) ids.add(l.item);
    if (r.maquinaId && ITENS[r.maquinaId]) ids.add(r.maquinaId);
  }
  const ordem = [...ids];
  if (process.argv.includes("--citados")) writeFileSync(join(RAIZ, "tools/dados/catalogo_vanilla.json"), JSON.stringify(ordem.filter((i) => i.startsWith("minecraft:")).sort(), null, 1) + "\n"); // o Catálogo do jogo usa para nome e ícone
  const num = new Map(ordem.map((id, i) => [id, i]));
  const mods = [];
  const doMod = (id) => { const m = id.startsWith("#") ? "Minecraft" : _modDe(id); if (!mods.includes(m)) mods.push(m); return mods.indexOf(m); };
  const icones = [];
  const itens = ordem.map((id) => {
    const caminho = iconeDe(id);
    const arq = caminho && ["png"].map((e) => join(RAIZ, "RP", `${caminho}.${e}`)).find((a) => existsSync(a));
    let ic = -1;
    if (arq) { ic = icones.length; icones.push(`${caminho}.png`); }
    return [GRUPO[id] ?? nomeItem(id), doMod(id), ic];
  });
  const linha = (l) => { const a = [num.get(l.item), l.qtd]; if (l.max > l.qtd || (l.chance !== undefined && l.chance < 1)) a.push(l.max > l.qtd ? l.max : 0); if (l.chance !== undefined && l.chance < 1) a.push(Math.round(l.chance * 10000) / 100); return a; };
  const maq = [], notas = [];
  const guarda = (lista, s) => { let i = lista.indexOf(s); if (i < 0) i = lista.push(s) - 1; return i; };
  const saidaR = receitas.map((r) => {
    const o = { m: guarda(maq, limpa(texto(r.maquina))), e: r.entradas.map(linha), s: r.saidas.map(linha) };
    if (r.maquinaId && num.has(r.maquinaId)) o.b = num.get(r.maquinaId);
    if (r.grade) o.g = [r.grade.linhas, Object.fromEntries(Object.entries(r.grade.chaves).map(([c, i]) => [c, num.get(i)]))];
    if (r.nota) o.n = guarda(notas, limpa(texto(r.nota)));
    return o;
  });
  mkdirSync(SAIDA, { recursive: true });
  const grava = (n, d) => { const s = JSON.stringify(d); writeFileSync(join(SAIDA, n), s); return Math.round(s.length / 1024); };
  const versao = readFileSync(join(RAIZ, "scripts/config.ts"), "utf8").match(/VERSAO = "([\d.]+)"/)[1];
  const a = grava("missoes.json", { v: versao, caps: missoes });
  const b = grava("itens.json", { v: versao, mods, maq, notas, itens, receitas: saidaR });
  writeFileSync(join(SAIDA, "icones.txt"), icones.join("\n") + "\n"); // a ordem da folha de ícones (tools/gerar-pagina-nova.py)
  const nMissoes = missoes.reduce((n, c) => n + c.m.length, 0);
  console.log(`missões: ${nMissoes} em ${missoes.length} capítulos (${a} KB) | itens: ${itens.length}, com ícone ${icones.length} | receitas: ${saidaR.length} em ${maq.length} fontes (${b} KB)`);
  if (semTexto.size) console.log(`sem nome em português (${semTexto.size}): ${[...semTexto].slice(0, 900).join(", ")}`);
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
