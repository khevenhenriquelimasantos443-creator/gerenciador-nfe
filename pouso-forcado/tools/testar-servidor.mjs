// Monta um mundo de testes para o servidor Bedrock (Bedrock Dedicated Server) com o add-on e o pacote de
// testes (tools/teste/BP, com jogador simulado do GameTest). Uso, depois do build:
//   node tools/testar-servidor.mjs <pasta do servidor>
// O servidor não vem no repositório (baixe em minecraft.net). Depois rode o servidor e, no console:
//   execute positioned 0 46 0 run gametest runset pouso
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gerarLevelDat } from "./gerar-mundo.mjs";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const SRV = process.argv[2];
if (!SRV) throw new Error("uso: node tools/testar-servidor.mjs <pasta do servidor>");
const MUNDO = join(SRV, "worlds", "teste");
rmSync(MUNDO, { recursive: true, force: true });
mkdirSync(MUNDO, { recursive: true });
writeFileSync(join(MUNDO, "level.dat"), gerarLevelDat("Teste", true, !!process.env.MUNDO_INFINITO));
writeFileSync(join(MUNDO, "levelname.txt"), "Teste");
const pacote = (pasta) => JSON.parse(readFileSync(join(pasta, "manifest.json"), "utf8")).header;
const bps = [join(RAIZ, "BP"), join(RAIZ, "tools/teste/BP")];
for (const [i, p] of bps.entries()) cpSync(p, join(MUNDO, "behavior_packs", `bp${i}`), { recursive: true });
// O jogador simulado vem da API beta: com a API estável o add-on o enxerga como "undefined". No mundo de
// testes o add-on passa a usar as mesmas versões beta do pacote de testes.
const manifesto = join(MUNDO, "behavior_packs", "bp0", "manifest.json");
const m = JSON.parse(readFileSync(manifesto, "utf8"));
// Versões beta do servidor 26.70+. Para outro servidor: API=<server>,<server-ui> (26.30: API=2.9.0-beta,2.2.0-beta).
const [API_SERVER, API_UI] = (process.env.API ?? "2.13.0-beta,2.5.0-beta").split(",");
for (const d of m.dependencies) {
  if (d.module_name === "@minecraft/server") d.version = API_SERVER;
  if (d.module_name === "@minecraft/server-ui") d.version = API_UI;
}
// E precisa depender do módulo do GameTest, senão o tipo do jogador simulado não existe para ele.
m.dependencies.push({ module_name: "@minecraft/server-gametest", version: "1.0.0-beta" });
// O espião (tools/teste/espiao.js): deixa os testes lerem os dados salvos e chamarem as funções do add-on. Só nesta cópia.
m.capabilities = [...(m.capabilities ?? []), "script_eval"];
const SCRIPTS = join(MUNDO, "behavior_packs", "bp0", "scripts");
const modulos = readdirSync(SCRIPTS, { recursive: true }).map((p) => p.replaceAll("\\", "/")).filter((p) => p.endsWith(".js") && p !== "main.js").sort();
writeFileSync(join(SCRIPTS, "espiao_modulos.js"),
  `${modulos.map((p, k) => `import * as m${k} from "./${p}";`).join("\n")}\nexport const MODULOS = {\n${modulos.map((p, k) => `  "${p.slice(0, -3)}": m${k},`).join("\n")}\n};\n`);
cpSync(join(RAIZ, "tools/teste/espiao.js"), join(SCRIPTS, "espiao.js"));
writeFileSync(manifesto, JSON.stringify(m, null, 2));
const manifestoTestes = join(MUNDO, "behavior_packs", "bp1", "manifest.json");
writeFileSync(manifestoTestes, readFileSync(manifestoTestes, "utf8").replace(/("@minecraft\/server", "version": ")[^"]+/, `$1${API_SERVER}`));
const main = join(MUNDO, "behavior_packs", "bp0", "scripts", "main.js");
// O avião caído (95 x 59) é posto ao lado do primeiro jogador, que nos testes é o robô: às vezes cobria a área do teste e
// o GameTest perdia o bloco de estrutura ("Could not find StructureBlockActor"). Sem o avião, a não ser com COM_AVIAO=1
// (o teste "aviao").
// Sem ele o relevo do mapa plano também não roda (só começa depois do avião). COM_RELEVO=1 diz que o avião está longe dali.
const semAviao = process.env.COM_AVIAO ? "" : `import { world as __w } from "@minecraft/server";\n__w.afterEvents.worldLoad.subscribe(() => {\n__w.setDynamicProperty("cl:nave_colocada", true);\n${process.env.COM_RELEVO ? '__w.setDynamicProperty("cl:nave_chunk", "-60,-60");' : ""}\n});\n`;
writeFileSync(main, `import "@minecraft/server-gametest";\n${semAviao}${readFileSync(main, "utf8")}\nimport "./espiao.js";\n`);
cpSync(join(RAIZ, "RP"), join(MUNDO, "resource_packs", "rp0"), { recursive: true });
writeFileSync(join(MUNDO, "world_behavior_packs.json"), JSON.stringify(bps.map((p) => ({ pack_id: pacote(p).uuid, version: pacote(p).version }))));
writeFileSync(join(MUNDO, "world_resource_packs.json"), JSON.stringify([{ pack_id: pacote(join(RAIZ, "RP")).uuid, version: pacote(join(RAIZ, "RP")).version }]));
const props = join(SRV, "server.properties");
writeFileSync(props, readFileSync(props, "utf8").replace(/^level-name=.*$/m, "level-name=teste"));
console.log(`mundo de testes em ${MUNDO}`);
