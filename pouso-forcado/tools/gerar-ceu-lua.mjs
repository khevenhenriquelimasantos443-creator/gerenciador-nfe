// O céu da Lua (1.17.0): Terra, Marte, Júpiter e Saturno. Bedrock não deixa mudar o céu de uma dimensão própria,
// então os planetas são uma entidade sem corpo (cl:ceu_lua) que o script põe nos pés de cada jogador na Lua a cada
// tick (scripts/galacticraft/lua.ts); a geometria dela desenha os planetas a 48 blocos, sempre de frente para o
// centro. Assim ficam no céu, nem perto nem longe, e a névoa preta da Lua (que começa a 75% da distância de
// renderização) não os apaga.
// 1.62.2: atrás dos planetas, uma cúpula preta com estrelas (17 planos a 72 blocos, de 9° do horizonte até o alto): o céu
// azul do dia aparecia acima da névoa preta. Ela começa a 9° para não tapar o terreno longe. Texturas desenhadas aqui (arte própria). Roda à mão quando mudar algo:
//   node tools/gerar-ceu-lua.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gerarPng } from "./png.mjs";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const gravar = (rel, obj) => {
  mkdirSync(dirname(join(RAIZ, rel)), { recursive: true });
  writeFileSync(join(RAIZ, rel), JSON.stringify(obj, null, 2) + "\n");
};

const D = 48; // distância em blocos
// [nome, azimute°, elevação°, largura e altura em blocos, área na textura (u, v, w, h)]
const PLANETAS = [
  ["terra", 35, 38, 10, 10, [0, 0, 64, 64]],
  ["marte", 160, 52, 3, 3, [64, 0, 32, 32]],
  ["jupiter", 245, 33, 6, 6, [128, 0, 64, 64]],
  ["saturno", 315, 58, 9, 4.5, [0, 64, 128, 64]],
];
// 1.63.1: cada plano só tem a face de dentro (sul). Com as duas, espelhadas no mesmo lugar, as estrelas chiavam.

// ---------- Geometria ----------
const bones = [{ name: "ceu", pivot: [0, 0, 0] }];
for (const [nome, az, el, w, h, [u, v, tw, th]] of PLANETAS) {
  const face = { uv: [u, v], uv_size: [tw, th] };
  bones.push({ name: `az_${nome}`, parent: "ceu", pivot: [0, 0, 0], rotation: [0, az, 0] });
  bones.push({
    name: `el_${nome}`, parent: `az_${nome}`, pivot: [0, 0, 0], rotation: [-el, 0, 0],
    // Um plano no lado da frente do modelo (-Z), a D blocos, com o planeta dos dois lados.
    cubes: [{ origin: [(-w * 16) / 2, (-h * 16) / 2, -D * 16], size: [w * 16, h * 16, 0], uv: { south: face } }],
  });
}
// ---------- Cúpula ----------
const R = 72;
const grau = Math.PI / 180;
const T18 = Math.tan(18 * grau);
// [nome, azimutes, elevação do meio, largura e altura em blocos]; os anéis se sobrepõem um pouco, para não ter fresta.
const ANEIS = [
  ["baixo", 8, 27, 0.89 * R, 2 * T18 * R],
  ["alto", 8, 60, 0.67 * R, 2 * T18 * R],
  ["topo", 1, 90, 0.66 * R, 0.66 * R],
];
const CEU_UV = [0, 256, 256, 256]; // a área das estrelas na textura
for (const [nome, n, el, w, h] of ANEIS) for (let i = 0; i < n; i++) {
  // Cada plano pega um pedaço diferente das estrelas, para o desenho não se repetir de lado a lado.
  const alto = Math.round((160 * h) / w);
  const u = CEU_UV[0] + ((i * 37) % 96), v = CEU_UV[1] + ((i * 53 + el) % (256 - alto));
  const face = { uv: [u, v], uv_size: [160, alto] };
  bones.push({ name: `caz_${nome}_${i}`, parent: "ceu", pivot: [0, 0, 0], rotation: [0, (360 / n) * i, 0] });
  bones.push({
    name: `cel_${nome}_${i}`, parent: `caz_${nome}_${i}`, pivot: [0, 0, 0], rotation: [-el, 0, 0],
    cubes: [{ origin: [-w * 8, -h * 8, -R * 16], size: [w * 16, h * 16, 0], uv: { south: face } }],
  });
}

