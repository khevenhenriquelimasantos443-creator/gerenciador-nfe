// tools/gerar-rodada2-parte2-lote1.mjs
// 1.60.3: o arquivo do AI Studio veio cortado no meio do bloco 6 (bateria); o fim da bateria e a parte que grava os
// PNG foram completados à mão. Só os blocos 1 a 6 (armazem_corpos a bateria).
// Rodada 2 — Parte 2 (Blocos 32x32 isométricos) — Lote 1 de 4 (#1 a #25)
import fs from "node:fs";
import path from "node:path";
import { deflateSync } from "node:zlib";

// ============================================================================
// Codificador PNG RGBA 32x32 (Node.js puro)
// ============================================================================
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
function encodePngBase64(img) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(img.w, 0);
  ihdr.writeUInt32BE(img.h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const raw = Buffer.alloc((img.w * 4 + 1) * img.h);
  for (let y = 0; y < img.h; y++) {
    raw[y * (img.w * 4 + 1)] = 0;
    Buffer.from(img.data.buffer, img.data.byteOffset + y * img.w * 4, img.w * 4).copy(
      raw,
      y * (img.w * 4 + 1) + 1
    );
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", deflateSync(raw, { level: 9 })),
    pngChunk("IEND", Buffer.alloc(0)),
  ]).toString("base64");
}

// ============================================================================
// Canvas 32x32 + Projeção Isométrica 2:1 (sem anti-aliasing, borda sólida 1 px)
// ============================================================================
const createCanvas = () => ({ w: 32, h: 32, data: new Uint8ClampedArray(32 * 32 * 4) });
function hexRgb(hex) {
  const h = hex.replace("#", "");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
function shade(hex, f) {
  const [r, g, b] = hexRgb(hex);
  const c = (v) => Math.max(0, Math.min(255, Math.round(v * f))).toString(16).padStart(2, "0");
  return `#${c(r)}${c(g)}${c(b)}`;
}
function px(img, x, y, hex) {
  if (!hex || x < 0 || y < 0 || x >= 32 || y >= 32) return;
  const [r, g, b] = hexRgb(hex);
  const o = (y * 32 + x) * 4;
  img.data[o] = r;
  img.data[o + 1] = g;
  img.data[o + 2] = b;
  img.data[o + 3] = 255;
}
function rect(img, x, y, w, h, hex) {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) px(img, i, j, hex);
}
function outline(img, col = "#0d1016") {
  const snap = new Uint8ClampedArray(img.data);
  const has = (x, y) => x >= 0 && y >= 0 && x < 32 && y < 32 && snap[(y * 32 + x) * 4 + 3] > 0;
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      if (!has(x, y) && (has(x - 1, y) || has(x + 1, y) || has(x, y - 1) || has(x, y + 1))) {
        px(img, x, y, col);
      }
    }
  }
}

// Projeta 3 faces 14x14 desenhadas à mão (top, front=esquerda clara, side=direita sombreada) num cubo isométrico 2:1
function isoCube(img, { top, front, side, pal, yOff = 0, shadeFront = 0.92, shadeSide = 0.72, unshaded = "" }) {
  const pick = (grid, u, v, sh) => {
    const ch = grid[v]?.[u];
    if (!ch || ch === ".") return null;
    const base = pal[ch];
    if (!base) throw new Error(`Cor '${ch}' ausente na paleta`);
    return unshaded.includes(ch) ? base : shade(base, sh);
  };
  // Topo (losango y=2..14 + yOff)
  for (let y = 2; y <= 14; y++) {
    const dist = Math.abs(y - 8);
    const xMin = 2 + dist * 2;
    const xMax = 29 - dist * 2;
    for (let x = xMin; x <= xMax; x++) {
      const dx = x - 15.5;
      const dy = y - 8;
      const u = Math.max(0, Math.min(13, Math.round(dx / 2 + dy + 6.5)));
      const v = Math.max(0, Math.min(13, Math.round(-dx / 2 + dy + 6.5)));
      const col = pick(top, u, v, 1.04);
      if (col) px(img, x, y + yOff, col);
    }
  }
  // Face esquerda = FRENTE (1:1 em 14x14, mais clara)
  for (let i = 0; i < 14; i++) {
    const yStart = 9 + Math.floor(i / 2);
    for (let v = 0; v < 14; v++) {
      const col = pick(front, i, v, shadeFront);
      if (col) px(img, 2 + i, yStart + v + yOff, col);
    }
  }
  // Face direita = LADO (1:1 em 14x14, sombreada)
  for (let j = 0; j < 14; j++) {
    const yStart = 15 - Math.floor(j / 2);
    for (let v = 0; v < 14; v++) {
      const col = pick(side, j, v, shadeSide);
      if (col) px(img, 16 + j, yStart + v + yOff, col);
    }
  }
}

