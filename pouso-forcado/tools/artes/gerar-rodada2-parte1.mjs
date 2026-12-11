// tools/gerar-rodada2-parte1.mjs
// Rodada 2 — Parte 1: 11 itens (16x16 PNG RGBA, fundo transparente, desenhados pixel a pixel)
import fs from "node:fs";
import path from "node:path";
import { deflateSync } from "node:zlib";

const CRC_TABLE = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function pngChunk(type, data) {
  const t = Buffer.from(type, "ascii");
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([t, data])));
  return Buffer.concat([len, t, data, crc]);
}
function rasterToPngBase64(file, grid, pal) {
  const h = grid.length;
  const w = grid[0].length;
  if (h !== 16 || grid.some((r) => r.length !== 16)) {
    throw new Error(`Dimensão inválida em ${file}`);
  }
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    const rowOff = y * (w * 4 + 1);
    raw[rowOff] = 0;
    const row = grid[y];
    for (let x = 0; x < w; x++) {
      const ch = row[x];
      if (ch === ".") continue;
      if (!pal[ch]) throw new Error(`Cor '${ch}' ausente em ${file}`);
      const hex = pal[ch].replace("#", "");
      const o = rowOff + 1 + x * 4;
      raw[o] = parseInt(hex.slice(0, 2), 16);
      raw[o + 1] = parseInt(hex.slice(2, 4), 16);
      raw[o + 2] = parseInt(hex.slice(4, 6), 16);
      raw[o + 3] = 255;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", deflateSync(raw, { level: 9 })),
    pngChunk("IEND", Buffer.alloc(0)),
  ]).toString("base64");
}

const PACOTE = {
  o: "#382210",
  T: "#a86c36",
  t: "#8a5425",
  P: "#f0dfb6",
  p: "#e3ce9b",
  b: "#ccb37a",
  B: "#a88a52",
  k: "#1c140e",
};