// 1.63.1: do horizonte até a cúpula, um anel só de estrelas (de 6° para baixo o fundo é transparente), que rareiam até sumir perto do chão.
// Fica a 100 blocos, para um morro perto tapar as estrelas, e não o contrário.
const RH = 100;
for (let i = 0; i < 8; i++) {
  const w = 0.84 * RH, h = 2 * Math.tan(5 * grau) * RH;
  bones.push({ name: `haz_${i}`, parent: "ceu", pivot: [0, 0, 0], rotation: [0, 45 * i, 0] });
  bones.push({
    name: `hel_${i}`, parent: `haz_${i}`, pivot: [0, 0, 0], rotation: [-6, 0, 0],
    cubes: [{ origin: [-w * 8, -h * 8, -RH * 16], size: [w * 16, h * 16, 0], uv: { south: { uv: [256 + ((i * 37) % 96), 256], uv_size: [160, 34] } } }],
  });
}

gravar("RP/models/entity/ceu_lua.geo.json", {
  format_version: "1.12.0",
  "minecraft:geometry": [{ description: { identifier: "geometry.cl_ceu_lua", texture_width: 512, texture_height: 512, visible_bounds_width: 2 * RH + 40, visible_bounds_height: 2 * R + 40, visible_bounds_offset: [0, R / 2, 0] }, bones }],
});

// ---------- Textura (512×512) ----------
const px = new Uint8Array(512 * 512 * 4);
const por = (x, y, [r, g, b], a = 255) => {
  const i = (y * 512 + x) * 4;
  px[i] = r; px[i + 1] = g; px[i + 2] = b; px[i + 3] = a;
};
// Ruído simples (valor com interpolação) para continentes, manchas e faixas.
const hash = (x, y, s) => {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const ruido = (x, y, s) => {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
};
const fbm = (x, y, s) => ruido(x, y, s) * 0.55 + ruido(x * 2, y * 2, s + 7) * 0.3 + ruido(x * 4, y * 4, s + 13) * 0.15;
const mistura = (a, b, t) => a.map((v, k) => Math.round(v + (b[k] - v) * t));
const luz = (cor, k) => cor.map((v) => Math.max(0, Math.min(255, Math.round(v * k))));

/** Pinta um disco na área (u, v, w, h): cor(nx, ny, x, y) com nx, ny de -1 a 1 dentro do disco; sombra no limbo. */
function disco(u, v, w, h, r, cor, cx = w / 2, cy = h / 2) {
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const nx = (x + 0.5 - cx) / r, ny = (y + 0.5 - cy) / r, d2 = nx * nx + ny * ny;
    if (d2 > 1) continue;
    const nz = Math.sqrt(1 - d2);
    const k = 0.45 + 0.55 * Math.max(0, nz * 0.8 - nx * 0.35 - ny * 0.25); // luz vinda de cima à esquerda
    por(u + x, v + y, luz(cor(nx, ny, x, y), k));
  }
}

// Terra: oceano, continentes, gelo nos polos e nuvens.
disco(0, 0, 64, 64, 31, (nx, ny, x, y) => {
  let c = fbm(x / 9, y / 9, 1) > 0.6 ? mistura([70, 140, 60], [150, 130, 80], Math.max(0, fbm(x / 5, y / 5, 3) - 0.4)) : [30, 80, 175];
  if (Math.abs(ny) > 0.82) c = [235, 240, 245];
  if (fbm(x / 6 + 20, y / 4, 5) > 0.66) c = mistura(c, [250, 250, 252], 0.8);
  return c;
});
// Marte: vermelho com manchas e uma calota polar.
disco(64, 0, 32, 32, 15, (nx, ny, x, y) => (ny < -0.8 ? [240, 235, 230] : mistura([196, 92, 50], [120, 50, 30], Math.max(0, fbm(x / 4, y / 4, 9) - 0.45) * 1.6)));
// Júpiter: faixas e a Grande Mancha Vermelha.
disco(128, 0, 64, 64, 31, (nx, ny, x, y) => {
  const faixa = Math.sin(ny * 11 + fbm(x / 8, y / 3, 11) * 2.2);
  let c = faixa > 0.35 ? [222, 196, 160] : faixa > -0.4 ? [196, 150, 110] : [150, 105, 75];
  const ex = (nx - 0.3) / 0.22, ey = (ny - 0.35) / 0.12;
  if (ex * ex + ey * ey < 1) c = [200, 90, 60];
  return c;
});
// Saturno: anéis por trás, o planeta e os anéis da frente.
const anel = (x, y) => {
  const dx = (x + 0.5 - 64) / 60, dy = (y + 0.5 - 32) / 15, r = Math.sqrt(dx * dx + dy * dy);
  return r > 0.52 && r < 0.98 && !(r > 0.74 && r < 0.78) ? r : 0;
};
for (let y = 0; y < 64; y++) for (let x = 0; x < 128; x++) if (anel(x, y) && y < 32) por(x, 64 + y, mistura([210, 190, 150], [150, 130, 100], (anel(x, y) - 0.52) * 2));
disco(0, 64, 128, 64, 22, (nx, ny) => (Math.sin(ny * 9) > 0.2 ? [226, 204, 150] : [200, 172, 120]));
for (let y = 32; y < 64; y++) for (let x = 0; x < 128; x++) if (anel(x, y)) por(x, 64 + y, mistura([220, 200, 160], [160, 140, 110], (anel(x, y) - 0.52) * 2));

