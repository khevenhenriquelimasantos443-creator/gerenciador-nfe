import { Dimension, Vector3 } from "@minecraft/server";

/*
 * Áreas carregadas do jogo ("tickingarea"): o que está nelas funciona mesmo sem jogador por perto (Carregador de Chunks, Melhoria
 * de Âncora, Estabilizador Dimensional). São no máximo 10 por mundo, somando as dimensões. Sem vaga, o comando não dá erro: só
 * responde successCount 0 (medido nos dois servidores). O nome vale por dimensão.
 */
export const nomeDaArea = (prefixo: string, { x, y, z }: Vector3): string => `${prefixo}_${x}_${y}_${z}`.replace(/-/g, "m");

/** Carrega os chunks em volta (raio em chunks; 0 = só o do bloco). Devolve se havia vaga. */
export function carregarArea(dim: Dimension, nome: string, { x, y, z }: Vector3, raio: number, noInicio = false): boolean {
  soltarArea(dim, nome); // uma sobra com o mesmo nome faria o comando falhar
  return dim.runCommand(`tickingarea add circle ${x} ${y} ${z} ${raio} ${nome} ${noInicio}`).successCount > 0;
}

export function soltarArea(dim: Dimension, nome: string): void {
  dim.runCommand(`tickingarea remove ${nome}`); // sem a área, o comando só não faz nada
}
