// tools/gerar-rodada2-parte2-lote2.mjs
// Rodada 2 — Parte 2 (Blocos 32x32 isométricos) — Lote 2 de 4 (#26 a #50)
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
function iso(im, top, front, side, pal, { yOff = 0, h = 14, un = "" } = {}) {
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
    for (let v = 0; v < h; v++) px(im, 2 + i, ys + v + yOff, g(front, i, v, 0.92));
  }
  for (let j = 0; j < 14; j++) {
    const ys = 15 - Math.floor(j / 2);
    for (let v = 0; v < h; v++) px(im, 16 + j, ys + v + yOff, g(side, j, v, 0.72));
  }
}

// Paletas e carcaças compartilhadas por mod (conforme LEIAME)
const MFR_PAL = { H: "#e2e8f0", M: "#cbd5e1", D: "#64748b", K: "#1e293b", S: "#334155" };
const MFR_SIDE = [
  "KKKKKKKKKKKKKK","KHHHHHHHHHHHHK","KHKMMMMMMMMKHK","KHKMMMMMMMMKHK","KHMMMMMMMMMMHK",
  "KHMMDDDDDDMMHK","KHMMDDDDDDMMHK","KHMMDDDDDDMMHK","KHMMDDDDDDMMHK","KHMMMMMMMMMMHK",
  "KHKMMMMMMMMKHK","KHKMMMMMMMMKHK","KHDDDDDDDDDDHK","KKKKKKKKKKKKKK",
];
const TH_PAL = { B: "#d97706", b: "#92400e", H: "#64748b", M: "#475569", D: "#334155", K: "#111827" };
const TH_TOP = [
  "BBHHHHHHHHHHBB","BBHMMMMMMMMHBB","HHMKKKKKKKKMHH","HMKMMMMMMMMKMH","HMKMDDDDDDMKMH",
  "HMKMDMMMMDMKMH","HMKMDMMMMDMKMH","HMKMDMMMMDMKMH","HMKMDMMMMDMKMH","HMKMDDDDDDMKMH",
  "HMKMMMMMMMMKMH","HHMKKKKKKKKMHH","BBDDDDDDDDDDBB","BBBBBBBBBBBBBB",
];
const TH_SIDE = [
  "BBHHHHHHHHHHBB","BBHMMMMMMMMHBB","HHMKKKKKKKKMHH","HMKMMMMMMMMKMH","HMKMKKKKKKMKMH",
  "HMKMKDDDDKMKMH","HMKMKDDDDKMKMH","HMKMKDDDDKMKMH","HMKMKDDDDKMKMH","HMKMKKKKKKMKMH",
  "HMKMMMMMMMMKMH","HHMKKKKKKKKMHH","BBDDDDDDDDDDBB","BBBBBBBBBBBBBB",
];
const MEK_PAL = { H: "#e2e8f0", M: "#94a3b8", D: "#475569", K: "#1e293b", S: "#334155" };
const MEK_TOP = [
  "KKHHHHHHHHHHKK","KHMMMMMMMMMMHK","HMKKDDDDDDKKMH","HMKDMMMMMMDKMH","HMKDMKKKKMDKMH",
  "HMKDMKSSKMDKMH","HMKDMKSSKMDKMH","HMKDMKSSKMDKMH","HMKDMKSSKMDKMH","HMKDMKKKKMDKMH",
  "HMKDMMMMMMDKMH","HMKKDDDDDDKKMH","KHDDDDDDDDDDHK","KKKKKKKKKKKKKK",
];
const MEK_SIDE = [
  "KKHHHHHHHHHHKK","KHMMMMMMMMMMHK","HMKKDDDDDDKKMH","HMKDSSSSSSDKMH","HMKDSKKKKSDKMH",
  "HMKDSKDDKSDKMH","HMKDSKDDKSDKMH","HMKDSKDDKSDKMH","HMKDSKDDKSDKMH","HMKDSKKKKSDKMH",
  "HMKDSSSSSSDKMH","HMKKDDDDDDKKMH","KHDDDDDDDDDDHK","KKKKKKKKKKKKKK",
];

function cuboMek(cW, cR, cr) {
  const im = mk();
  const pal = { ...MEK_PAL, W: cW, R: cR, r: cr };
  const f = [
    "KKHHHHHHHHHHKK","KHMMMMMMMMMMHK","HMKKDDDDDDKKMH","HMKDKKKKKKDKMH","HMKDKrrrrKDKMH",
    "HMKDKrRRrKDKMH","HMKDKrWRrKDKMH","HMKDKrRRrKDKMH","HMKDKrrrrKDKMH","HMKDKKKKKKDKMH",
    "HMKKDDDDDDKKMH","KHDDDDDDDDDDHK","KKDDDDDDDDDDKK","KKKKKKKKKKKKKK",
  ];
  iso(im, f, f, f, pal, { un: "WRr" });
  out(im, "#0b0e14"); return im;
}