// ============================================================================
// BLOCOS #1 A #25 (CADA UM COM SEU MODELO/TEXTURA PRÓPRIA)
// ============================================================================

// 1. armazem_corpos.png — Sync: cápsula alta de vidro em pé, metal branco, luz verde, silhueta de corpo dentro
function makeArmazemCorpos() {
  const img = createCanvas();
  // Base metálica branca isométrica
  rect(img, 9, 25, 14, 4, "#94a3b8");
  rect(img, 10, 24, 12, 2, "#e2e8f0");
  rect(img, 11, 26, 10, 2, "#475569");
  rect(img, 12, 27, 8, 1, "#22c55e"); // LED verde na base
  // Câmara de vidro alta (x=10..21, y=6..24)
  rect(img, 10, 6, 12, 19, "#0f2e24");
  rect(img, 11, 7, 10, 17, "#164e3b");
  // Molduras laterais brancas de aço
  rect(img, 9, 5, 2, 20, "#e2e8f0");
  rect(img, 21, 5, 2, 20, "#94a3b8");
  // Luz verde interna nas bordas
  rect(img, 11, 7, 1, 17, "#4ade80");
  rect(img, 20, 7, 1, 17, "#22c55e");
  // Silhueta escura de um corpo humano dentro da cápsula
  rect(img, 14, 9, 4, 4, "#0b1318");   // cabeça
  rect(img, 13, 13, 6, 6, "#0b1318");  // tronco + braços
  rect(img, 14, 19, 1, 5, "#0b1318");  // perna esq
  rect(img, 17, 19, 1, 5, "#0b1318");  // perna dir
  // Reflexos diagonais no vidro
  px(img, 12, 8, "#bbf7d0"); px(img, 13, 9, "#bbf7d0");
  px(img, 12, 14, "#86efac"); px(img, 13, 15, "#86efac");
  // Tampa superior branca com luz verde
  rect(img, 9, 3, 14, 3, "#cbd5e1");
  rect(img, 11, 2, 10, 2, "#f8fafc");
  rect(img, 12, 4, 8, 1, "#4ade80");
  outline(img, "#091014");
  return img;
}

// 2. assadeira.png — Forma retangular rasa de metal vista de cima em perspectiva, borda brilhante
function makeAssadeira() {
  const img = createCanvas();
  // Desenho isométrico de bandeja retangular rasa (diagonal longa esq-baixo -> dir-cima)
  for (let dy = -6; dy <= 6; dy++) {
    const y = 16 + dy;
    const xStart = Math.max(3, 6 - dy * 2);
    const xEnd = Math.min(28, 25 - dy * 2);
    for (let x = xStart; x <= xEnd; x++) {
      const distL = x - xStart;
      const distR = xEnd - x;
      const isRim = dy === -6 || dy === 6 || distL <= 1 || distR <= 1;
      if (isRim) {
        px(img, x, y, dy < 0 || distL <= 1 ? "#f1f5f9" : "#94a3b8");
      } else {
        const inner = dy === -5 || distL === 2 ? "#475569" : "#64748b";
        px(img, x, y, inner);
      }
    }
  }
  // Fundo/lateral externa inferior da assadeira (espessura de 3px)
  for (let x = 3; x <= 28; x++) {
    for (let y = 26; y >= 10; y--) {
      const o = (y * 32 + x) * 4;
      if (img.data[o + 3] > 0) {
        px(img, x, y + 1, "#64748b");
        px(img, x, y + 2, "#475569");
        break;
      }
    }
  }
  // Brilho especular na borda superior esquerda
  px(img, 15, 10, "#ffffff"); px(img, 16, 10, "#ffffff"); px(img, 17, 10, "#ffffff");
  outline(img, "#0f172a");
  return img;
}