const PIXEL_ART = [
  // 1. motor_nave.png — Turbina a jato inclinada: entrada redonda com pás, corpo cinza-azulado rebitado e exaustão laranja
  {
    file: "motor_nave.png",
    pal: {
      o: "#0b1018",
      W: "#f1f5f9",
      H: "#b8c7dc",
      M: "#6e85a3",
      D: "#435670",
      S: "#253142",
      A: "#94a3b8",
      C: "#38bdf8",
      Y: "#facc15",
      O: "#f97316",
      R: "#c2410c",
    },
    grid: [
      "................",
      "................",
      "................",
      ".......oooooo...",
      "....oooWWWHHoo..",
      "..ooWWWHHSHMDoo.",
      ".oWWASSHMCHMSROo",
      "oWSSASSHMCHMSOYo",
      "oWAAWASDMMHMSYYo",
      "oWSSASSHDMDMSOYo",
      ".oDDASSDDMDDSROo",
      ".oSDDDDDDSDDSoo.",
      "..oooDDDDSDoo...",
      ".....oooooo.....",
      "................",
      "................",
    ],
  },

  // 2. semente_alho.png — Pacotinho de papel pardo + cabeça de alho branca com gomos e dentes soltos
  {
    file: "semente_alho.png",
    pal: { ...PACOTE, W: "#ffffff", L: "#e6e1d3", G: "#b8b09c" },
    grid: [
      "................",
      "..oooooooooooo..",
      "..oTTTTTTTTTTo..",
      "..otttttttttto..",
      "..oooooooooooo..",
      "..oPPPPkkPPPPo..",
      "..opppkWLkpppo..",
      "..oppkWGLWkppo..",
      "..opkWGLWGLkpo..",
      "..opkLLGLLGkpo..",
      "..oppkkkkkkppo..",
      "..opkWkppkWkpo..",
      "..obkkkbbkkkbo..",
      "..oBBBBBBBBBBo..",
      "..oooooooooooo..",
      "................",
    ],
  },

  // 3. semente_amendoim.png — Pacotinho de papel pardo + vagem de amendoim bege enrugada (dois caroços)
  {
    file: "semente_amendoim.png",
    pal: { ...PACOTE, H: "#deb478", M: "#bf8f4e", D: "#8f622c" },
    grid: [
      "................",
      "..oooooooooooo..",
      "..oTTTTTTTTTTo..",
      "..otttttttttto..",
      "..oooooooooooo..",
      "..oPPPPPkkkPPo..",
      "..oppppkHMHkpo..",
      "..opppkHMDMkpo..",
      "..oppkHDMDkppo..",
      "..opkHMHMkpppo..",
      "..opkHDMDkpppo..",
      "..oppkDDkppppo..",
      "..obbbkkbbbbbo..",
      "..oBBBBBBBBBBo..",
      "..oooooooooooo..",
      "................",
    ],
  },

  // 4. semente_arroz.png — Pacotinho de papel pardo + espiga de arroz dourada curvada com grãos pendurados
  {
    file: "semente_arroz.png",
    pal: { ...PACOTE, G: "#4d9e38", Y: "#facc15", y: "#ca8a04" },
    grid: [
      "................",
      "..oooooooooooo..",
      "..oTTTTTTTTTTo..",
      "..otttttttttto..",
      "..oooooooooooo..",
      "..oPPkkkkkPPPo..",
      "..opkYYyYYkppo..",
      "..opkYykkGYkpo..",
      "..opkYykpkGkpo..",
      "..opkYkkpkGkpo..",
      "..oppkkppkGkpo..",
      "..opppppkGkppo..",
      "..obbbbbkkbbbo..",
      "..oBBBBBBBBBBo..",
      "..oooooooooooo..",
      "................",
    ],
  },

  // 5. semente_cebola.png — Pacotinho de papel pardo + cebola roxa redonda com ponta verde e raízes
  {
    file: "semente_cebola.png",
    pal: { ...PACOTE, G: "#22c55e", L: "#e879f9", M: "#9333ea", D: "#581c87", R: "#a89674" },
    grid: [
      "................",
      "..oooooooooooo..",
      "..oTTTTTTTTTTo..",
      "..otttttttttto..",
      "..oooooooooooo..",
      "..oPPPPkkPPPPo..",
      "..opppkGGkpppo..",
      "..oppkLMMMkppo..",
      "..opkLLMMMDkpo..",
      "..opkLMMMMDkpo..",
      "..oppkMDDDkppo..",
      "..oppkkRRkkppo..",
      "..obbbkRRkbbbo..",
      "..oBBBBBBBBBBo..",
      "..oooooooooooo..",
      "................",
    ],
  },

  // 6. semente_feijao.png — Pacotinho de papel pardo + vagem verde aberta com três feijões marrons
  {
    file: "semente_feijao.png",
    pal: { ...PACOTE, G: "#4ade80", g: "#15803d", H: "#b45309", M: "#7c2d12" },
    grid: [
      "................",
      "..oooooooooooo..",
      "..oTTTTTTTTTTo..",
      "..otttttttttto..",
      "..oooooooooooo..",
      "..oPPPPPkkkPPo..",
      "..oppppkGHgkpo..",
      "..opppkGgMgkpo..",
      "..oppkGHMgkppo..",
      "..opkGgMgkpppo..",
      "..opkGHMgkpppo..",
      "..opkGGgkppppo..",
      "..obbkkkbbbbbo..",
      "..oBBBBBBBBBBo..",
      "..oooooooooooo..",
      "................",
    ],
  },

  // 7. semente_fruta_cacto.png — Pacotinho de papel pardo + fruta do cacto rosa com pontinhos amarelos
  {
    file: "semente_fruta_cacto.png",
    pal: { ...PACOTE, L: "#f9a8d4", M: "#ec4899", D: "#9d174d", Y: "#fde047", G: "#16a34a" },
    grid: [
      "................",
      "..oooooooooooo..",
      "..oTTTTTTTTTTo..",
      "..otttttttttto..",
      "..oooooooooooo..",
      "..oPPPkkkkPPPo..",
      "..oppkLMMMkppo..",
      "..opkLYMMYMkpo..",
      "..opkLMMMMDkpo..",
      "..opkMYMMYDkpo..",
      "..oppkGDDGkppo..",
      "..opppkGGkpppo..",
      "..obbbbkkbbbbo..",
      "..oBBBBBBBBBBo..",
      "..oooooooooooo..",
      "................",
    ],
  },

  // 8. semente_milho.png — Pacotinho de papel pardo + espiga de milho amarela com palha verde
  {
    file: "semente_milho.png",
    pal: { ...PACOTE, W: "#fef9c3", Y: "#facc15", y: "#ca8a04", G: "#22c55e", g: "#15803d" },
    grid: [
      "................",
      "..oooooooooooo..",
      "..oTTTTTTTTTTo..",
      "..otttttttttto..",
      "..oooooooooooo..",
      "..oPPPPPkkkPPo..",
      "..oppppkWYykpo..",
      "..opppkWYyYkpo..",
      "..oppkGYYyGkpo..",
      "..opkGGYyGgkpo..",
      "..opkGGggGkppo..",
      "..oppkGGgkpppo..",
      "..obbbkkkbbbbo..",
      "..oBBBBBBBBBBo..",
      "..oooooooooooo..",
      "................",
    ],
  },

  // 9. semente_pimenta.png — Pacotinho de papel pardo + pimenta vermelha comprida e curvada com cabinho verde
  {
    file: "semente_pimenta.png",
    pal: { ...PACOTE, G: "#22c55e", L: "#fca5a5", R: "#dc2626", D: "#991b1b" },
    grid: [
      "................",
      "..oooooooooooo..",
      "..oTTTTTTTTTTo..",
      "..otttttttttto..",
      "..oooooooooooo..",
      "..oPPPPPPkkPPo..",
      "..opppppkGGkpo..",
      "..oppppkLRRkpo..",
      "..opppkLRRDkpo..",
      "..oppkLRRDkppo..",
      "..opkRRDDkpppo..",
      "..opkDDkkppppo..",
      "..obbkkbbbbbbo..",
      "..oBBBBBBBBBBo..",
      "..oooooooooooo..",
      "................",
    ],
  },

  // 10. semente_pimentao.png — Pacotinho de papel pardo + pimentão verde gordinho com cabinho
  {
    file: "semente_pimentao.png",
    pal: { ...PACOTE, S: "#854d0e", L: "#86efac", G: "#16a34a", D: "#14532d" },
    grid: [
      "................",
      "..oooooooooooo..",
      "..oTTTTTTTTTTo..",
      "..otttttttttto..",
      "..oooooooooooo..",
      "..oPPPPkkPPPPo..",
      "..oppkkSSkkppo..",
      "..opkLGDDGGkpo..",
      "..opkLGGDGGkpo..",
      "..opkGGGDGDkpo..",
      "..opkGGDDGDkpo..",
      "..oppkkDDkkppo..",
      "..obbbbkkbbbbo..",
      "..oBBBBBBBBBBo..",
      "..oooooooooooo..",
      "................",
    ],
  },

  // 11. semente_tomate.png — Pacotinho de papel pardo + tomate vermelho redondo com folhinhas verdes
  {
    file: "semente_tomate.png",
    pal: { ...PACOTE, G: "#22c55e", W: "#fca5a5", R: "#dc2626", D: "#991b1b" },
    grid: [
      "................",
      "..oooooooooooo..",
      "..oTTTTTTTTTTo..",
      "..otttttttttto..",
      "..oooooooooooo..",
      "..oPPPkkkkPPPo..",
      "..oppkGGGGkppo..",
      "..opkRWGRRGkpo..",
      "..opkWRRRRRkpo..",
      "..opkRRRRRDkpo..",
      "..opkRRRDRDkpo..",
      "..oppkDDDDkppo..",
      "..obbbkkkkbbbo..",
      "..oBBBBBBBBBBo..",
      "..oooooooooooo..",
      "................",
    ],
  },
];

const ARTES = PIXEL_ART.map((item) => ({
  path: `RP/textures/items/cl/arte/${item.file}`,
  base64: rasterToPngBase64(item.file, item.grid, item.pal),
}));

for (const item of ARTES) {
  fs.mkdirSync(path.dirname(item.path), { recursive: true });
  fs.writeFileSync(item.path, Buffer.from(item.base64, "base64"));
}

console.log(`Rodada 2 — Parte 1 concluída! ${ARTES.length} itens 16x16 salvos.`);