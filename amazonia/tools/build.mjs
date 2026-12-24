// Build da Amazônia: compila o TypeScript, confere os JSON e empacota.
// - dist/amazonia.mcaddon: os dois packs + o mundo pronto (é este que se usa; cada importação cria um mundo novo);
// - dist/amazonia.mcworld: só o mundo, com os packs dentro (e o TERRENO, que não sai separado: ele muda o terreno de qualquer mundo);
// - dist/amazonia_BP.mcpack / _RP.mcpack: só os packs, para outros mundos.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { gerarLevelDat } from "./gerar-mundo.mjs";
import { dbVazio } from "./leveldb-vazio.mjs";
import { gerarZip } from "./zip.mjs";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const DIST = join(RAIZ, "dist");
const NOME = "amazonia";

// A versão vai escrita no começo da descrição de cada pack, para achar o pack certo na lista do celular.
for (const pasta of ["BP", "RP"]) {
  const arq = join(RAIZ, pasta, "manifest.json");
  const m = JSON.parse(readFileSync(arq, "utf8"));
  const jogo = `Minecraft ${m.header.min_engine_version.slice(1).join(".")}+`;
  const desc = `Versão ${m.header.version.join(".")} · ${jogo} · ${m.header.description.replace(/^Versão [\d.]+ · (Minecraft [\d.]+\+ · )?/, "")}`;
  if (desc !== m.header.description) writeFileSync(arq, readFileSync(arq, "utf8").replace(JSON.stringify(m.header.description), JSON.stringify(desc)));
}

const listar = (pasta) => readdirSync(pasta).flatMap((nome) => {
  const c = join(pasta, nome);
  return statSync(c).isDirectory() ? listar(c) : [c];
});
const empacotar = (pasta, prefixo = "") => listar(pasta).map((arq) => ({ nome: prefixo + relative(pasta, arq).split(sep).join("/"), dados: readFileSync(arq) }));

console.log("> compilando TypeScript");
rmSync(join(RAIZ, "BP/scripts"), { recursive: true, force: true });
execFileSync(process.execPath, [join(RAIZ, "node_modules/typescript/bin/tsc"), "-p", join(RAIZ, "tsconfig.json")], { stdio: "inherit" });

console.log("> validando JSON");
for (const arq of [...listar(join(RAIZ, "BP")), ...listar(join(RAIZ, "RP")), ...listar(join(RAIZ, "TERRENO"))].filter((a) => a.endsWith(".json"))) {
  try {
    JSON.parse(readFileSync(arq, "utf8"));
  } catch (e) {
    throw new Error(`JSON inválido em ${relative(RAIZ, arq)}: ${e.message}`);
  }
}

console.log("> empacotando");
rmSync(DIST, { recursive: true, force: true });
mkdirSync(DIST, { recursive: true });
const creditos = { nome: "CREDITOS.md", dados: readFileSync(join(RAIZ, "CREDITOS.md")) };
const comCreditos = (arquivos, prefixo = "") => [...arquivos, { ...creditos, nome: prefixo + creditos.nome }];
const bp = gerarZip(comCreditos(empacotar(join(RAIZ, "BP"))));
const rp = gerarZip(comCreditos(empacotar(join(RAIZ, "RP"))));
writeFileSync(join(DIST, `${NOME}_BP.mcpack`), bp);
writeFileSync(join(DIST, `${NOME}_RP.mcpack`), rp);

const cabecalho = (pasta) => JSON.parse(readFileSync(join(RAIZ, pasta, "manifest.json"), "utf8")).header;
const bpH = cabecalho("BP"), rpH = cabecalho("RP"), teH = cabecalho("TERRENO");
const texto = (s) => Buffer.from(s, "utf8");
const mundo = gerarZip([
  { nome: "level.dat", dados: gerarLevelDat("Amazônia") },
  { nome: "levelname.txt", dados: texto("Amazônia") },
  { nome: "world_behavior_packs.json", dados: texto(JSON.stringify([bpH, teH].map((h) => ({ pack_id: h.uuid, version: h.version })), null, 2)) },
  { nome: "world_resource_packs.json", dados: texto(JSON.stringify([{ pack_id: rpH.uuid, version: rpH.version }], null, 2)) },
  ...dbVazio(),
  ...comCreditos(empacotar(join(RAIZ, "BP"), `behavior_packs/${NOME}_BP/`), `behavior_packs/${NOME}_BP/`),
  ...empacotar(join(RAIZ, "TERRENO"), `behavior_packs/${NOME}_TERRENO/`),
  ...comCreditos(empacotar(join(RAIZ, "RP"), `resource_packs/${NOME}_RP/`), `resource_packs/${NOME}_RP/`),
]);
writeFileSync(join(DIST, `${NOME}.mcworld`), mundo);
writeFileSync(join(DIST, `${NOME}.mcaddon`), gerarZip([
  { nome: `${NOME}_BP.mcpack`, dados: bp },
  { nome: `${NOME}_RP.mcpack`, dados: rp },
  { nome: `${NOME}.mcworld`, dados: mundo },
]));
for (const arq of readdirSync(DIST)) console.log(`  dist/${arq}  (${(statSync(join(DIST, arq)).size / 1024).toFixed(1)} KB)`);
console.log("pronto.");
