import { EnchantmentTypes, EquipmentSlot, ItemLockMode, ItemStack, Player, RawMessage, Vector3 } from "@minecraft/server";
import { esquecerDoCofre, Lugar, porNoCofre, tirarDoCofre } from "./cofre.js";
import { avisarErro } from "./erros.js";
import { darAoJogador } from "./inventario.js";

/*
 * Guardar um item (ou o inventário inteiro de um jogador) como JSON, com quantidade, nome, texto, propriedades, desgaste e
 * encantamentos. Usado pelos corpos do Sync (Fase 21), Túmulo, mochilas, baús grandes, Cesto e móveis.
 * 1.64.0: o que o JSON não descreve (bolsa, shulker, poção, estandarte, armadura enfeitada...) ganha uma cópia exata no
 * cofre (util/cofre.ts). Regra para quem usa: guardar, GRAVAR o JSON e só depois tirar o item de onde ele estava.
 */
export type ItemSalvo = {
  t: string; n: number; nome?: string; lore?: (string | RawMessage)[]; dp?: Record<string, string | number | boolean | Vector3>; dano?: number;
  enc?: [string, number][];
  cofre?: string; // 1.64.0: código da cópia exata
};
export type InventarioSalvo = { slots: (ItemSalvo | null)[]; equip: Record<string, ItemSalvo | null> };
const EQUIP = [EquipmentSlot.Head, EquipmentSlot.Chest, EquipmentSlot.Legs, EquipmentSlot.Feet, EquipmentSlot.Offhand];

/** O item como JSON, sem guardar nada (o que o JSON não diz fica de fora). */
export function descrever(i: ItemStack): ItemSalvo {
  const s: ItemSalvo = { t: i.typeId, n: i.amount };
  if (i.nameTag) s.nome = i.nameTag;
  // Linha de texto puro fica como texto; a traduzida (ferramentas do Tinkers, células), como a mensagem inteira.
  const lore = i.getRawLore().map((l) => (typeof l.text === "string" && Object.keys(l).length === 1 ? l.text : l));
  if (lore.length) s.lore = lore;
  const ids = i.getDynamicPropertyIds();
  if (ids.length) {
    s.dp = {};
    for (const k of ids) {
      const v = i.getDynamicProperty(k);
      if (v !== undefined) s.dp[k] = v;
    }
  }
  const dur = i.getComponent("minecraft:durability");
  if (dur?.damage) s.dano = dur.damage;
  const enc = i.getComponent("minecraft:enchantable")?.getEnchantments();
  if (enc?.length) s.enc = enc.map((e) => [e.type.id, e.level]);
  return s;
}

/** O item que o JSON descreve. Uma parte que o jogo recuse não leva as outras junto. */
function montar(s: ItemSalvo): ItemStack | undefined {
  let i: ItemStack;
  try {
    i = new ItemStack(s.t, s.n);
  } catch {
    return undefined; // item que não existe mais
  }
  const parte = (fn: () => void) => {
    try {
      fn();
    } catch (e) {
      avisarErro(`item guardado ${s.t}`, e);
    }
  };
  if (s.nome) parte(() => (i.nameTag = s.nome));
  if (s.lore) parte(() => i.setLore(s.lore));
  for (const [k, v] of Object.entries(s.dp ?? {})) parte(() => i.setDynamicProperty(k, v));
  if (s.dano) parte(() => {
    const dur = i.getComponent("minecraft:durability");
    if (dur) dur.damage = Math.min(s.dano!, dur.maxDurability);
  });
  for (const [id, level] of s.enc ?? []) parte(() => {
    const type = EnchantmentTypes.get(id);
    if (type) i.getComponent("minecraft:enchantable")?.addEnchantment({ type, level });
  });
  return i;
}

// Itens do jogo que não empilham e que o JSON descreve por inteiro. Os outros que não empilham (armadura, poção, cama, bolsa,
// shulker, livro, besta, escudo, balde com peixe...) podem ter dado escondido.
const SEM_SEGREDO = new RegExp(
  "^minecraft:(\\w+_(pickaxe|axe|shovel|hoe|sword|spear|boat|raft|harness|banner_pattern)|music_disc_\\w+|(chest_|hopper_|tnt_)?minecart|" +
    "(water|lava|milk|powder_snow)_bucket|(mushroom|rabbit)_stew|beetroot_soup|bow|trident|mace|fishing_rod|shears|flint_and_steel|brush|" +
    "spyglass|elytra|saddle|totem_of_undying|(carrot|warped_fungus)_on_a_stick)$",
);
/** O item tem algo que o JSON não diz? (Na dúvida, sim.) */
function temSegredo(i: ItemStack, s: ItemSalvo): boolean {
  if (i.keepOnDeath || i.lockMode !== ItemLockMode.none || i.getCanDestroy().length || i.getCanPlaceOn().length) return true;
  if (!s.t.startsWith("minecraft:")) return false; // os itens do add-on guardam tudo em propriedades
  if (i.maxAmount === 1) return !SEM_SEGREDO.test(s.t);
  const igual = montar({ ...s, n: 1 }); // o que empilha: o jogo compara os dados escondidos
  return !igual || !i.isStackableWith(igual);
}