// 3. barril_armazenamento.png — JABBA: barril de madeira escura, aros de ferro e plaquinha com item na frente
function makeBarrilArmazenamento() {
  const img = createCanvas();
  const pal = {
    H: "#7c4a24", M: "#5e3618", D: "#3f220d",
    I: "#94a3b8", i: "#475569",
    P: "#d6b888", p: "#a88754",
    C: "#38bdf8", W: "#e0f2fe",
  };
  const top = [
    "IIIIIIIIIIIIII",
    "IHHMHHMHHMHHMI",
    "IMMMHHMHHMMMHI",
    "IHHMHHMHHMHHMI",
    "IMMDMMMDMMMDDi",
    "IHHMHHMHHMHHMi",
    "IMMMHHMHHMMMHi",
    "IHHMHHMHHMHHMi",
    "IMMDMMMDMMMDDi",
    "IHHMHHMHHMHHMi",
    "IMMMHHMHHMMMHi",
    "IHHMHHMHHMHHMi",
    "IMMDMMMDMMMDDi",
    "iiiiiiiiiiiiii",
  ];
  // Frente com aros de ferro + plaquinha de item (diamante azul)
  const front = [
    "HMDHMDHMDHMDHM",
    "IIIIIIIIIIIIII",
    "iiiiiiiiiiiiii",
    "HMDPPPPPPPPDHM",
    "HMDPppCWppPDHM",
    "HMDPpCWWCpPDHM",
    "HMDPpCCCCpPDHM",
    "HMDPppCCppPDHM",
    "HMDPppppppPDHM",
    "HMDPPPPPPPPDHM",
    "HMDHMDHMDHMDHM",
    "IIIIIIIIIIIIII",
    "iiiiiiiiiiiiii",
    "DMDHMDHMDHMDDD",
  ];
  const side = [
    "HMDHMDHMDHMDHM",
    "IIIIIIIIIIIIII",
    "iiiiiiiiiiiiii",
    "HMDHMDHMDHMDHM",
    "HMDHMDHMDHMDHM",
    "HMDHMDHMDHMDHM",
    "HMDHMDHMDHMDHM",
    "HMDHMDHMDHMDHM",
    "HMDHMDHMDHMDHM",
    "HMDHMDHMDHMDHM",
    "HMDHMDHMDHMDHM",
    "IIIIIIIIIIIIII",
    "iiiiiiiiiiiiii",
    "DMDHMDHMDHMDDD",
  ];
  isoCube(img, { top, front, side, pal, unshaded: "CW" });
  outline(img, "#140b05");
  return img;
}

// 4 & 5. Barril Aberto em Cima (Madeira / Pedra) — formato cilíndrico aberto com 2 aros de ferro
function makeBarrilAberto(cH, cM, cD, cIn, cInD) {
  const img = createCanvas();
  // Corpo cilíndrico (x=6..25, y=9..27)
  for (let y = 9; y <= 27; y++) {
    const curvedBot = y >= 25 ? y - 24 : 0;
    const xL = 6 + curvedBot;
    const xR = 25 - curvedBot;
    const isHoop = y === 13 || y === 14 || y === 22 || y === 23;
    for (let x = xL; x <= xR; x++) {
      const lit = x < 16;
      if (isHoop) {
        const isTopHoop = y === 13 || y === 22;
        px(img, x, y, lit ? (isTopHoop ? "#cbd5e1" : "#64748b") : (isTopHoop ? "#94a3b8" : "#334155"));
      } else {
        const seam = (x - 6) % 4 === 0;
        px(img, x, y, seam ? cD : (lit ? (x < 12 ? cH : cM) : cD));
      }
    }
  }
  // Boca aberta oval no topo (y=4..12, x=6..25)
  for (let dy = -4; dy <= 4; dy++) {
    const y = 8 + dy;
    const shrink = Math.abs(dy) >= 3 ? (Math.abs(dy) === 4 ? 4 : 2) : (Math.abs(dy) === 2 ? 1 : 0);
    const xL = 6 + shrink;
    const xR = 25 - shrink;
    for (let x = xL; x <= xR; x++) {
      const isRim = Math.abs(dy) === 4 || x <= xL + 1 || x >= xR - 1 || dy === 3;
      if (isRim) {
        px(img, x, y, dy < 0 || x < 15 ? cH : cM);
      } else {
        px(img, x, y, dy < 0 ? cInD : cIn);
      }
    }
  }
  outline(img, "#120d0a");
  return img;
}