const BUILDERS = [
  // 26..28. Cubos de Energia Mekanism (Básico=cinza, Ultimate=roxo, Elite=azul-ciano)
  ["cubo_energia_basico.png", () => cuboMek("#f8fafc", "#cbd5e1", "#64748b")],
  ["cubo_energia_definitivo.png", () => cuboMek("#f5d0fe", "#a855f7", "#6b21a8")],
  ["cubo_energia_elite.png", () => cuboMek("#cffafe", "#22d3ee", "#0284c7")],

  // 29. dinamo_redstone.png — Thermal: base cinza baixa, cilindro vermelho de redstone em cima e bobinas de cobre
  ["dinamo_redstone.png", () => {
    const im = mk();
    const pal = { H: "#94a3b8", M: "#64748b", D: "#334155", K: "#1e293b", C: "#ea580c", c: "#9a3412" };
    const top = [
      "KKKKKKKKKKKKKK","KHHHHHHHHHHHHK","KHMMMMMMMMMMHK","KHMMCCCCCCMMHK","KHMMCCCCCCMMHK",
      "KHMMCCCCCCMMHK","KHMMCCCCCCMMHK","KHMMCCCCCCMMHK","KHMMCCCCCCMMHK","KHMMCCCCCCMMHK",
      "KHMMCCCCCCMMHK","KHMMMMMMMMMMHK","KHDDDDDDDDDDHK","KKKKKKKKKKKKKK",
    ];
    const side = [
      "KKKKKKKKKKKKKK","KHHHHHHHHHHHHK","KHMMcCCCCcMMHK","KHMMcCCCCcMMHK","KHDDDDDDDDDDHK","KKKKKKKKKKKKKK",
    ];
    iso(im, top, side, side, pal, { yOff: 9, h: 6, un: "C" });
    // Cilindro vermelho de redstone + anéis de cobre no topo
    rc(im, 10, 7, 12, 10, "#dc2626"); rc(im, 10, 7, 4, 10, "#f87171"); rc(im, 19, 7, 3, 10, "#991b1b");
    rc(im, 11, 5, 10, 3, "#ef4444"); rc(im, 12, 4, 8, 2, "#fca5a5");
    rc(im, 9, 9, 14, 2, "#ea580c"); rc(im, 9, 13, 14, 2, "#ea580c");
    rc(im, 9, 9, 5, 2, "#fdba74"); rc(im, 9, 13, 5, 2, "#fdba74");
    out(im, "#0f172a"); return im;
  }],

  // 30. empacotador.png — AutoPackager: madeira e ferro com esteira saindo na frente e pacote amarrado em cima
  ["empacotador.png", () => {
    const im = mk();
    const pal = { H: "#b87b44", M: "#8f5828", D: "#5c3414", I: "#94a3b8", K: "#1e293b", Y: "#facc15", W: "#e2e8f0" };
    const top = [
      "IIIIIIIIIIIIII","IHHHHHHHHHHHHI","IHMMMMMMMMMMHI","IHMMMMMMMMMMHI","IHMMMMMMMMMMHI",
      "IHMMMMMMMMMMHI","IHMMMMMMMMMMHI","IHMMMMMMMMMMHI","IHMMMMMMMMMMHI","IHMMMMMMMMMMHI",
      "IHMMMMMMMMMMHI","IHMMMMMMMMMMHI","IHDDDDDDDDDDHI","IIIIIIIIIIIIII",
    ];
    const front = [
      "IIIIIIIIIIIIII","IHHHHHHHHHHHHI","IHMKKKKKKKKMHI","IHMKWWWWWWKMHI","IHMKWWWWWWKMHI",
      "IHMKDDDDDDKMHI","IHMKKKKKKKKMHI","IIKKKKKKKKKKII","IKKKYYKKYYKKKI","IKKKKKKKKKKKKI",
      "IKKKKKKKKKKKKI","IIKKKKKKKKKKII","IHDDDDDDDDDDHI","IIIIIIIIIIIIII",
    ];
    const side = [
      "IIIIIIIIIIIIII","IHHHHHHHHHHHHI","IHMMMMMMMMMMHI","IHMMIIIIIIIMHI","IHMMIHHHHHIMHI",
      "IHMMIMMMMMIMHI","IHMMIMMMMMIMHI","IHMMIDDDDDIMHI","IHMMIIIIIIIMHI","IHMMMMMMMMMMHI",
      "IHMMMMMMMMMMHI","IHMMMMMMMMMMHI","IHDDDDDDDDDDHI","IIIIIIIIIIIIII",
    ];
    iso(im, top, front, side, pal, { yOff: 3, un: "Y" });
    // Pacote amarrado com barbante em cima
    rc(im, 11, 4, 10, 6, "#d4a36a"); rc(im, 11, 3, 10, 2, "#f0cfa0"); rc(im, 17, 4, 4, 6, "#a8763e");
    rc(im, 15, 3, 2, 7, "#fef08a"); rc(im, 11, 6, 10, 1, "#fef08a");
    out(im, "#140c06"); return im;
  }],

  // 31. esgoto.png — MFR: metal claro com faixas pretas e grade de bueiro em cima com gosma marrom-esverdeada
  ["esgoto.png", () => {
    const im = mk();
    const pal = { ...MFR_PAL, G: "#65a30d", B: "#78350f", g: "#3f6212" };
    const top = [
      "KKKKKKKKKKKKKK","KHHHHHHHHHHHHK","KHKGBKGBKGBKHK","KHKgBKBGKgBKHK","KHKGBKGBKGBKHK",
      "KHKgBKBGKgBKHK","KHKGBKGBKGBKHK","KHKgBKBGKgBKHK","KHKGBKGBKGBKHK","KHKgBKBGKgBKHK",
      "KHKGBKGBKGBKHK","KHKgBKBGKgBKHK","KHDDDDDDDDDDHK","KKKKKKKKKKKKKK",
    ];
    const front = [
      "KKKKKKKKKKKKKK","KHHHHHHHHHHHHK","KHMMKKKKKKMMHK","KHMKSSSSSSKMHK","KHMKGBGBGBKMHK",
      "KHMKgBgBgBKMHK","KHMKSSSSSSKMHK","KHMMKKKKKKMMHK","KHKMMMMMMMMKHK","KHKMMDDDDMMKHK",
      "KHKMMDDDDMMKHK","KHMMMMMMMMMMHK","KHDDDDDDDDDDHK","KKKKKKKKKKKKKK",
    ];
    iso(im, top, front, MFR_SIDE, pal, { un: "G" });
    out(im, "#0d1016"); return im;
  }],

  // 32. espremedor.png — Espremedor de frutas de vidro com cone no meio e suco laranja embaixo
  ["espremedor.png", () => {
    const im = mk();
    // Base redonda transparente com suco laranja dentro (y=15..26)
    for (let y = 16; y <= 25; y++) {
      const k = y >= 23 ? y - 22 : 0;
      for (let x = 5 + k; x <= 26 - k; x++) {
        const edge = x <= 6 + k || x >= 25 - k || y === 25;
        px(im, x, y, edge ? "#cbd5e1" : (y < 19 ? "#fb923c" : "#ea580c"));
      }
    }
    // Bico lateral do espremedor
    rc(im, 26, 17, 3, 3, "#e2e8f0"); rc(im, 27, 18, 2, 1, "#fb923c");
    // Aro de vidro superior + cone estriado no centro
    for (let dy = -3; dy <= 3; dy++) {
      const s = Math.abs(dy) === 3 ? 3 : Math.abs(dy) === 2 ? 1 : 0;
      for (let x = 5 + s; x <= 26 - s; x++) {
        const rim = Math.abs(dy) === 3 || x <= 6 + s || x >= 25 - s;
        px(im, x, 16 + dy, rim ? "#f8fafc" : "#f97316");
      }
    }
    // Cone central de vidro com estrias
    for (let h = 0; h < 8; h++) {
      const w = 1 + Math.floor(h * 0.9);
      for (let dx = -w; dx <= w; dx++) px(im, 15 + dx, 8 + h, (dx + 10) % 2 === 0 ? "#ffffff" : "#94a3b8");
    }
    out(im, "#1e293b"); return im;
  }],

  // 33. estante.png — BiblioCraft: estante de madeira com livros coloridos em duas prateleiras
  ["estante.png", () => {
    const im = mk();
    const pal = {
      H: "#c48a4e", M: "#9c6530", D: "#6e4219", K: "#3d2109",
      R: "#dc2626", B: "#2563eb", G: "#16a34a", Y: "#eab308", P: "#9333ea", W: "#f8fafc",
    };
    const top = [
      "KKKKKKKKKKKKKK","KHHHHHHHHHHHHK","KHMMMMMMMMMMHK","KHMMMMMMMMMMHK","KHMMMMMMMMMMHK",
      "KHMMMMMMMMMMHK","KHMMMMMMMMMMHK","KHMMMMMMMMMMHK","KHMMMMMMMMMMHK","KHMMMMMMMMMMHK",
      "KHMMMMMMMMMMHK","KHMMMMMMMMMMHK","KHDDDDDDDDDDHK","KKKKKKKKKKKKKK",
    ];
    const front = [
      "KKKKKKKKKKKKKK","KHHHHHHHHHHHHK","KHRRBBGGYYPPHK","KHRWBBGWYYPWHK","KHRRBBGGYYPPHK",
      "KHRRBBGGYYPPHK","KDDDDDDDDDDDDK","KHHHHHHHHHHHHK","KHPPYYRRBBGGHK","KHPWYYRWBBGWHK",
      "KHPPYYRRBBGGHK","KHPPYYRRBBGGHK","KHDDDDDDDDDDHK","KKKKKKKKKKKKKK",
    ];
    const side = top;
    iso(im, top, front, side, pal, { un: "RBGYPW" });
    out(im, "#1a0e05"); return im;
  }],

  // 34. esteira.png — MineFactory: esteira rolante baixa e comprida, borracha preta, setas amarelas, laterais de metal
  ["esteira.png", () => {
    const im = mk();
    const pal = { H: "#cbd5e1", M: "#94a3b8", D: "#475569", K: "#18181b", S: "#27272a", Y: "#facc15" };
    const top = [
      "HHHHHHHHHHHHHH","KKKKKKKKKKKKKK","KKSSKYYKKSSKKK","KKSSKYYYKKSSKK","KKSSKYYYYKKSSK",
      "KKSSKYYYKKSSKK","KKSSKYYKKSSKKK","KKKKKKKKKKKKKK","KKSSKYYKKSSKKK","KKSSKYYYKKSSKK",
      "KKSSKYYYYKKSSK","KKSSKYYYKKSSKK","KKKKKKKKKKKKKK","DDDDDDDDDDDDDD",
    ];
    const side = [
      "HHHHHHHHHHHHHH","HMMMMMMMMMMMMH","HMKMMKMMKMMKMH","HDDDDDDDDDDDDH",
    ];
    iso(im, top, side, side, pal, { yOff: 9, h: 4, un: "Y" });
    out(im, "#090b0f"); return im;
  }],

  // 35. esteira_animal.png — Sync: esteira de correr de madeira, baixa, laterais e barra na frente
  ["esteira_animal.png", () => {
    const im = mk();
    const pal = { H: "#b87b44", M: "#8f5828", D: "#5c3414", K: "#1e293b", S: "#334155", G: "#64748b" };
    const top = [
      "HHHHHHHHHHHHHH","HMMMMMMMMMMMMH","HKSSKSSKSSKSSH","HKKKKKKKKKKKKH","HKSSKSSKSSKSSH",
      "HKKKKKKKKKKKKH","HKSSKSSKSSKSSH","HKKKKKKKKKKKKH","HKSSKSSKSSKSSH","HKKKKKKKKKKKKH",
      "HKSSKSSKSSKSSH","HMMMMMMMMMMMMH","HDDDDDDDDDDDDH","DDDDDDDDDDDDDD",
    ];
    const side = ["HHHHHHHHHHHHHH","HMMMMMMMMMMMMH","HMGGMGGGGMGGMH","HDDDDDDDDDDDDH"];
    iso(im, top, side, side, pal, { yOff: 9, h: 4 });
    // Barra/corrimão na frente esquerda
    rc(im, 4, 11, 2, 10, "#94a3b8"); rc(im, 13, 15, 2, 10, "#64748b");
    for (let i = 0; i < 10; i++) { px(im, 5 + i, 11 + Math.floor(i / 2), "#cbd5e1"); px(im, 5 + i, 12 + Math.floor(i / 2), "#64748b"); }
    out(im, "#120c06"); return im;
  }],

  // 36. estrutura_maquina.png — Thermal: moldura vazia de metal cinza com vidro e vão no meio
  ["estrutura_maquina.png", () => {
    const im = mk();
    const pal = { H: "#cbd5e1", M: "#94a3b8", D: "#475569", K: "#1e293b", G: "#7dd3fc", g: "#38bdf8", W: "#e0f2fe" };
    const f = [
      "KKHHHHHHHHHHKK","KHMMMMMMMMMMHK","HMKKggggggKKMH","HMKgWWggWWgKMH","HMKgW....WgKMH",
      "HMKg.G..G.gKMH","HMKg......gKMH","HMKg......gKMH","HMKg.G..G.gKMH","HMKgW....WgKMH",
      "HMKgWWggWWgKMH","HMKKggggggKKMH","KHDDDDDDDDDDHK","KKKKKKKKKKKKKK",
    ];
    iso(im, f, f, f, pal, { un: "WGg" });
    out(im, "#0f172a"); return im;
  }],

  // 37. estufa.png — Caixa de vidro com moldura de madeira e plantas verdes dentro
  ["estufa.png", () => {
    const im = mk();
    const pal = { H: "#b87b44", M: "#8f5828", D: "#5c3414", C: "#bae6fd", c: "#38bdf8", G: "#22c55e", g: "#15803d", B: "#78350f" };
    const top = [
      "HHHHHHHHHHHHHH","HCCCCCCCCCCCCH","HCcCCCCCCCCcCH","HCCcCCCCCCcCCH","HCCCCGGGGCCCCH",
      "HCCCGGGGGGCCCH","HCCGGgGGgGGCCH","HCCGGGGGGGGCCH","HCCCGGggGGCCCH","HCCCCGGGGCCCCH",
      "HCCCCCCCCCCCCH","HCcCCCCCCCCcCH","HCCCCCCCCCCCCH","DDDDDDDDDDDDDD",
    ];
    const front = [
      "HHHHHHHHHHHHHH","HCCCCCCCCCCCCH","HCCcCCCCCCcCCH","HCCCCGGGGCCCCH","HCCCGGgGGGCCCH",
      "HCCGGGgGGGGCCH","HCCCGGGGGGCCCH","HCCCCgGGgCCCCH","HCCCCCggCCCCCH","HBBBBBBBBBBBBH",
      "HBBBBBBBBBBBBH","HMMMMMMMMMMMMH","HDDDDDDDDDDDDH","DDDDDDDDDDDDDD",
    ];
    iso(im, top, front, front, pal, { un: "CGc" });
    out(im, "#140c06"); return im;
  }],

  // 38. expositor.png — BiblioCraft: vitrine de madeira com tampo de vidro e uma espada dentro
  ["expositor.png", () => {
    const im = mk();
    const pal = { H: "#c48a4e", M: "#9c6530", D: "#6e4219", K: "#3d2109", C: "#bae6fd", c: "#7dd3fc", S: "#38bdf8", W: "#ffffff", Y: "#eab308" };
    const top = [
      "KKKKKKKKKKKKKK","KHHHHHHHHHHHHK","KHCCCCCCCCCCKH","KHCcCCCCCCWWKH","KHCCCCCCCSWCKH",
      "KHCCCCCCSWCCKH","KHCCCCCSWCCCKH","KHCCCCSWCCCCKH","KHCCYSWCCCCCKH","KHCCYYCCCCCCKH",
      "KHCYCCcCCCCCKH","KHCCCCCCCCCCKH","KHDDDDDDDDDDKH","KKKKKKKKKKKKKK",
    ];
    const front = [
      "KKKKKKKKKKKKKK","KHHHHHHHHHHHHK","KHCCCCCCCCCCKH","KHCCcCCCCcCCKH","KHCCCCCCCCCCKH",
      "KHMMMMMMMMMMKH","KHHHHHHHHHHHHK","KHMMDDDDDDMMKH","KHMMDDDDDDMMKH","KHMMMMMMMMMMKH",
      "KHMMMMMMMMMMKH","KHMMMMMMMMMMKH","KHDDDDDDDDDDKH","KKKKKKKKKKKKKK",
    ];
    iso(im, top, front, front, pal, { un: "CSWY" });
    out(im, "#170d05"); return im;
  }],

  // 39. extrusora_ignea.png — Thermal: cinza-escuro, cantos de bronze, lava (laranja) esq, água (azul) dir, pedregulho no meio
  ["extrusora_ignea.png", () => {
    const im = mk();
    const pal = { ...TH_PAL, O: "#f97316", Y: "#fef08a", A: "#38bdf8", a: "#0284c7", R: "#9ca3af", r: "#6b7280" };
    const front = [
      "BBHHHHHHHHHHBB","BBHKKKKKKKKHBB","HHKOOOKKAAAKHH","HMKOYOKKAAAKMH","HMKOOOKKAaAKMH",
      "HMKOYOKKAAAKMH","HMKOOOKKAaAKMH","HMKOKRRRRKOKMH","HMKKRrRRrRKKMH","HMKKRRrRRRKKMH",
      "HMKKrRRrRrKKMH","HHKKKKKKKKKKHH","BBDDDDDDDDDDBB","BBBBBBBBBBBBBB",
    ];
    iso(im, TH_TOP, front, TH_SIDE, pal, { un: "OYAa" });
    out(im, "#0b0e14"); return im;
  }],

  // 40. fertilizadora.png — MFR: metal claro, faixas pretas, borrifador verde na frente e saco de adubo
  ["fertilizadora.png", () => {
    const im = mk();
    const pal = { ...MFR_PAL, G: "#22c55e", L: "#86efac", g: "#15803d", B: "#a16207" };
    const front = [
      "KKKKKKKKKKKKKK","KHHHHHHHHHHHHK","KHMMKKKKKKMMHK","KHMKSSSSSSKMHK","KHMKSSGGSSKMHK",
      "KHMKSGLLGSKMHK","KHMKGGGGGGKMHK","KHMKGLGLGLKMHK","KHMKgGGGGgKMHK","KHMKBBBBBBKMHK",
      "KHMKBBGGBBKMHK","KHMMKKKKKKMMHK","KHDDDDDDDDDDHK","KKKKKKKKKKKKKK",
    ];
    iso(im, MFR_SIDE, front, MFR_SIDE, pal, { yOff: 2, un: "GL" });
    // Saco de adubo verde no topo
    rc(im, 12, 3, 8, 6, "#16a34a"); rc(im, 12, 3, 3, 6, "#4ade80"); rc(im, 13, 2, 6, 2, "#a16207");
    out(im, "#0d1016"); return im;
  }],

  // 41. folha_infestada.png — Bloco de folhas coberto de teia branca de bicho-da-seda
  ["folha_infestada.png", () => {
    const im = mk();
    const pal = { G: "#22c55e", g: "#15803d", d: "#14532d", W: "#ffffff", L: "#e2e8f0", C: "#cbd5e1" };
    const f = [
      "WLGgWWgGWLggWW","gWLGgWWLggGWLW","GgWWLGWggGWWLg","WWgGWLWgWWLGgW","LGgWWgWWLGgWWg",
      "gWWLGgWWgGWWLg","GgWWgWWLGgWWgW","WWLGgWWgGWWLGg","gWWgWWLGgWWgGW","GWWLGgWWgGWWLg",
      "WWgGWWLGgWWgWW","LGgWWgGWWLGgWW","gWWLGgWWgGWWLW","WWgGWLWWgGWWLW",
    ];
    iso(im, f, f, f, pal, { un: "WL" });
    out(im, "#14291a"); return im;
  }],

  // 42. fornalha_redstone.png — Thermal: cinza-escuro, cantos bronze, boca de fornalha com fogo laranja e redstone vermelha
  ["fornalha_redstone.png", () => {
    const im = mk();
    const pal = { ...TH_PAL, R: "#ef4444", r: "#b91c1c", O: "#f97316", Y: "#fef08a" };
    const front = [
      "BBHHHHHHHHHHBB","BBHRRRRRRRRHBB","HHMKKKKKKKKMHH","HMKOOOOOOOOOKH".slice(0,14),"HMKOOYYYYOOKMH",
      "HMKOYYWWYYOKMH".replace(/W/g,"Y"),"HMKOOYYYYOOKMH","HMKOOOOOOOOOKH".slice(0,14),"HMKKKKKKKKKKMH","HMKrrrrrrrrKMH",
      "HMKRRrrrrRRKMH","HHMKKKKKKKKMHH","BBDDDDDDDDDDBB","BBBBBBBBBBBBBB",
    ];
    iso(im, TH_TOP, front, TH_SIDE, pal, { un: "ROY" });
    out(im, "#0b0e14"); return im;
  }],

  // 43. frigideira.png — Frigideira de ferro vista de cima em perspectiva, cabo comprido
  ["frigideira.png", () => {
    const im = mk();
    // Cabo comprido saindo para direita-cima
    for (let i = 0; i < 12; i++) {
      const x = 18 + i, y = 14 - Math.floor(i / 2);
      px(im, x, y, "#64748b"); px(im, x, y + 1, "#334155"); px(im, x, y + 2, "#1e293b");
    }
    // Prato raso oval de ferro fundido (x=4..20, y=13..24)
    for (let dy = -5; dy <= 5; dy++) {
      const s = Math.abs(dy) === 5 ? 4 : Math.abs(dy) === 4 ? 2 : Math.abs(dy) === 3 ? 1 : 0;
      for (let x = 4 + s; x <= 20 - s; x++) {
        const rim = Math.abs(dy) === 5 || x <= 5 + s || x >= 19 - s;
        px(im, x, 18 + dy, rim ? (dy < 0 || x < 12 ? "#94a3b8" : "#475569") : (dy < -2 ? "#1e293b" : "#334155"));
      }
    }
    for (let x = 6; x <= 18; x++) { px(im, x, 24, "#1e293b"); px(im, x, 25, "#0f172a"); }
    out(im, "#090b0f"); return im;
  }],

  // 44. fundidora_inducao.png — Thermal: carcaça cinza-escuro, cantos bronze, dois funis em cima e metal derretido laranja na frente
  ["fundidora_inducao.png", () => {
    const im = mk();
    const pal = { ...TH_PAL, O: "#f97316", Y: "#facc15", W: "#fef08a", R: "#dc2626" };
    const front = [
      "BBHHHHHHHHHHBB","BBHKKKKKKKKHBB","HHMKKKKKKKKMHH","HMKRRRRRRRRKMH","HMKOOOOOOOOOKH".slice(0,14),
      "HMKOOYYYYOOKMH","HMKOYYWWYYOKMH","HMKOYYYYYYOKMH","HMKOOOOOOOOOKH".slice(0,14),"HMKRRRRRRRRKMH",
      "HHMKKKKKKKKMHH","HHMMDDDDDDMMHH","BBDDDDDDDDDDBB","BBBBBBBBBBBBBB",
    ];
    iso(im, TH_TOP, front, TH_SIDE, pal, { yOff: 2, un: "OYWR" });
    // Dois funis metálicos no topo
    rc(im, 9, 2, 5, 3, "#94a3b8"); rc(im, 10, 5, 3, 2, "#475569");
    rc(im, 18, 2, 5, 3, "#94a3b8"); rc(im, 19, 5, 3, 2, "#475569");
    out(im, "#0b0e14"); return im;
  }],

  // 45. gerador.png — Gerador a carvão: caixa de metal com grade de fogo (brasas laranja) na frente e chaminé pequena
  ["gerador.png", () => {
    const im = mk();
    const pal = { H: "#94a3b8", M: "#64748b", D: "#334155", K: "#18181b", O: "#f97316", Y: "#facc15", R: "#dc2626" };
    const top = [
      "KKKKKKKKKKKKKK","KHHHHHHHHHHHHK","KHMMMMMMMMMMHK","KHMMMMMMMMMMHK","KHMMMMMMMMMMHK",
      "KHMMMMMMMMMMHK","KHMMMMMMMMMMHK","KHMMMMMMMMMMHK","KHMMMMMMMMMMHK","KHMMMMMMMMMMHK",
      "KHMMMMMMMMMMHK","KHMMMMMMMMMMHK","KHDDDDDDDDDDHK","KKKKKKKKKKKKKK",
    ];
    const front = [
      "KKKKKKKKKKKKKK","KHHHHHHHHHHHHK","KHMMKKKKKKMMHK","KHMKORKYORKMHK","KHMKOYKORKKMHK",
      "KHMKORKYORKMHK","KHMKOYKORKKMHK","KHMKORKYORKMHK","KHMKRRRRRRKMHK","KHMMKKKKKKMMHK",
      "KHMMMMMMMMMMHK","KHMMDDDDDDMMHK","KHDDDDDDDDDDHK","KKKKKKKKKKKKKK",
    ];
    iso(im, top, front, top, pal, { yOff: 2, un: "OYR" });
    // Chaminé pequena no topo direito
    rc(im, 18, 2, 5, 7, "#475569"); rc(im, 18, 2, 2, 7, "#94a3b8"); rc(im, 19, 2, 3, 1, "#18181b");
    out(im, "#0b0e14"); return im;
  }],

  // 46. gerador_blaze.png — Gaiola escura de ferro com chama amarela de blaze girando dentro
  ["gerador_blaze.png", () => {
    const im = mk();
    const pal = { H: "#64748b", M: "#334155", K: "#0f172a", Y: "#facc15", W: "#fef9c3", O: "#f97316" };
    const f = [
      "KKHHHHHHHHHHKK","KHKKMKKMKKMKHK","HKKOOKYKKOOKKH","HMKOYYWWYYOKMH","HKMKOYWWYOKMKH",
      "HMKKOOYYOOKKMH","HKKOYWWWWYOKKH","HMKKOYYYYOKKMH","HKMKKOOOOOKMKH","HMKKOYYYYOKKMH",
      "HKKOOKKKKOOKKH","KHKKMKKMKKMKHK","KKMMMMMMMMMMKK","KKKKKKKKKKKKKK",
    ];
    iso(im, f, f, f, pal, { un: "YWO" });
    out(im, "#07090d"); return im;
  }],

  // 47. gerador_monstros.png — Gaiola de ferro escura com pequeno monstro (zumbi) e faíscas dentro
  ["gerador_monstros.png", () => {
    const im = mk();
    const pal = { H: "#64748b", M: "#334155", K: "#0f172a", G: "#4ade80", g: "#15803d", B: "#2563eb", O: "#f97316" };
    const f = [
      "KKHHHHHHHHHHKK","KHKKMKKMKKMKHK","HKKKKOOKKKKKKH","HMKKKGGgKKKMHH".slice(0,14),"HKMKKGGgKKKMKH",
      "HMKKGBBBGKKMHH".slice(0,14),"HKKKGBBBGKKOKH","HMKKKBBBKOKKMH","HKMKKBKBKKKMKH","HMKKKBKBKKKMHH".slice(0,14),
      "HKKOKKKKKKKOKH","KHKKMKKMKKMKHK","KKMMMMMMMMMMKK","KKKKKKKKKKKKKK",
    ];
    iso(im, f, f, f, pal, { un: "GO" });
    out(im, "#07090d"); return im;
  }],

  // 48. idolo_amaldicoado.png — Estátua egípcia pequena de ouro sobre pedestal de arenito, olhos verdes brilhando
  ["idolo_amaldicoado.png", () => {
    const im = mk();
    // Pedestal de arenito isométrico (y=21..28)
    for (let dy = -3; dy <= 3; dy++) {
      const s = 10 - Math.abs(dy) * 2;
      for (let dx = -s; dx <= s; dx++) px(im, 16 + dx, 23 + dy, dy < 0 ? "#e6cf95" : "#c9ab68");
    }
    rc(im, 8, 24, 16, 4, "#a68644"); rc(im, 8, 24, 8, 4, "#d4b876");
    // Corpo dourado da estátua egípcia (y=13..22)
    rc(im, 11, 14, 10, 9, "#eab308"); rc(im, 11, 14, 4, 9, "#fef08a"); rc(im, 18, 14, 3, 9, "#a16207");
    rc(im, 12, 16, 8, 2, "#1d4ed8"); // colar azul real
    // Cabeça com Nemés dourado/azul + olhos verdes brilhantes (y=5..13)
    rc(im, 10, 7, 12, 7, "#eab308"); rc(im, 12, 5, 8, 3, "#fef08a");
    rc(im, 10, 8, 2, 5, "#1d4ed8"); rc(im, 20, 8, 2, 5, "#1d4ed8"); // abas azuis do Nemés
    rc(im, 13, 9, 2, 2, "#22c55e"); px(im, 13, 9, "#bbf7d0"); // olho verde esq
    rc(im, 17, 9, 2, 2, "#22c55e"); px(im, 17, 9, "#bbf7d0"); // olho verde dir
    out(im, "#1f1305"); return im;
  }],

  // 49. infusor_metalurgico.png — Mekanism: aço cinza-claro, janela com metal laranja-cobre derretendo e 2 tanques laterais
  ["infusor_metalurgico.png", () => {
    const im = mk();
    const pal = { ...MEK_PAL, O: "#ea580c", Y: "#fb923c", W: "#fef08a", C: "#38bdf8" };
    const front = [
      "KKHHHHHHHHHHKK","KHMMMMMMMMMMHK","HMKKDDDDDDKKMH","HMKCCKOOOKCCMH","HMKCCKOYOKCCMH",
      "HMKCCKOWOKCCMH","HMKCCKOYOKCCMH","HMKCCKOOOKCCMH","HMKSSKOOOKSSMH","HMKSSKKKKKSSMH",
      "HMKKDDDDDDKKMH","KHDDDDDDDDDDHK","KKDDDDDDDDDDKK","KKKKKKKKKKKKKK",
    ];
    iso(im, MEK_TOP, front, MEK_SIDE, pal, { un: "OYWC" });
    out(im, "#0b0e14"); return im;
  }],

  // 50. infusor_quimico.png — Mekanism: aço cinza-claro, 2 tanques de vidro (amarelo e verde) dos lados e cano no meio
  ["infusor_quimico.png", () => {
    const im = mk();
    const pal = { ...MEK_PAL, Y: "#facc15", y: "#ca8a04", G: "#22c55e", g: "#15803d", W: "#e2e8f0" };
    const front = [
      "KKHHHHHHHHHHKK","KHMMMMMMMMMMHK","HMKKDDDDDDKKMH","HMKYyKWWKgGKMH","HMKYYKWWKGGKMH",
      "HMKYyKWWKgGKMH","HMKYYKWWKGGKMH","HMKYyKWWKgGKMH","HMKYYKWWKGGKMH","HMKSSKSSKSSKMH",
      "HMKKDDDDDDKKMH","KHDDDDDDDDDDHK","KKDDDDDDDDDDKK","KKKKKKKKKKKKKK",
    ];
    iso(im, MEK_TOP, front, MEK_SIDE, pal, { un: "YyGgW" });
    out(im, "#0b0e14"); return im;
  }],
];

// Mantidos os ícones antigos destes 3 (os novos ficaram piores): refazer num lote futuro.
const PULAR = new Set(["dinamo_redstone.png", "espremedor.png", "folha_infestada.png"]);
const ARTES = BUILDERS.filter(([f]) => !PULAR.has(f)).map(([file, fn]) => ({
  path: `RP/textures/items/cl/arte/blocos/${file}`,
  base64: toPngBase64(fn()),
}));

for (const item of ARTES) {
  fs.mkdirSync(path.dirname(item.path), { recursive: true });
  fs.writeFileSync(item.path, Buffer.from(item.base64, "base64"));
}

console.log(`Rodada 2 — Parte 2 (Lote 2: #26 a #50) concluído! ${ARTES.length} blocos 32x32 salvos.`);