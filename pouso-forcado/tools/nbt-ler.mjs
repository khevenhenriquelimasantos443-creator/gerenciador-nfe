// Leitor NBT little-endian (formato do Bedrock em disco), para o validador abrir as .mcstructure.
import { readFileSync } from "node:fs";

export function lerNbt(b) {
  let o = 0;
  const texto = () => {
    const n = b.readUInt16LE(o);
    o += 2 + n;
    return b.toString("utf8", o - n, o);
  };
  const ler = {
    1: () => b.readInt8(o++),
    2: () => ((o += 2), b.readInt16LE(o - 2)),
    3: () => ((o += 4), b.readInt32LE(o - 4)),
    4: () => ((o += 8), b.readBigInt64LE(o - 8)),
    5: () => ((o += 4), b.readFloatLE(o - 4)),
    6: () => ((o += 8), b.readDoubleLE(o - 8)),
    7: () => Array.from({ length: ler[3]() }, () => b.readInt8(o++)),
    8: texto,
    9: () => {
      const tipo = b[o++], n = ler[3]();
      if (n && !ler[tipo]) throw new Error(`tipo NBT ${tipo} desconhecido`);
      return Array.from({ length: Math.max(0, n) }, () => ler[tipo]());
    },
    10: () => {
      const c = {};
      for (let tipo; (tipo = b[o++]); ) {
        if (!ler[tipo]) throw new Error(`tipo NBT ${tipo} desconhecido`);
        c[texto()] = ler[tipo]();
      }
      return c;
    },
    11: () => Array.from({ length: ler[3]() }, () => ler[3]()),
  };
  if (b[o++] !== 10) throw new Error("não começa com um compound");
  texto();
  const raiz = ler[10]();
  if (o !== b.length) throw new Error(`sobraram ${b.length - o} bytes`);
  return raiz;
}

/** Uma .mcstructure. Na paleta, os estados booleanos do Bedrock ficam como 0 ou 1 (byte). */
export const lerEstrutura = (arq) => lerNbt(readFileSync(arq));
