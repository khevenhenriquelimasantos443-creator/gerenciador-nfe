import { Block, Vector3 } from "@minecraft/server";
import { inv } from "./maquina.js";

/*
 * 1.64.0: baú duplo. As duas metades devolvem o mesmo inventário (54 espaços) e a API não diz qual vizinho é o par; quem anda
 * por inventários (condutos, Transportador e Classificador do Mekanism, Terminal) tratava cada metade como um baú, e contava,
 * tirava ou devolvia o mesmo item duas vezes.
 * O par: baús iguais, virados para o mesmo lado, juntam-se de dois em dois ao longo da parede. Numa fila de metades (todas com
 * 54 espaços) a primeira só pode ser par da segunda, a terceira da quarta, e assim por diante.
 */
const EIXO: Readonly<Record<string, Vector3>> = { north: { x: 1, y: 0, z: 0 }, south: { x: 1, y: 0, z: 0 }, east: { x: 0, y: 0, z: 1 }, west: { x: 0, y: 0, z: 1 } };
const direcao = (b: Block): string | undefined => {
  try {
    return b.permutation.getState("minecraft:cardinal_direction");
  } catch {
    return undefined;
  }
};
const DUPLO = 54, FILA = 400;

/** A outra metade do baú duplo (nada, se o bloco não for metade de um). */
export function parDoBau(b: Block): Block | undefined {
  if (b.typeId.startsWith("cl:") || inv(b)?.size !== DUPLO) return undefined;
  const lado = direcao(b), e = lado ? EIXO[lado] : undefined;
  if (!e) return undefined;
  const metade = (n: number): Block | undefined => {
    try {
      const v = b.offset({ x: e.x * n, y: 0, z: e.z * n });
      return v?.typeId === b.typeId && direcao(v) === lado && inv(v)?.size === DUPLO ? v : undefined;
    } catch {
      return undefined; // chunk descarregado
    }
  };
  let antes = 0;
  while (antes < FILA && metade(-antes - 1)) antes++;
  return metade(antes % 2 ? -1 : 1) ?? metade(antes % 2 ? 1 : -1);
}

/** A mesma chave para as duas metades: o canto de menor x (ou z). */
export function chaveDoInventario(b: Block): string {
  const p = parDoBau(b);
  const c = p && (p.x < b.x || p.z < b.z) ? p : b;
  return `${c.dimension.id}|${c.x},${c.y},${c.z}`;
}
