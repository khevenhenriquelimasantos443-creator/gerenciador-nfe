// Carrega os scripts compilados (BP/scripts) no Node, com um @minecraft/server de mentira, para conferir listas e registros sem
// abrir o jogo. Usado pelo tools/validar.mjs. O mundo não existe aqui: ler o mundo durante a carga dá erro, como no jogo.
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const listar = (p) => readdirSync(p).flatMap((n) => (statSync(join(p, n)).isDirectory() ? listar(join(p, n)) : [join(p, n)]));

/** Chama fn({ importar, registros }): importar("missoes/lista.js") devolve o módulo; registros() roda o main.js e o startup. */
export async function comApiFalsa(fn) {
  const origem = join(RAIZ, "BP/scripts"), nomes = new Set();
  for (const a of listar(origem).filter((x) => x.endsWith(".js"))) {
    for (const m of readFileSync(a, "utf8").matchAll(/import \{([^}]+)\} from "@minecraft\/server"/g)) for (const n of m[1].split(",")) if (n.trim()) nomes.add(n.trim().split(/\s+as\s+/)[0]);
  }
  const tmp = mkdtempSync(join(tmpdir(), "pf-api-"));
  try {
    const mod = (p, codigo) => {
      mkdirSync(join(tmp, "node_modules/@minecraft", p), { recursive: true });
      writeFileSync(join(tmp, "node_modules/@minecraft", p, "package.json"), '{"type":"module","main":"index.js"}');
      writeFileSync(join(tmp, "node_modules/@minecraft", p, "index.js"), codigo);
    };
    mod("server", [
      "const F = (globalThis.__falso = { startup: [], eventos: [], intervalos: [] });",
      "const sinais = (onde) => new Proxy({}, { get: (_, n) => ({ subscribe: (f) => (n === 'startup' && onde === 'system.before' ? F.startup.push(f) : F.eventos.push(`${onde}.${String(n)}`), f), unsubscribe() {} }) });",
      "export const world = new Proxy({ afterEvents: sinais('world.after'), beforeEvents: sinais('world.before') }, { get: (t, p) => (p in t ? t[p] : () => { throw new Error('o mundo foi lido enquanto o script carregava: world.' + String(p)); }) });",
      "export const system = { runInterval: (f, t) => (F.intervalos.push(t ?? 1), 0), runTimeout: () => 0, run: () => 0, runJob: () => 0, clearRun() {}, currentTick: 0, afterEvents: sinais('system.after'), beforeEvents: sinais('system.before') };",
      ...[...nomes].filter((n) => n !== "world" && n !== "system").map((n) => `export const ${n} = new Proxy(function () {}, { get: (t, p) => (p === "prototype" ? {} : String(p)) });`),
    ].join("\n"));
    mod("server-ui", "export class ActionFormData {}\nexport class MessageFormData {}\nexport class ModalFormData {}\nexport const FormCancelationReason = { UserBusy: 'UserBusy', UserClosed: 'UserClosed' };\nexport const uiManager = {};");
    writeFileSync(join(tmp, "package.json"), '{"type":"module"}');
    cpSync(origem, join(tmp, "scripts"), { recursive: true });
    const importar = (rel) => import(pathToFileURL(join(tmp, "scripts", rel)).href);
    const registros = async () => {
      await importar("main.js");
      const F = globalThis.__falso, componentes = new Map(), comandos = [], repetidos = [];
      const reg = { registerCustomComponent: (n, c) => (componentes.has(n) && repetidos.push(n), componentes.set(n, c)) };
      const tudo = new Proxy({}, { get: () => () => undefined });
      for (const f of F.startup) f({ blockComponentRegistry: reg, itemComponentRegistry: reg, customCommandRegistry: { registerCommand: (c) => comandos.push(c.name), registerEnum() {} }, dimensionRegistry: tudo });
      return { componentes, comandos, repetidos, eventos: F.eventos, intervalos: F.intervalos };
    };
    return await fn({ importar, registros });
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}
