import { Block, BlockComponentBlockBreakEvent, BlockCustomComponent, BlockPermutation, Dimension, GameMode, Player, PlayerBreakBlockAfterEvent, system, Vector3, world } from "@minecraft/server";
import { SEM_SEDA } from "../conteudo/energia.js";
import { gravarEm } from "./dados.js";
import { avisarErro } from "./erros.js";

/*
 * Bloco que guarda dados (itens, líquidos, frequências, melhorias) tem de soltar tudo e limpar o que guardou de qualquer
 * jeito que ele suma. `quebrado(fn)` roda a mesma função em todos:
 * - jogador: playerBreakBlock (traz o jogador e a ferramenta);
 * - explosão, máquina ou ferramenta que cava uma área, líquido, estrutura, /setblock, /fill (1.64.0): o onBreak do próprio
 *   bloco, que `comQuebra` põe em todos os componentes (util/componentes.ts). Antes só a explosão contava, e o conteúdo de um
 *   bloco cavado por uma máquina ficava órfão no mundo. Trocar o tipo com setPermutation (melhoria no lugar) não é quebra: os
 *   dados continuam valendo;
 * - bloco sem componente: blockExplode, como antes.
 * O onBreak roda no mesmo tick, DEPOIS da função que tirou o bloco: um script que tira um bloco do add-on e já cuidou do
 * conteúdo limpa os dados nessa mesma função, ou chama `semAviso(bloco)` antes de tirar.
 * Sem jogador, `player` é um falso (sempre em Sobrevivência, no lugar do bloco; os avisos e missões o ignoram).
 */
export const ID_FALSO = "explosao";
const falso = (dimension: Dimension, p: Vector3): Player =>
  new Proxy(
    {},
    {
      get: (_, campo) => {
        if (campo === "id") return ID_FALSO;
        if (campo === "getGameMode") return () => GameMode.Survival;
        if (campo === "isSneaking" || campo === "isValid") return false;
        if (campo === "dimension") return dimension;
        if (campo === "location") return { x: p.x + 0.5, y: p.y + 0.5, z: p.z + 0.5 };
        if (campo === "typeId") return "minecraft:player";
        return () => undefined;
      },
    },
  ) as unknown as Player;

type Fn = (ev: PlayerBreakBlockAfterEvent) => void;
const lista: Fn[] = [];
// Um bloco com vários componentes avisa uma vez por componente, e a explosão avisa por dois caminhos: conta uma vez só.
const contados = new Map<string, number>();
function primeiraVez(dim: Dimension, p: Vector3, tipo: string): boolean {
  const agora = system.currentTick, k = `${dim.id}|${p.x},${p.y},${p.z}|${tipo}`;
  const antes = contados.get(k);
  if (antes !== undefined && agora - antes <= 1) return false;
  if (contados.size > 512) for (const [c, t] of contados) if (agora - t > 1) contados.delete(c);
  contados.set(k, agora);
  return true;
}
/** O bloco vai ser tirado (ou trocado) agora por quem já cuidou do conteúdo: os tratadores não rodam para ele. */
export const semAviso = (b: Block): void => void primeiraVez(b.dimension, b.location, b.typeId);

// O que a máquina guarda e não vira item (troco de energia, combustível aceso, progresso): some com o bloco.
const restos = new Map<string, Set<string>>();
/** Estes blocos guardam estes dados (util/dados.ts): são apagados depois dos tratadores de quebra. */
export function limparAoQuebrar(ids: Iterable<string>, tipos: readonly string[]): void {
  for (const id of ids) {
    const s = restos.get(id);
    if (s) for (const t of tipos) s.add(t);
    else restos.set(id, new Set(tipos));
  }
}

/** Os dados que somem com este bloco (limparAoQuebrar). */
export const restosDe = (id: string): readonly string[] => [...(restos.get(id) ?? [])];

function rodar(ev: PlayerBreakBlockAfterEvent): void {
  for (const f of lista) {
    try {
      f(ev);
    } catch (e) {
      avisarErro("quebra de bloco", e); // um tratador com erro não pode impedir os outros
    }
  }
  const tipos = restos.get(ev.brokenBlockPermutation.type.id);
  if (tipos) for (const t of tipos) gravarEm(t, ev.dimension, ev.block.location, undefined);
}
function semJogador(dimension: Dimension, block: Block, brokenBlockPermutation: BlockPermutation): void {
  const tipo = brokenBlockPermutation.type.id;
  if (!tipo.startsWith("cl:") || !primeiraVez(dimension, block.location, tipo)) return;
  rodar({ player: falso(dimension, block.location), block, dimension, brokenBlockPermutation, itemStackBeforeBreak: undefined, itemStackAfterBreak: undefined } as unknown as PlayerBreakBlockAfterEvent);
}

/** Todos os blocos que apagam dados ao sumir (para a conferência do build). */
export const blocosComRestos = (): string[] => [...restos.keys()];

/**
 * Toque Suave (encantamento do jogo) num bloco que o script já devolve com o conteúdo: o jogo soltou também o próprio bloco,
 * vazio. Tira essa cópia; o que cairia sem o encantamento (a semente da plantação) cai no lugar.
 */
function semSeda({ player, block, brokenBlockPermutation: perm, itemStackBeforeBreak: mao }: PlayerBreakBlockAfterEvent): void {
  const id = perm.type.id;
  if (!SEM_SEDA.has(id) || player.getGameMode() === GameMode.Creative || !mao?.getComponent("minecraft:enchantable")?.hasEnchantment("silk_touch")) return;
  const c = block.center();
  for (const e of block.dimension.getEntities({ type: "minecraft:item", location: c, maxDistance: 2 })) {
    const i = e.getComponent("minecraft:item")?.itemStack;
    if (i?.typeId !== id || i.amount > 1 || i.getLore().length) continue;
    e.remove();
    break;
  }
  for (const i of world.getLootTableManager().generateLootFromBlockPermutation(perm) ?? []) block.dimension.spawnItem(i, c);
}

/** O componente com o aviso de quebra. Todos os componentes de bloco passam por aqui. */
export function comQuebra(comp: BlockCustomComponent): BlockCustomComponent {
  return {
    ...comp,
    onBreak(ev: BlockComponentBlockBreakEvent, p) {
      comp.onBreak?.(ev, p);
      if (ev.entitySource?.typeId === "minecraft:player") return; // o playerBreakBlock vem em seguida
      semJogador(ev.dimension, ev.block, ev.brokenBlockPermutation);
    },
  };
}

export function quebrado(fn: Fn): void {
  if (!lista.length) {
    // Qualquer bloco: há tratador para folha e baú do jogo.
    world.afterEvents.playerBreakBlock.subscribe((ev) => {
      semSeda(ev);
      rodar(ev);
    });
    // Sem jogador, só os blocos do add-on interessam (uma explosão grande chama isto uma vez por bloco).
    world.afterEvents.blockExplode.subscribe((ev) => semJogador(ev.dimension, ev.block, ev.explodedBlockPermutation));
  }
  lista.push(fn);
}
