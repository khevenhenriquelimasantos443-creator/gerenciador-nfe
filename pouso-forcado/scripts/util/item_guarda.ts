import { Block, Dimension, GameMode, ItemStack, RawMessage, system, Vector3, world } from "@minecraft/server";
import { gravarEm, gravarJson, lerEm, lerJson } from "./dados.js";
import { quebrado } from "./explosao.js";

/*
 * 1.32.0: item que leva coisa dentro (baú grande, gaveta). O Bedrock só aceita propriedade em item que não empilha;
 * os blocos empilham, então o conteúdo fica no mundo com um código e o código vai na descrição do item (itens com
 * descrição diferente não se juntam). Pôr o bloco lê e apaga.
 */
const MARCA = "§8#";
export function guardarNoItem(item: ItemStack, dados: unknown, resumo: string | RawMessage): void {
  const cod = `${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
  gravarJson(world, `cl:guarda:${cod}`, dados);
  item.setLore([resumo, `${MARCA}${cod}`]);
}
/** Lê (e, com `apagar`, apaga) o que o item leva. */
export function lerDoItem<T>(item: ItemStack | undefined, apagar = false): T | undefined {
  const linha = item?.getLore().find((l) => typeof l === "string" && l.startsWith(MARCA));
  if (!linha) return undefined;
  const chave = `cl:guarda:${linha.slice(MARCA.length)}`;
  const v = lerJson<T | undefined>(world, chave, undefined);
  if (apagar) gravarJson(world, chave, undefined);
  return v;
}
/** Só o código (para ler depois, fora do evento "antes"). */
export const codigoDoItem = (item: ItemStack | undefined) => item?.getLore().find((l) => typeof l === "string" && l.startsWith(MARCA));
export function lerCodigo<T>(linha: string | undefined, apagar = true): T | undefined {
  if (!linha) return undefined;
  const chave = `cl:guarda:${linha.slice(MARCA.length)}`;
  const v = lerJson<T | undefined>(world, chave, undefined);
  if (apagar) gravarJson(world, chave, undefined);
  return v;
}

// Quem leva a mesma coisa na descrição (o Tanque Básico e o Avançado, a Caixa Básica e a Elite): item → grupo.
const grupos = new Map<string, { grupo: string; ajustar?: (resumo: RawMessage, para: string) => RawMessage | string }>();
/** Diz que estes itens levam conteúdo; os do mesmo grupo aceitam o conteúdo um do outro (utilidades/bancada_cheia.ts). */
export function registrarConteudo(ids: Iterable<string>, grupo: string, ajustar?: (resumo: RawMessage, para: string) => RawMessage | string): void {
  for (const id of ids) grupos.set(id, { grupo, ajustar });
}
export const grupoDoConteudo = (id: string): string | undefined => grupos.get(id)?.grupo;
/** Passa o conteúdo de um item para outro que guarda a mesma coisa. Falso: não guarda. */
export function passarConteudo(de: ItemStack, para: ItemStack): boolean {
  const cod = codigoDoItem(de), g = grupos.get(de.typeId);
  if (!cod || !g || g.grupo !== grupoDoConteudo(para.typeId)) return false;
  const resumo = de.getRawLore()[0];
  para.setLore([g.ajustar?.(resumo, para.typeId) ?? resumo, cod]);
  para.nameTag = de.nameTag;
  return true;
}

/*
 * 1.64.0: item que não empilha e guarda algo nele mesmo (o baú do Carrinho, o bicho do Laço, a carga da bateria).
 * `passar`: põe no item novo o que o velho levava (falso = o novo não serve). `solto`: é só carga ou gás, e pode se perder
 * quando ele vira outra coisa, como no mod.
 */
type NoProprio = { prop: string; passar?: (de: ItemStack, para: ItemStack) => boolean; solto?: boolean };
const noProprio = new Map<string, NoProprio>();
export function registrarNoProprio(ids: Iterable<string>, dado: NoProprio): void {
  for (const id of ids) noProprio.set(id, dado);
}
export const dadoNoProprio = (id: string): NoProprio | undefined => noProprio.get(id);

/*
 * 1.64.0: máquina que guarda líquido, alma, combustível ou XP leva tudo no item, como nos mods (Ender IO, Thermal, Powah!):
 * quebrar solta o bloco com o conteúdo, e pôr de novo devolve. O bloco não pode ter o saque comum (loot vazio nos dados do
 * bloco): quem solta o item é este arquivo. Antes o conteúdo sumia, e o próximo bloco posto no lugar nascia com ele.
 */
type Conteudo = Readonly<Record<string, unknown>>;
type Opcoes = {
  /** Mexe no conteúdo antes de ele ir (o que é radioativo não vai no item: vaza no lugar). */
  antes?: (c: Conteudo, dim: Dimension, p: Vector3) => void;
  /** Lê o formato que o item levava antes da 1.64.0. */
  velho?: (c: Conteudo) => Conteudo;
  /** No criativo, cheio também cai (como a caixa de shulker). */
  criativo?: boolean;
  /** O bloco foi posto de volta com o conteúdo (acertar o que aparece nele). */
  posto?: (b: Block, c: Conteudo) => void;
  /** Quem aceita o conteúdo de quem ao subir de nível na bancada (sem isto: os que levam os mesmos dados). */
  grupo?: (id: string) => string;
};
type Leva = Opcoes & { tipos: readonly string[]; resumo: (c: Conteudo) => string | RawMessage | undefined };
const leva = new Map<string, Leva>();
const naMao = new Map<string, { cod?: string; tick: number }>();
/**
 * `tipos`: os dados do bloco (util/dados.ts) que vão no item. `resumo`: o que aparece na descrição; undefined = não há nada
 * que valha guardar.
 */
export function levarNoItem(ids: Iterable<string>, tipos: readonly string[], resumo: Leva["resumo"], opcoes: Opcoes = {}): void {
  if (!leva.size) ligar();
  for (const id of ids) {
    leva.set(id, { ...opcoes, tipos, resumo });
    registrarConteudo([id], opcoes.grupo?.(id) ?? tipos.join("+"));
  }
}
/** Para os que guardam um número: "§7<n> <unidade>", ou nada se está vazio. */
export const resumoDe = (tipo: string, unidade: string, vezes = 1): Leva["resumo"] => (c) => {
  const n = Math.floor(((c[tipo] as number | undefined) ?? 0) * vezes);
  return n > 0 ? `§7${n.toLocaleString("pt-BR")} ${unidade}` : undefined;
};
/** Os blocos que levam o conteúdo no item (o teste confere que nenhum deles também cai pelo saque comum). */
export const blocosQueLevam = (): string[] => [...leva.keys()];
/** Os dados que este bloco leva no item (undefined = não é um deles). */
export const tiposQueLeva = (id: string): readonly string[] | undefined => leva.get(id)?.tipos;
function ligar(): void {
  quebrado(({ player, block, dimension, brokenBlockPermutation }) => {
    const id = brokenBlockPermutation.type.id, l = leva.get(id);
    if (!l) return;
    const c: Record<string, unknown> = {};
    for (const t of l.tipos) {
      const v = lerEm<unknown>(t, dimension, block.location, undefined);
      if (v === undefined) continue;
      c[t] = v;
      gravarEm(t, dimension, block.location, undefined);
    }
    l.antes?.(c, dimension, block.location);
    const resumo = l.resumo(c);
    if (player.getGameMode() === GameMode.Creative && !(l.criativo && resumo)) return;
    const item = new ItemStack(id, 1);
    if (resumo) guardarNoItem(item, c, resumo);
    dimension.spawnItem(item, block.center());
  });
  world.beforeEvents.playerInteractWithBlock.subscribe((ev) => {
    if (ev.itemStack && leva.has(ev.itemStack.typeId)) naMao.set(ev.player.id, { cod: codigoDoItem(ev.itemStack), tick: system.currentTick });
  });
  world.afterEvents.playerPlaceBlock.subscribe(({ player, block }) => {
    const l = leva.get(block.typeId);
    if (!l) return;
    const p = naMao.get(player.id);
    naMao.delete(player.id);
    const lido = p && system.currentTick - p.tick <= 3 ? lerCodigo<Conteudo>(p.cod) : undefined;
    const c = lido && l.velho ? l.velho(lido) : lido;
    // O que ficou de um bloco antigo (mundos de antes da 1.64.0) sai: o bloco nasce só com o que o item trouxe.
    for (const t of l.tipos) gravarEm(t, block.dimension, block.location, c?.[t]);
    if (c) l.posto?.(block, c);
  });
}
