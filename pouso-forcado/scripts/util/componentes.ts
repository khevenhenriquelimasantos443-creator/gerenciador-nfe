import { BlockComponentRegistry, BlockCustomComponent } from "@minecraft/server";
import { comQuebra } from "./explosao.js";
import { comPerfil } from "./perfil.js";

/*
 * Registro dos componentes de bloco (1.64.0). Todo componente do add-on ganha, sem ninguém precisar lembrar:
 * - o aviso de quebra (util/explosao.ts): o que ele guarda é solto de qualquer jeito que o bloco suma;
 * - a medição do tick no /cl:diagnostico, com o nome do componente (os que já vêm com nome próprio, em comPerfil, ficam como
 *   estão). Antes, 28 tipos de bloco ficavam fora do diagnóstico.
 */
export function registroCompleto(registro: BlockComponentRegistry): Pick<BlockComponentRegistry, "registerCustomComponent"> {
  return {
    registerCustomComponent: (nome: string, comp: BlockCustomComponent) => registro.registerCustomComponent(nome, comQuebra(comPerfil(nome, comp))),
  };
}
