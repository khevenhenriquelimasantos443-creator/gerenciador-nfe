// tools/gerar-rodada2-parte2-lote1.mjs
// Rodada 2 — Parte 2 (Blocos 32x32 isométricos) — Lote 1 de 4 (#1 a #25)
import fs from "node:fs";
import path from "node:path";
import { deflateSync } from "node:zlib";

const CRC = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (b) => {
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (t, d) => {
  const tb = Buffer.from(t, "ascii"), l = Buffer.alloc(4), c = Buffer.alloc(4);
  l.writeUInt32BE(d.length);
  c.writeUInt32BE(crc32(Buffer.concat([tb, d])));
  return Buffer.concat([l, tb, d, c]);
};
function toPngBase64(img) {
  const ih = Buffer.alloc(13);
  ih.writeUInt32BE(32, 0); ih.writeUInt32BE(32, 4); ih[8] = 8; ih[9] = 6;
  const raw = Buffer.alloc((32 * 4 + 1) * 32);
  for (let y = 0; y < 32; y++) {
    raw[y * 129] = 0;
    Buffer.from(img.data.buffer, y * 128, 128).copy(raw, y * 129 + 1);
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ih), chunk("IDAT", deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0)),
  ]).toString("base64");
}

const mk = () => ({ data: new Uint8ClampedArray(32 * 32 * 4) });
const rgb = (h) => {
  const s = h.replace("#", "");
  return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
};
const sh = (h, f) => {
  const [r, g, b] = rgb(h);
  const c = (v) => Math.max(0, Math.min(255, Math.round(v * f))).toString(16).padStart(2, "0");
  return `#${c(r)}${c(g)}${c(b)}`;
};
const px = (im, x, y, h) => {
  if (!h || x < 0 || y < 0 || x >= 32 || y >= 32) return;
  const [r, g, b] = rgb(h), o = (y * 32 + x) * 4;
  im.data[o] = r; im.data[o + 1] = g; im.data[o + 2] = b; im.data[o + 3] = 255;
};
const rc = (im, x, y, w, h, c) => {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) px(im, i, j, c);
};
function out(im, col = "#0d1016") {
  const s = new Uint8ClampedArray(im.data);
  const on = (x, y) => x >= 0 && y >= 0 && x < 32 && y < 32 && s[(y * 32 + x) * 4 + 3] > 0;
  for (let y = 0; y < 32; y++)
    for (let x = 0; x < 32; x++)
      if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) px(im, x, y, col);
}
function iso(im, top, front, side, pal, { yOff = 0, un = "" } = {}) {
  const g = (m, u, v, f) => {
    const ch = m[v]?.[u];
    if (!ch || ch === ".") return null;
    return un.includes(ch) ? pal[ch] : sh(pal[ch], f);
  };
  for (let y = 2; y <= 14; y++) {
    const d = Math.abs(y - 8);
    for (let x = 2 + d * 2; x <= 29 - d * 2; x++) {
      const u = Math.max(0, Math.min(13, Math.round((x - 15.5) / 2 + (y - 8) + 6.5)));
      const v = Math.max(0, Math.min(13, Math.round(-(x - 15.5) / 2 + (y - 8) + 6.5)));
      px(im, x, y + yOff, g(top, u, v, 1.05));
    }
  }
  for (let i = 0; i < 14; i++) {
    const ys = 9 + Math.floor(i / 2);
    for (let v = 0; v < 14; v++) px(im, 2 + i, ys + v + yOff, g(front, i, v, 0.92));
  }
  for (let j = 0; j < 14; j++) {
    const ys = 15 - Math.floor(j / 2);
    for (let v = 0; v < 14; v++) px(im, 16 + j, ys + v + yOff, g(side, j, v, 0.72));
  }
}

// ============================================================================
// #1 a #25 — Cada bloco com sua forma 3D isométrica e detalhes exclusivos
// ============================================================================
const MFR_PAL = { H: "#e2e8f0", M: "#cbd5e1", D: "#64748b", K: "#1e293b", S: "#334155" };
const MFR_TOP = [
  "KKKKKKKKKKKKKK","KHHHHHHHHHHHHK","KHMMMMMMMMMMHK","KHMMKKKKKKMMHK","KHMMKMMMMKMMHK",
  "KHMMKMMMMKMMHK","KHMMKMMMMKMMHK","KHMMKMMMMKMMHK","KHMMKMMMMKMMHK","KHMMKMMMMKMMHK",
  "KHMMKKKKKKMMHK","KHMMMMMMMMMMHK","KHDDDDDDDDDDHK","KKKKKKKKKKKKKK",
];
const MFR_SIDE = [
  "KKKKKKKKKKKKKK","KHHHHHHHHHHHHK","KHKMMMMMMMMKHK","KHKMMMMMMMMKHK","KHMMMMMMMMMMHK",
  "KHMMDDDDDDMMHK","KHMMDDDDDDMMHK","KHMMDDDDDDMMHK","KHMMDDDDDDMMHK","KHMMMMMMMMMMHK",
  "KHKMMMMMMMMKHK","KHKMMMMMMMMKHK","KHDDDDDDDDDDHK","KKKKKKKKKKKKKK",
];