/** Só tipo e quantidade: pode juntar com outro igual. */
export const simples = (s: ItemSalvo | null | undefined): boolean => !!s && !s.dp && !s.nome && !s.lore && !s.dano && !s.enc && !s.cofre;
/** O item é só tipo e quantidade? (Para quem guarda apenas o nome: qualquer outro voltaria diferente.) */
export function comum(i: ItemStack): boolean {
  const s = descrever(i);
  return simples(s) && !temSegredo(i, s);
}

/**
 * Guarda o item (null = nada). Dá erro se o item não puder ser guardado inteiro: aí ele tem de ficar onde está.
 * `perto`: um lugar carregado, para quem pode rodar longe dos jogadores.
 */
export function salvarItem(i: ItemStack | undefined, perto?: Lugar): ItemSalvo | null {
  if (!i) return null;
  const s = descrever(i);
  if (temSegredo(i, s)) {
    s.cofre = porNoCofre(i, perto);
    if (!s.cofre) throw new Error(`não deu para guardar ${s.t}`);
  }
  return s;
}

/** Devolve o item guardado. O que estava no cofre sai dele: quem não usar tudo guarda de novo o que sobrar. */
export function carregarItem(s: ItemSalvo | null | undefined, perto?: Lugar): ItemStack | undefined {
  if (!s) return undefined;
  return (s.cofre ? tirarDoCofre(s.cofre, perto) : undefined) ?? montar(s);
}

/** O que foi guardado não vai mais ser usado (guardar deu errado no meio, por exemplo). */
export function esquecerItem(s: ItemSalvo | null | undefined): void {
  if (s?.cofre) esquecerDoCofre(s.cofre);
}

/** Copia tudo o que o jogador carrega (mochila e equipamento). Não tira nada: ver despirJogador. */
export function guardarJogador(j: Player): InventarioSalvo {
  const inv = j.getComponent("minecraft:inventory")?.container;
  const eq = j.getComponent("minecraft:equippable");
  const salvo: InventarioSalvo = { slots: [], equip: {} };
  try {
    if (inv) for (let s = 0; s < inv.size; s++) salvo.slots.push(salvarItem(inv.getItem(s), j));
    if (eq) for (const slot of EQUIP) salvo.equip[slot] = salvarItem(eq.getEquipment(slot), j);
  } catch (e) {
    esquecerInventario(salvo);
    throw e;
  }
  return salvo;
}
export function esquecerInventario(salvo: InventarioSalvo): void {
  for (const s of [...salvo.slots, ...Object.values(salvo.equip)]) esquecerItem(s);
}

/** Tira tudo do jogador (depois de guardarJogador e de gravar). */
export function despirJogador(j: Player): void {
  j.getComponent("minecraft:inventory")?.container?.clearAll();
  const eq = j.getComponent("minecraft:equippable");
  if (eq) for (const slot of EQUIP) eq.setEquipment(slot, undefined);
}

/** Os itens de um inventário salvo, na ordem (tira do cofre: usar todos). */
export type ItensDeJogador = { slots: (ItemStack | undefined)[]; equip: Record<string, ItemStack | undefined> };
export function abrirInventario(salvo: InventarioSalvo, perto?: Lugar): ItensDeJogador {
  return {
    slots: salvo.slots.map((s) => carregarItem(s, perto)),
    equip: Object.fromEntries(EQUIP.map((slot) => [slot, carregarItem(salvo.equip[slot], perto)])),
  };
}

/** Põe os itens no jogador, cada um no seu espaço (o que não couber cai no chão). */
export function vestirJogador(j: Player, itens: ItensDeJogador): void {
  const inv = j.getComponent("minecraft:inventory")?.container;
  const eq = j.getComponent("minecraft:equippable");
  const sobra: ItemStack[] = [];
  itens.slots.forEach((i, k) => {
    if (!i) return;
    if (inv && k < inv.size && !inv.getItem(k)) inv.setItem(k, i);
    else sobra.push(i);
  });
  for (const slot of EQUIP) {
    const i = itens.equip[slot];
    if (!i) continue;
    if (eq && !eq.getEquipment(slot)) eq.setEquipment(slot, i);
    else sobra.push(i);
  }
  for (const i of sobra) darAoJogador(j, i);
}
