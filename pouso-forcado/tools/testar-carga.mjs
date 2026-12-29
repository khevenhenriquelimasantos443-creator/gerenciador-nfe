// Carrega BP/scripts/main.js num @minecraft/server falso que dá erro se o mundo for lido
// enquanto o script carrega ("early execution"). No jogo, um erro desses interrompe o main.js
// no meio e tudo o que é registrado depois dele some sem aviso no celular.
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPTS = join(RAIZ, "BP/scripts");

function listar(pasta) {
  return readdirSync(pasta).flatMap((n) => (statSync(join(pasta, n)).isDirectory() ? listar(join(pasta, n)) : [join(pasta, n)]));
}

// Todos os nomes importados de @minecraft/server pelos scripts.
const nomes = new Set();
for (const arq of listar(SCRIPTS).filter((a) => a.endsWith(".js"))) {
  for (const m of readFileSync(arq, "utf8").matchAll(/import \{([^}]+)\} from "@minecraft\/server"/g)) {
    for (const n of m[1].split(",")) if (n.trim()) nomes.add(n.trim());
  }
}

const tmp = mkdtempSync(join(tmpdir(), "pf-carga-"));
try {
  const mod = (p, codigo) => {
    mkdirSync(join(tmp, "node_modules/@minecraft", p), { recursive: true });
    writeFileSync(join(tmp, "node_modules/@minecraft", p, "package.json"), '{"type":"module","main":"index.js"}');
    writeFileSync(join(tmp, "node_modules/@minecraft", p, "index.js"), codigo);
  };
  const falsos = [...nomes]
    .filter((n) => n !== "world" && n !== "system")
    .map((n) => `export const ${n} = new Proxy(function () {}, { get: (t, p) => (p === "prototype" ? {} : String(p)) });`);
  mod(
    "server",
    [
      "const sinal = () => ({ subscribe: () => {} });",
      "const eventos = new Proxy({}, { get: () => sinal() });",
      'export const world = new Proxy({ afterEvents: eventos, beforeEvents: eventos }, { get: (t, p) => (p in t ? t[p] : () => { throw new Error("o mundo foi lido enquanto o script carregava: world." + String(p) + "()"); }) });',
      "export const system = { runInterval: () => 0, runTimeout: () => 0, run: () => 0, currentTick: 0, afterEvents: eventos, beforeEvents: eventos };",
      ...falsos,
    ].join("\n"),
  );
  mod("server-ui", "export class ActionFormData {}\nexport class MessageFormData {}\nexport class ModalFormData {}");
  writeFileSync(join(tmp, "package.json"), '{"type":"module"}');
  cpSync(SCRIPTS, join(tmp, "scripts"), { recursive: true });
  await import(pathToFileURL(join(tmp, "scripts/main.js")).href);
  console.log("  main.js carrega sem ler o mundo antes da hora");

  // 1.64.0: com tudo registrado, confere no JSON os blocos que guardam algo na posição:
  // - o pistão não pode movê-los (o conteúdo ficaria para trás; ver tools/gerar-pistao.mjs);
  // - quem devolve o item com o conteúdo por script não pode soltar outro pelo loot (duplicaria);
  // - eles e as peças das estruturas de vários blocos têm um componente: sem ele, o jogo não avisa quando uma máquina tira o bloco.
  const de = (m) => import(pathToFileURL(join(tmp, `scripts/${m}.js`)).href);
  const [{ blocosQueLevam }, { blocosComRestos }, { blocosArmazem }, { pecasDeEstrutura }] = await Promise.all(["util/item_guarda", "util/explosao", "util/rede", "maquinas/mekanism_multiblocos"].map(de));
  const comps = (id) => {
    const arq = join(RAIZ, `BP/blocks/${id.slice(3)}.json`);
    return existsSync(arq) ? JSON.parse(readFileSync(arq, "utf8"))["minecraft:block"].components : undefined;
  };
  const erros = [], guardam = new Set([...blocosQueLevam(), ...blocosComRestos(), ...blocosArmazem()].filter((id) => id.startsWith("cl:")));
  for (const id of new Set([...guardam, ...pecasDeEstrutura()])) {
    const c = comps(id);
    if (!c) {
      erros.push(`${id}: guarda dados na posição, ou é peça de uma estrutura, mas o bloco não existe`);
      continue;
    }
    if (!["immovable", "popped"].includes(c["minecraft:movable"]?.movement_type)) erros.push(`${id}: guarda dados na posição, ou é peça de uma estrutura, e o pistão pode movê-lo`);
    if (!Object.keys(c).some((k) => k.startsWith("cl:"))) erros.push(`${id}: guarda dados na posição, ou é peça de uma estrutura, e não tem componente (uma máquina o tira sem aviso)`);
  }
  for (const id of blocosQueLevam()) {
    const loot = comps(id)?.["minecraft:loot"];
    if (loot && JSON.parse(readFileSync(join(RAIZ, "BP", loot), "utf8")).pools?.length) erros.push(`${id}: o script devolve o item com o conteúdo e o loot solta outro (${loot})`);
    else if (!loot) erros.push(`${id}: o script devolve o item com o conteúdo e o bloco solta outro (falta o loot vazio)`);
  }
  if (erros.length) throw new Error("blocos que guardam algo:\n  " + erros.join("\n  "));
  console.log(`  ${guardam.size} blocos que guardam algo: o pistão não os move, e nenhum solta dois itens`);
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