function barrilAberto(cH, cM, cD, cIn, cInD) {
  const im = mk();
  for (let y = 9; y <= 27; y++) {
    const k = y >= 25 ? y - 24 : 0, hoop = y === 13 || y === 14 || y === 22 || y === 23;
    for (let x = 6 + k; x <= 25 - k; x++) {
      const lit = x < 16;
      if (hoop) px(im, x, y, lit ? (y === 13 || y === 22 ? "#cbd5e1" : "#64748b") : (y === 13 || y === 22 ? "#94a3b8" : "#334155"));
      else px(im, x, y, (x - 6) % 4 === 0 ? cD : lit ? (x < 12 ? cH : cM) : cD);
    }
  }
  for (let dy = -4; dy <= 4; dy++) {
    const s = Math.abs(dy) === 4 ? 4 : Math.abs(dy) === 3 ? 2 : Math.abs(dy) === 2 ? 1 : 0;
    for (let x = 6 + s; x <= 25 - s; x++) {
      const rim = Math.abs(dy) === 4 || x <= 7 + s || x >= 24 - s || dy === 3;
      px(im, x, 8 + dy, rim ? (dy < 0 || x < 15 ? cH : cM) : dy < 0 ? cInD : cIn);
    }
  }
  out(im, "#120d0a");
  return im;
}

function celulaThermal(cH, cM, cD, cRim, cCoreH, cCoreM, cCoreD) {
  const im = mk();
  const pal = { H: cH, M: cM, D: cD, R: cRim, G: cCoreH, C: cCoreM, E: cCoreD, K: "#111827" };
  const f = [
    "RRHHHHHHHHHHRR","RRHKKKKKKKKHRR","HKKMMMMMMMMKKH","HKMEEEEEEEEMKH",
    "HKMECCCCCCEMKH","HKMECGGGGCEmKH".replace("m","M"),"HKMECGWWGCEMKH".replace(/W/g,"G"),
    "HKMECGWWGCEMKH".replace(/W/g,"G"),"HKMECGGGGCEmKH".replace("m","M"),"HKMECCCCCCEMKH",
    "HKMEEEEEEEEMKH","HKKDDDDDDDDKKH","RRDKKKKKKKKDRR","RRDDDDDDDDDDRR",
  ];
  iso(im, f, f, f, pal, { un: "GCE" });
  out(im, "#0b0e14");
  return im;
}

function condensador(cH, cM, cD, cTrim, cW1, cW2, cW3) {
  const im = mk();
  const pal = { H: cH, M: cM, D: cD, T: cTrim, K: "#111827", A: cW1, B: cW2, C: cW3, W: "#ffffff" };
  const top = [
    "TTHHHHHHHHHHTT","TTHMMMMMMMMHTT","HHMKKKKKKKKMHH","HMKCCCCCCCCKMH",
    "HMKCBBBBBBCKMH","HMKCBWAABBCKMH","HMKCBAAABBCKMH","HMKCBBBBBBCKMH",
    "HMKCBBBBBBCKMH","HMKCCCCCCCCKMH","HHMKKKKKKKKMHH","HHDDDDDDDDDDHH",
    "TTDDDDDDDDDDTT","TTTTTTTTTTTTTT",
  ];
  const front = [
    "TTHHHHHHHHHHTT","TTKKKKKKKKKKTT","HMKCCCCCCCCKMH","HMKCBWCCWCBKMH",
    "HMKCBCCBWCBKMH","HMKCBBBBBBCKMH","HMKCBWAAAABKMH","HMKCBAAAAABKMH",
    "HMKCBAAAAABKMH","HMKCBBBBBBCKMH","HMKCCCCCCCCKMH","TTKKKKKKKKKKTT",
    "TTDDDDDDDDDDTT","TTTTTTTTTTTTTT",
  ];
  const side = [
    "TTHHHHHHHHHHTT","TTHMMMMMMMMHTT","HMMMTTTTTTMMMH","HMMMMMMMMMMMMH",
    "HMMKKMMMMKKMMH","HMMKKMMMMKKMMH","HMMMMMMMMMMMMH","HMMMTTTTTTMMMH",
    "HMMKKMMMMKKMMH","HMMKKMMMMKKMMH","HMMMMMMMMMMMMH","HHDDDDDDDDDDHH",
    "TTDDDDDDDDDDTT","TTTTTTTTTTTTTT",
  ];
  iso(im, top, front, side, pal, { un: "ABCW" });
  out(im, "#0b1118");
  return im;
}