// 6. bateria.png — Caixa de metal com barra verde de carga na frente e dois polos em cima (vermelho + e preto -)
function makeBateria() {
  const img = createCanvas();
  const pal = {
    H: "#cbd5e1", M: "#94a3b8", D: "#475569", S: "#1e293b",
    G: "#22c55e", L: "#86efac", g: "#14532d",
  };
  const top = [
    "SSSSSSSSSSSSSS",
    "SHHHHHHHHHHHHS",
    "SHMMMMMMMMMMHS",
    "SHMMMMMMMMMMHS",
    "SHMMMMMMMMMMHS",
    "SHMMMMMMMMMMHS",
    "SHMMMMMMMMMMHS",
    "SHMMMMMMMMMMHS",
    "SHMMMMMMMMMMHS",
    "SHMMMMMMMMMMHS",
    "SHMMMMMMMMMMHS",
    "SHMMMMMMMMMMHS",
    "SHDDDDDDDDDDHS",
    "SSSSSSSSSSSSSS",
  ];
  const front = [
    "SSSSSSSSSSSSSS",
    "SHHHHHHHHHHHHS",
    "SHMSSggggSSMHS",
    "SHMSgLLLLgSMHS",
    "SHMSgGGGGgSMHS",
    "SHMSggggggSMHS",
    "SHMSgLLLLgSMHS",
    "SHMSgGGGGgSMHS",
    "SHMSggggggSMHS",
    "SHMSgLLLLgSMHS",
    "SHMSgGGGGgSMHS",
    "SHMSSggggSSMHS",
    "SHDDDDDDDDDDHS",
    "SSSSSSSSSSSSSS",
  ];
  const side = [
    "SSSSSSSSSSSSSS",
    "SHHHHHHHHHHHHS",
    "SHMMMMMMMMMMHS",
    "SHMSSSMMMSSMHS",
    "SHMMMMMMMMMMHS",
    "SHMSSSMMMSSMHS",
    "SHMMMMMMMMMMHS",
    "SHMSSSMMMSSMHS",
    "SHMMMMMMMMMMHS",
    "SHMSSSMMMSSMHS",
    "SHMMMMMMMMMMHS",
    "SHMMMMMMMMMMHS",
    "SHDDDDDDDDDDHS",
    "SSSSSSSSSSSSSS",
  ];
  isoCube(img, { top, front, side, pal, yOff: 2, unshaded: "GL" });
  // Polo vermelho (+) à esquerda no topo
  rect(img, 10, 4, 4, 4, "#dc2626");
  rect(img, 10, 3, 4, 1, "#fca5a5");
  px(img, 11, 5, "#ffffff"); px(img, 12, 5, "#ffffff");
    // (completado à parte: o arquivo veio cortado aqui) polo preto (-) à direita
  rect(img, 18, 7, 4, 4, "#1e293b");
  rect(img, 18, 6, 4, 1, "#64748b");
  outline(img, "#0d1016");
  return img;
}

const BLOCOS = {
  "armazem_corpos.png": makeArmazemCorpos(),
  "assadeira.png": makeAssadeira(),
  "barril_armazenamento.png": makeBarrilArmazenamento(),
  "barril_madeira.png": makeBarrilAberto("#a16a3a", "#7c4a24", "#4a2a12", "#3a2414", "#24160b"),
  "barril_pedra.png": makeBarrilAberto("#a8a29e", "#78716c", "#44403c", "#3f3c39", "#292524"),
  "bateria.png": makeBateria(),
};
for (const [f, img] of Object.entries(BLOCOS)) {
  const p = `RP/textures/items/cl/arte/blocos/${f}`;
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, Buffer.from(encodePngBase64(img), "base64"));
}
console.log("ok", Object.keys(BLOCOS).length);