// Estrelas: pontos de 1 pixel, poucos deles fortes e com um brilho fraco em volta. O fundo é preto puro: a luz do jogo pinta
// cada plano num tom, e o quase preto de antes deixava ver as emendas da cúpula.
const estrela = (x, y) => {
  const h = hash(x, y, 31);
  return h > 0.9993 ? 255 : h > 0.9978 ? 190 : h > 0.9938 ? 115 : 0;
};
const corEstrela = (x, y, b) => {
  const tom = hash(x, y, 57); // algumas azuladas, outras amareladas
  return [Math.round(b * (tom < 0.3 ? 0.8 : 1)), Math.round(b * 0.92), Math.round(b * (tom > 0.7 ? 0.78 : 1))];
};
for (let y = 256; y < 512; y++) for (let x = 0; x < 256; x++) {
  let b = estrela(x, y);
  if (!b && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, c]) => estrela(x + a, y + c) === 255)) b = 60;
  por(x, y, b ? corEstrela(x, y, b) : [0, 0, 0]);
}
// O anel do horizonte: 34 linhas (de 11° a 1°), cada vez com menos estrelas para baixo.
// 1.63.3: as de cima (até 6°) têm fundo preto. Logo abaixo da cúpula (9°) sobrava uma linha fina do céu azul do dia.
const FUNDO_ANEL = 17;
for (let y = 0; y < 34; y++) for (let x = 0; x < 256; x++) {
  const b = estrela(x + 700, y + 700);
  if (b && hash(x, y, 91) > y / 34) por(256 + x, 256 + y, corEstrela(x, y, b));
  else if (y < FUNDO_ANEL) por(256 + x, 256 + y, [0, 0, 0]);
}

writeFileSync(join(RAIZ, "RP/textures/entity/cl/planetas.png"), gerarPng(512, 512, (x, y) => {
  const i = (y * 512 + x) * 4;
  return [px[i], px[i + 1], px[i + 2], px[i + 3]];
}));

// ---------- Entidade ----------
gravar("BP/entities/ceu_lua.json", {
  format_version: "1.26.0",
  "minecraft:entity": {
    description: { identifier: "cl:ceu_lua", is_spawnable: false, is_summonable: true },
    components: {
      "minecraft:collision_box": { width: 0.01, height: 0.01 },
      "minecraft:physics": { has_gravity: false, has_collision: false },
      "minecraft:pushable": { is_pushable: false, is_pushable_by_piston: false },
      "minecraft:damage_sensor": { triggers: { cause: "all", deals_damage: "no" } },
      "minecraft:knockback_resistance": { value: 1 },
      "minecraft:type_family": { family: ["inanimate", "ceu_lua"] },
    },
  },
});
gravar("RP/entity/ceu_lua.entity.json", {
  format_version: "1.10.0",
  "minecraft:client_entity": {
    description: {
      identifier: "cl:ceu_lua",
      // O fundo transparente da textura não aparece. (Pixel opaco neste material recebe a luz do lugar, não brilha sozinho.)
      materials: { default: "entity_emissive_alpha" },
      textures: { default: "textures/entity/cl/planetas" },
      geometry: { default: "geometry.cl_ceu_lua" },
      // Só quem está embaixo do próprio céu o vê (com outro jogador perto, a cúpula dele taparia o terreno).
      render_controllers: [{ "controller.render.default": "q.distance_from_camera < 40.0" }],
    },
  },
});
console.log(`céu da Lua: ${PLANETAS.length} planetas a ${D} blocos, cúpula de ${bones.filter((b) => b.name.startsWith("cel_")).length} planos a ${R}`);