const BUILDERS = [
  // 1. armazem_corpos.png — Sync: cápsula alta de vidro em pé, metal branco, luz verde, silhueta de corpo dentro
  ["armazem_corpos.png", () => {
    const im = mk();
    rc(im, 9, 25, 14, 4, "#94a3b8"); rc(im, 10, 24, 12, 2, "#e2e8f0");
    rc(im, 11, 26, 10, 2, "#475569"); rc(im, 12, 27, 8, 1, "#22c55e");
    rc(im, 10, 6, 12, 19, "#0f2e24"); rc(im, 11, 7, 10, 17, "#164e3b");
    rc(im, 9, 5, 2, 20, "#e2e8f0"); rc(im, 21, 5, 2, 20, "#94a3b8");
    rc(im, 11, 7, 1, 17, "#4ade80"); rc(im, 20, 7, 1, 17, "#22c55e");
    rc(im, 14, 9, 4, 4, "#0b1318"); rc(im, 13, 13, 6, 6, "#0b1318");
    rc(im, 14, 19, 1, 5, "#0b1318"); rc(im, 17, 19, 1, 5, "#0b1318");
    px(im, 12, 8, "#bbf7d0"); px(im, 13, 9, "#bbf7d0"); px(im, 12, 14, "#86efac");
    rc(im, 9, 3, 14, 3, "#cbd5e1"); rc(im, 11, 2, 10, 2, "#f8fafc"); rc(im, 12, 4, 8, 1, "#4ade80");
    out(im, "#091014"); return im;
  }],

  // 2. assadeira.png — Forma retangular de metal raso vista de cima em perspectiva, borda brilhante
  ["assadeira.png", () => {
    const im = mk();
    for (let dy = -6; dy <= 6; dy++) {
      const y = 16 + dy, x0 = Math.max(3, 6 - dy * 2), x1 = Math.min(28, 25 - dy * 2);
      for (let x = x0; x <= x1; x++) {
        const rim = dy === -6 || dy === 6 || x - x0 <= 1 || x1 - x <= 1;
        px(im, x, y, rim ? (dy < 0 || x - x0 <= 1 ? "#f1f5f9" : "#94a3b8") : (dy === -5 || x - x0 === 2 ? "#475569" : "#64748b"));
      }
    }
    for (let x = 3; x <= 28; x++)
      for (let y = 26; y >= 10; y--)
        if (im.data[(y * 32 + x) * 4 + 3] > 0) { px(im, x, y + 1, "#64748b"); px(im, x, y + 2, "#475569"); break; }
    px(im, 15, 10, "#ffffff"); px(im, 16, 10, "#ffffff"); px(im, 17, 10, "#ffffff");
    out(im, "#0f172a"); return im;
  }],

  // 3. barril_armazenamento.png — JABBA: madeira escura, aros de ferro e plaquinha com item na frente
  ["barril_armazenamento.png", () => {
    const im = mk();
    const pal = { H: "#7c4a24", M: "#5e3618", D: "#3f220d", I: "#94a3b8", i: "#475569", P: "#d6b888", p: "#a88754", C: "#38bdf8", W: "#e0f2fe" };
    const top = [
      "IIIIIIIIIIIIII","IHHMHHMHHMHHMI","IMMMHHMHHMMMHI","IHHMHHMHHMHHMI","IMMDMMMDMMMDDi",
      "IHHMHHMHHMHHMi","IMMMHHMHHMMMHi","IHHMHHMHHMHHMi","IMMDMMMDMMMDDi","IHHMHHMHHMHHMi",
      "IMMMHHMHHMMMHi","IHHMHHMHHMHHMi","IMMDMMMDMMMDDi","iiiiiiiiiiiiii",
    ];
    const front = [
      "HMDHMDHMDHMDHM","IIIIIIIIIIIIII","iiiiiiiiiiiiii","HMDPPPPPPPPDHM","HMDPppCWppPDHM",
      "HMDPpCWWCpPDHM","HMDPpCCCCpPDHM","HMDPppCCppPDHM","HMDPppppppPDHM","HMDPPPPPPPPDHM",
      "HMDHMDHMDHMDHM","IIIIIIIIIIIIII","iiiiiiiiiiiiii","DMDHMDHMDHMDDD",
    ];
    const side = [
      "HMDHMDHMDHMDHM","IIIIIIIIIIIIII","iiiiiiiiiiiiii","HMDHMDHMDHMDHM","HMDHMDHMDHMDHM",
      "HMDHMDHMDHMDHM","HMDHMDHMDHMDHM","HMDHMDHMDHMDHM","HMDHMDHMDHMDHM","HMDHMDHMDHMDHM",
      "HMDHMDHMDHMDHM","IIIIIIIIIIIIII","iiiiiiiiiiiiii","DMDHMDHMDHMDDD",
    ];
    iso(im, top, front, side, pal, { un: "CW" });
    out(im, "#140b05"); return im;
  }],

  // 4. barril_madeira.png — Barril de madeira aberto em cima com 2 aros de ferro
  ["barril_madeira.png", () => barrilAberto("#b87b44", "#8f5828", "#5c3414", "#45240d", "#2b1406")],

  // 5. barril_pedra.png — Mesmo barril aberto, mas de pedra cinza com 2 aros de ferro
  ["barril_pedra.png", () => barrilAberto("#b0b5bc", "#828891", "#525861", "#3b4047", "#23262b")],

  // 6. bateria.png — Caixa de metal com barra verde de carga na frente e polos vermelho (+) e preto (-) em cima
  ["bateria.png", () => {
    const im = mk();
    const pal = { H: "#cbd5e1", M: "#94a3b8", D: "#475569", S: "#1e293b", G: "#22c55e", L: "#86efac", g: "#14532d" };
    const top = [
      "SSSSSSSSSSSSSS","SHHHHHHHHHHHHS","SHMMMMMMMMMMHS","SHMMMMMMMMMMHS","SHMMMMMMMMMMHS",
      "SHMMMMMMMMMMHS","SHMMMMMMMMMMHS","SHMMMMMMMMMMHS","SHMMMMMMMMMMHS","SHMMMMMMMMMMHS",
      "SHMMMMMMMMMMHS","SHMMMMMMMMMMHS","SHDDDDDDDDDDHS","SSSSSSSSSSSSSS",
    ];
    const front = [
      "SSSSSSSSSSSSSS","SHHHHHHHHHHHHS","SHMSSggggSSMHS","SHMSgLLLLgSMHS","SHMSgGGGGgSMHS",
      "SHMSggggggSMHS","SHMSgLLLLgSMHS","SHMSgGGGGgSMHS","SHMSggggggSMHS","SHMSgLLLLgSMHS",
      "SHMSgGGGGgSMHS","SHMSSggggSSMHS","SHDDDDDDDDDDHS","SSSSSSSSSSSSSS",
    ];
    const side = [
      "SSSSSSSSSSSSSS","SHHHHHHHHHHHHS","SHMMMMMMMMMMHS","SHMSSSMMMSSMHS","SHMMMMMMMMMMHS",
      "SHMSSSMMMSSMHS","SHMMMMMMMMMMHS","SHMSSSMMMSSMHS","SHMMMMMMMMMMHS","SHMSSSMMMSSMHS",
      "SHMMMMMMMMMMHS","SHMMMMMMMMMMHS","SHDDDDDDDDDDHS","SSSSSSSSSSSSSS",
    ];
    iso(im, top, front, side, pal, { yOff: 2, un: "GL" });
    rc(im, 10, 4, 4, 4, "#dc2626"); rc(im, 10, 3, 4, 1, "#fca5a5"); px(im, 11, 5, "#ffffff"); px(im, 12, 5, "#ffffff");
    rc(im, 18, 4, 4, 4, "#1e293b"); rc(im, 18, 3, 4, 1, "#64748b"); px(im, 19, 5, "#cbd5e1"); px(im, 20, 5, "#cbd5e1");
    out(im, "#0b0f17"); return im;
  }],

  // 7. bloco_maquina.png — MineFactory: caixa de metal claro vazia com treliça em X e cantos reforçados
  ["bloco_maquina.png", () => {
    const im = mk();
    const pal = { H: "#f1f5f9", M: "#cbd5e1", D: "#64748b", S: "#334155", K: "#1e293b" };
    const f = [
      "KKHHHHHHHHHHKK","KKHMMMMMMMMHKK","HHMKKDDDDKKMHH","HMKDDKKKKDDKMH",
      "HMKDKM..MKDKMH","HMKDK.MM.KDKMH","HMKDK.MM.KDKMH","HMKDK.MM.KDKMH",
      "HMKDKM..MKDKMH","HMKDDKKKKDDKMH","HHMKKDDDDKKMHH","KKDDDDDDDDDDKK",
      "KKDDDDDDDDDDKK","KKKKKKKKKKKKKK",
    ];
    iso(im, f, f, f, pal);
    out(im, "#0f172a"); return im;
  }],

  // 8. cabide_armadura.png — BiblioCraft: suporte de madeira em pé em forma de T com peitoral de ferro pendurado
  ["cabide_armadura.png", () => {
    const im = mk();
    // Base isométrica de madeira (y=24..28)
    for (let dy = -2; dy <= 2; dy++) {
      const sp = 6 - Math.abs(dy) * 2;
      for (let dx = -sp; dx <= sp; dx++) px(im, 16 + dx, 26 + dy, dy < 0 ? "#b87b44" : "#8f5828");
    }
    rc(im, 15, 6, 3, 20, "#8f5828"); rc(im, 15, 6, 1, 20, "#b87b44"); // poste vertical
    rc(im, 9, 8, 15, 2, "#a36630"); rc(im, 9, 8, 15, 1, "#c78b52"); // travessa em T
    rc(im, 14, 4, 5, 3, "#a36630"); // topo do suporte
    // Peitoral de ferro pendurado na travessa
    rc(im, 9, 10, 4, 5, "#cbd5e1"); rc(im, 19, 10, 4, 5, "#94a3b8"); // ombros
    rc(im, 12, 10, 8, 10, "#cbd5e1"); rc(im, 12, 10, 3, 10, "#f1f5f9"); // peito iluminado
    rc(im, 17, 10, 3, 10, "#64748b"); // sombra direita
    rc(im, 14, 10, 4, 2, "#475569"); // gola
    rc(im, 12, 18, 8, 2, "#475569"); // cinto inferior
    out(im, "#140c06"); return im;
  }],

  // 9. cabo.png — Cilindro de cobre deitado com ponta laranja aparecendo e isolamento escuro
  ["cabo.png", () => {
    const im = mk();
    // Cilindro diagonal (ponta esq-baixo x=5..11 y=18..24 -> ponta dir-cima x=20..26 y=10..16)
    for (let t = 0; t <= 16; t++) {
      const cx = 7 + t, cy = 20 - Math.floor(t / 2);
      const isIns = t >= 4 && t <= 13;
      const isBand = t === 4 || t === 13;
      for (let dy = -3; dy <= 3; dy++) {
        const col = isBand ? "#64748b" : isIns
          ? (dy <= -2 ? "#475569" : dy <= 0 ? "#334155" : "#1e293b")
          : (dy <= -2 ? "#fdba74" : dy <= 0 ? "#ea580c" : "#9a3412");
        px(im, cx, cy + dy, col);
      }
    }
    // Ponta frontal de cobre brilhante (esquerda-baixo)
    rc(im, 5, 18, 3, 5, "#f97316"); rc(im, 6, 19, 2, 3, "#fed7aa");
    out(im, "#0f172a"); return im;
  }],

  // 10. cacarola.png — Panela funda de metal com tampa e cabo comprido
  ["cacarola.png", () => {
    const im = mk();
    // Cabo comprido saindo pra direita-cima
    for (let i = 0; i < 10; i++) {
      const x = 19 + i, y = 13 - Math.floor(i / 2);
      px(im, x, y, "#b87b44"); px(im, x, y + 1, "#7c4a24");
    }
    // Corpo fundo metálico (x=5..19, y=13..25)
    for (let y = 13; y <= 25; y++) {
      const k = y >= 23 ? y - 22 : 0;
      for (let x = 5 + k; x <= 19 - k; x++) {
        px(im, x, y, x < 10 ? "#e2e8f0" : x < 15 ? "#94a3b8" : "#64748b");
      }
    }
    // Tampa metálica abobadada (y=9..14) + pegador no topo
    for (let dy = -2; dy <= 2; dy++) {
      const s = Math.abs(dy) === 2 ? 2 : 0;
      for (let x = 5 + s; x <= 19 - s; x++) px(im, x, 12 + dy, dy < 0 || x < 12 ? "#f8fafc" : "#cbd5e1");
    }
    rc(im, 10, 7, 5, 2, "#334155"); rc(im, 11, 7, 3, 1, "#94a3b8");
    out(im, "#0f172a"); return im;
  }],

  // 11. cadinho.png — Ex Nihilo: pote de porcelana branca largo e baixo com lava brilhando dentro
  ["cadinho.png", () => {
    const im = mk();
    // Corpo branco de porcelana largo e baixo (x=5..26, y=13..25)
    for (let y = 13; y <= 25; y++) {
      const k = y >= 23 ? y - 22 : 0;
      for (let x = 5 + k; x <= 26 - k; x++) px(im, x, y, x < 14 ? "#f8fafc" : x < 21 ? "#e2e8f0" : "#cbd5e1");
    }
    // Pezinhos do cadinho
    rc(im, 7, 25, 4, 2, "#cbd5e1"); rc(im, 20, 25, 4, 2, "#94a3b8");
    // Borda superior oval + lava laranja-amarela brilhando dentro
    for (let dy = -4; dy <= 4; dy++) {
      const s = Math.abs(dy) === 4 ? 4 : Math.abs(dy) === 3 ? 2 : Math.abs(dy) === 2 ? 1 : 0;
      for (let x = 5 + s; x <= 26 - s; x++) {
        const rim = Math.abs(dy) === 4 || x <= 6 + s || x >= 25 - s || dy === 3;
        if (rim) px(im, x, 12 + dy, x < 16 ? "#ffffff" : "#cbd5e1");
        else px(im, x, 12 + dy, (x + dy) % 5 === 0 ? "#fef08a" : (x + dy) % 2 === 0 ? "#f97316" : "#ea580c");
      }
    }
    out(im, "#1e293b"); return im;
  }],

  // 12. caixa_entrega.png — HQM: caixa de madeira com tampa e ponto de exclamação amarelo (!) na frente
  ["caixa_entrega.png", () => {
    const im = mk();
    const pal = { H: "#c48a4e", M: "#9c6530", D: "#6e4219", K: "#45270c", Y: "#facc15", W: "#fef08a" };
    const top = [
      "KKKKKKKKKKKKKK","KHHHHHHHHHHHHK","KHMMMMMMMMMMHK","KHMMMMMMMMMMHK","KHMMMMMMMMMMHK",
      "KHMMMMMMMMMMHK","KDDDDDDDDDDDDK","KHHHHHHHHHHHHK","KHMMMMMMMMMMHK","KHMMMMMMMMMMHK",
      "KHMMMMMMMMMMHK","KHMMMMMMMMMMHK","KHDDDDDDDDDDHK","KKKKKKKKKKKKKK",
    ];
    const front = [
      "KKKKKKKKKKKKKK","KHHHHHHHHHHHHK","KHMMMDKKDMMMHK","KHMMMKWWKMMMHK","KHMMMKYYKMMMHK",
      "KHMMMKYYKMMMHK","KHMMMKYYKMMMHK","KHMMMKYYKMMMHK","KHMMMDKKDMMMHK","KHMMMKWWKMMMHK",
      "KHMMMKYYKMMMHK","KHMMMDKKDMMMHK","KHDDDDDDDDDDHK","KKKKKKKKKKKKKK",
    ];
    const side = [
      "KKKKKKKKKKKKKK","KHHHHHHHHHHHHK","KHMMMMMMMMMMHK","KHMMMMMMMMMMHK","KHMMMMMMMMMMHK",
      "KHMMMMMMMMMMHK","KHMMMMMMMMMMHK","KHMMMMMMMMMMHK","KHMMMMMMMMMMHK","KHMMMMMMMMMMHK",
      "KHMMMMMMMMMMHK","KHMMMMMMMMMMHK","KHDDDDDDDDDDHK","KKKKKKKKKKKKKK",
    ];
    iso(im, top, front, side, pal, { un: "YW" });
    out(im, "#1c0f05"); return im;
  }],

  // 13..16. Thermal Expansion Energy Cells (mesmo formato, mudando metal e cor da energia)
  ["celula_energia_basica.png", () => celulaThermal("#64748b", "#475569", "#334155", "#3f4d5e", "#b91c1c", "#7f1d1d", "#450a0a")],
  ["celula_energia_redstone.png", () => celulaThermal("#94a3b8", "#64748b", "#475569", "#eab308", "#fca5a5", "#ef4444", "#b91c1c")],
  ["celula_energia_reforcada.png", () => celulaThermal("#e2e8f0", "#cbd5e1", "#94a3b8", "#64748b", "#f87171", "#dc2626", "#991b1b")],
  ["celula_energia_ressonante.png", () => celulaThermal("#7e22ce", "#581c87", "#3b0764", "#22d3ee", "#e0f2fe", "#38bdf8", "#0284c7")],

  // 17. colheitadeira.png — MFR: metal claro, faixas pretas e serra circular na frente
  ["colheitadeira.png", () => {
    const im = mk();
    const pal = { ...MFR_PAL, W: "#ffffff", G: "#94a3b8", R: "#dc2626" };
    const front = [
      "KKKKKKKKKKKKKK","KHHHHHHHHHHHHK","KHMMKKKKKKMMHK","KHMKKWWWWKKMHK","KHKKWGGGGWKKHK",
      "KHKWGWKKWGWKHK","KHKWGKRRKGWKHK","KHKWGKRRKGWKHK","KHKWGWKKWGWKHK","KHKKWGGGGWKKHK",
      "KHMKKWWWWKKMHK","KHMMKKKKKKMMHK","KHDDDDDDDDDDHK","KKKKKKKKKKKKKK",
    ];
    iso(im, MFR_TOP, front, MFR_SIDE, pal, { un: "WR" });
    out(im, "#0d1016"); return im;
  }],

  // 18. colocador_blocos.png — MFR: metal claro, faixas pretas e braço mecânico segurando um bloco na frente
  ["colocador_blocos.png", () => {
    const im = mk();
    const pal = { ...MFR_PAL, Y: "#f59e0b", B: "#a36630", G: "#22c55e" };
    const front = [
      "KKKKKKKKKKKKKK","KHHHHHHHHHHHHK","KHMMKKKKKKMMHK","KHMKSSSSSSKMHK","KHMKSSYYSSKMHK",
      "KHMKSSYYSSKMHK","KHMKSYYYYYKMHK","KHMKGGGGGGKMHK","KHMKGBBBBGKMHK","KHMKGBBBBGKMHK",
      "KHMKBBBBBBKMHK","KHMMKKKKKKMMHK","KHDDDDDDDDDDHK","KKKKKKKKKKKKKK",
    ];
    iso(im, MFR_TOP, front, MFR_SIDE, pal, { un: "YG" });
    out(im, "#0d1016"); return im;
  }],

  // 19. compostadora.png — MFR: metal claro, faixas pretas, janela de adubo marrom e cano em cima
  ["compostadora.png", () => {
    const im = mk();
    const pal = { ...MFR_PAL, B: "#78350f", b: "#451a03", G: "#4ade80" };
    const front = [
      "KKKKKKKKKKKKKK","KHHHHHHHHHHHHK","KHMMKKKKKKMMHK","KHMKbBBBBbKMHK","KHMKBBGBBBKMHK",
      "KHMKBbBBbBKMHK","KHMKBBBBGBKMHK","KHMKBbBBBbKMHK","KHMKBBBBBBKMHK","KHMKBbBBbBKMHK",
      "KHMKbbbbbbKMHK","KHMMKKKKKKMMHK","KHDDDDDDDDDDHK","KKKKKKKKKKKKKK",
    ];
    iso(im, MFR_TOP, front, MFR_SIDE, pal, { yOff: 2, un: "G" });
    rc(im, 13, 3, 6, 5, "#64748b"); rc(im, 13, 3, 2, 5, "#cbd5e1"); rc(im, 12, 2, 8, 2, "#94a3b8");
    out(im, "#0d1016"); return im;
  }],

  // 20. compostor.png — Caixote de madeira aberto cheio de folhas verdes e terra marrom
  ["compostor.png", () => {
    const im = mk();
    const pal = { H: "#b87b44", M: "#8f5828", D: "#5c3414", K: "#361d09", G: "#22c55e", g: "#15803d", B: "#6b3e1b", b: "#4a2910" };
    const top = [
      "HHHHHHHHHHHHHH","HKKKKKKKKKKKKH","HKGgBBgGGBbGKH","HKgGGBbGgBBgKH","HKBBgGGgGBBGKH",
      "HKgGBBGgGBbGKH","HKGGBbGgGGBBKH","HKBbGGBBgGGgKH","HKGGgGBbGGgBKH","HKgBBgGGBBgGKH",
      "HKBBgGGBbGGgKH","HKGgBBgGGgBBKH","HKKKKKKKKKKKKH","DDDDDDDDDDDDDD",
    ];
    const f = [
      "HHHHHHHHHHHHHH","HKMMMMMMMMMMKH","HKHHHHHHHHHHKH","HKMMMMMMMMMMKH","HKDDDDDDDDDDKH",
      "HKHHHHHHHHHHKH","HKMMMMMMMMMMKH","HKDDDDDDDDDDKH","HKHHHHHHHHHHKH","HKMMMMMMMMMMKH",
      "HKDDDDDDDDDDKH","HKHHHHHHHHHHKH","HKDDDDDDDDDDKH","KKKKKKKKKKKKKK",
    ];
    iso(im, top, f, f, pal, { un: "G" });
    out(im, "#170c04"); return im;
  }],

  // 21. compressor_ar.png — PneumaticCraft: máquina verde-acinzentada, manômetro redondo na frente e canos amarelos em cima
  ["compressor_ar.png", () => {
    const im = mk();
    const pal = { H: "#86a397", M: "#5e7a70", D: "#3b524a", K: "#1c2623", W: "#f8fafc", R: "#ef4444", Y: "#facc15" };
    const top = [
      "KKKKKKKKKKKKKK","KHHHHHHHHHHHHK","KHMMMMMMMMMMHK","KHMMMMMMMMMMHK","KHMMKKKKKKMMHK",
      "KHMMKYYYYKMMHK","KHMMKYYYYKMMHK","KHMMKKKKKKMMHK","KHMMMMMMMMMMHK","KHMMMMMMMMMMHK",
      "KHMMMMMMMMMMHK","KHMMMMMMMMMMHK","KHDDDDDDDDDDHK","KKKKKKKKKKKKKK",
    ];
    const front = [
      "KKKKKKKKKKKKKK","KHHHHHHHHHHHHK","KHMMKKKKKKMMHK","KHMKKWWWWKKMHK","KHMKWWWWWKKMHK",
      "KHMKWWWRWWKMHK","KHMKWWRRWWKMHK","KHMKWWRWWWKMHK","KHMKWWWWWWKMHK","KHMKKWWWWKKMHK",
      "KHMMKKKKKKMMHK","KHMMKDDDDKMMHK","KHDDDDDDDDDDHK","KKKKKKKKKKKKKK",
    ];
    const side = [
      "KKKKKKKKKKKKKK","KHHHHHHHHHHHHK","KHMMMMMMMMMMHK","KHMKKKKKKKKMHK","KHMKDDDDDDKMHK",
      "KHMMMMMMMMMMHK","KHMKKKKKKKKMHK","KHMKDDDDDDKMHK","KHMMMMMMMMMMHK","KHMKKKKKKKKMHK",
      "KHMKDDDDDDKMHK","KHMMMMMMMMMMHK","KHDDDDDDDDDDHK","KKKKKKKKKKKKKK",
    ];
    iso(im, top, front, side, pal, { yOff: 2, un: "WRY" });
    rc(im, 11, 3, 3, 5, "#eab308"); rc(im, 11, 3, 1, 5, "#fef08a");
    rc(im, 18, 3, 3, 5, "#eab308"); rc(im, 18, 3, 1, 5, "#fef08a");
    rc(im, 11, 2, 10, 2, "#facc15");
    out(im, "#0c1210"); return im;
  }],

  // 22. condensador_agua.png — Caixa de metal com vidro na frente mostrando água azul e gotas escorrendo
  ["condensador_agua.png", () => condensador("#e2e8f0", "#cbd5e1", "#64748b", "#94a3b8", "#38bdf8", "#0284c7", "#075985")],

  // 23. condensador_avancado.png — Mesmo condensador, metal escuro com detalhes dourados e água mais clara
  ["condensador_avancado.png", () => condensador("#475569", "#334155", "#1e293b", "#eab308", "#7dd3fc", "#38bdf8", "#0284c7")],

  // 24. construtor_corpos.png — Sync: cabine de vidro alta com braços mecânicos dentro e luz azul
  ["construtor_corpos.png", () => {
    const im = mk();
    rc(im, 9, 25, 14, 4, "#94a3b8"); rc(im, 10, 24, 12, 2, "#e2e8f0");
    rc(im, 11, 26, 10, 2, "#475569"); rc(im, 12, 27, 8, 1, "#38bdf8");
    rc(im, 10, 6, 12, 19, "#0c2238"); rc(im, 11, 7, 10, 17, "#123759");
    rc(im, 9, 5, 2, 20, "#e2e8f0"); rc(im, 21, 5, 2, 20, "#94a3b8");
    rc(im, 11, 7, 1, 17, "#38bdf8"); rc(im, 20, 7, 1, 17, "#0284c7");
    // Braços mecânicos articulados + núcleo holográfico azul no meio
    rc(im, 11, 10, 4, 2, "#cbd5e1"); rc(im, 17, 10, 4, 2, "#94a3b8");
    rc(im, 11, 17, 4, 2, "#cbd5e1"); rc(im, 17, 17, 4, 2, "#94a3b8");
    rc(im, 14, 11, 4, 9, "#38bdf8"); rc(im, 15, 12, 2, 7, "#e0f2fe");
    rc(im, 9, 3, 14, 3, "#cbd5e1"); rc(im, 11, 2, 10, 2, "#f8fafc"); rc(im, 12, 4, 8, 1, "#38bdf8");
    out(im, "#091018"); return im;
  }],

  // 25. cubo_energia_avancado.png — Mekanism: aço cinza-claro, bordas escuras e cristal vermelho no centro de cada face
  ["cubo_energia_avancado.png", () => {
    const im = mk();
    const pal = { H: "#e2e8f0", M: "#94a3b8", D: "#475569", K: "#1e293b", W: "#fecaca", R: "#ef4444", r: "#b91c1c" };
    const f = [
      "KKHHHHHHHHHHKK","KHMMMMMMMMMMHK","HMKKDDDDDDKKMH","HMKDKKKKKKDKMH",
      "HMKDKrrrrKDKMH","HMKDKrRRrKDKMH","HMKDKrWRrKDKMH","HMKDKrRRrKDKMH",
      "HMKDKrrrrKDKMH","HMKDKKKKKKDKMH","HMKKDDDDDDKKMH","KHDDDDDDDDDDHK",
      "KKDDDDDDDDDDKK","KKKKKKKKKKKKKK",
    ];
    iso(im, f, f, f, pal, { un: "WRr" });
    out(im, "#0b0e14"); return im;
  }],
];

const ARTES = BUILDERS.map(([file, fn]) => ({
  path: `RP/textures/items/cl/arte/blocos/${file}`,
  base64: toPngBase64(fn()),
}));

for (const item of ARTES) {
  fs.mkdirSync(path.dirname(item.path), { recursive: true });
  fs.writeFileSync(item.path, Buffer.from(item.base64, "base64"));
}

console.log(`Rodada 2 — Parte 2 (Lote 1: #1 a #25) concluído! ${ARTES.length} blocos 32x32 salvos.`);