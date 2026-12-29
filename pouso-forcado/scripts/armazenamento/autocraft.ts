import { Block, BlockCustomComponent, GameMode, ItemStack, Player, RawMessage, system, world } from "@minecraft/server";
import { ActionFormData, ModalFormData } from "@minecraft/server-ui";
import { nomeDe } from "../catalogo/catalogo.js";
import { IDS } from "../config.js";
import { ITENS, RECEITAS_JSON, ReceitaJson } from "../catalogo/gerado.js";
import { aviso } from "../jogador/hud.js";
import { registrarAcao } from "../missoes/progresso.js";
import { gravar, gravarEm, ler, lerEm } from "../util/dados.js";
import { darAoJogador, emPilhas } from "../util/inventario.js";
import { comum } from "../util/itens.js";
import { abrirUmMenu } from "../util/menus.js";
import { coletarNaRede, consumir } from "../util/rede.js";
import { Inventario } from "./virtual.js";
import { quebrado } from "../util/explosao.js";

/*
 * Fabricação automática do Applied Energistics (1.2.0), num bloco só: o Montador Molecular guarda até 9
 * padrões (receitas de bancada do add-on, gravados gastando um Padrão ME em Branco). Ligado à
 * rede do Terminal por cabos, o Terminal ganha o botão "Fabricar": tira os ingredientes dos baús, barris
 * e células da rede, gasta 1 E por fabricação e entrega o resultado. Se faltar um ingrediente que outro
 * padrão da rede faz, fabrica ele antes (até 4 níveis).
 */
const MAX_PADROES = 9;
export const RECEITA = new Map(RECEITAS_JSON.filter((r) => r.tipo !== "fornalha" && r.estacoes.includes("crafting_table")).map((r) => [r.id, r]));
const ID = "cl:montador_molecular";
// 1.64.0: a receita que não existe mais (o add-on mudou) continua na lista: apagada, devolve o Padrão em Branco.
const gravadosEm = (b: Block): string[] => ler<string[]>("padroes", b, []);
const padroesDe = (b: Block): string[] => gravadosEm(b).filter((id) => RECEITA.has(id));

/** Ingredientes por fabricação: chave ("minecraft:x" ou "#tag") → quantidade. */
export function ingredientes(r: ReceitaJson): Map<string, number> {
  const m = new Map<string, number>();
  if (r.grade && r.chaves) {
    for (const linha of r.grade) for (const c of linha) if (c !== " " && r.chaves[c]) m.set(r.chaves[c], (m.get(r.chaves[c]) ?? 0) + 1);
  } else for (const i of r.ingredientes ?? []) m.set(i.item, (m.get(i.item) ?? 0) + i.qtd);
  return m;
}
const MAX_NIVEIS = 4;
const comTag = new Map<string, boolean>();
/** O item (pelo ID) serve para a chave da receita ("minecraft:x" ou "#tag")? */
function serve(chave: string, id: string): boolean {
  if (!chave.startsWith("#")) return id === chave;
  const k = `${chave}|${id}`;
  let r = comTag.get(k);
  if (r === undefined) {
    try {
      r = new ItemStack(id, 1).hasTag(chave.slice(1));
    } catch {
      r = false; // item que não existe mais
    }
    comTag.set(k, r);
  }
  return r;
}

/** Onde está cada item da rede. Só conta o item comum: com nome, conteúdo, desgaste ou efeito, a bancada gastaria o que ele tem. */
class Estoque {
  private readonly onde = new Map<string, [Inventario, number][]>();
  private readonly total = new Map<string, number>();
  constructor(lista: Inventario[]) {
    for (const inv of lista)
      for (let s = 0; s < inv.size; s++) {
        const id = inv.tipoEm ? inv.tipoEm(s) : inv.getItem(s)?.typeId;
        if (!id) continue;
        const l = this.onde.get(id);
        if (l) l.push([inv, s]);
        else this.onde.set(id, [[inv, s]]);
      }
  }
  ids(): Iterable<string> {
    return this.onde.keys();
  }
  tem(id: string): number {
    let n = this.total.get(id);
    if (n === undefined) {
      n = 0;
      for (const [inv, s] of this.onde.get(id) ?? []) {
        if (inv.quantoEm) {
          n += inv.quantoEm(s); // barril e célula só guardam item comum
          continue;
        }
        const p = inv.getItem(s);
        if (p && comum(p)) n += p.amount;
      }
      this.total.set(id, n);
    }
    return n;
  }
  tirar(id: string, qtd: number): void {
    let falta = qtd;
    for (const [inv, s] of this.onde.get(id) ?? []) {
      if (falta <= 0) return;
      const p = inv.getItem(s);
      if (p?.typeId !== id || !(inv.quantoEm || comum(p))) continue;
      const n = Math.min(falta, p.amount);
      if (n === p.amount) inv.setItem(s, undefined);
      else {
        p.amount -= n;
        inv.setItem(s, p);
      }
      falta -= n;
    }
  }
}
function guardar(lista: Inventario[], j: Player, id: string, qtd: number): void {
  for (const pilha of emPilhas(id, qtd)) {
    let resto: ItemStack | undefined = pilha;
    for (const inv of lista) {
      if (!resto) break;
      resto = inv.addItem(resto);
    }
    if (resto) darAoJogador(j, resto);
  }
}

/** Os padrões de todos os Montadores da rede. */
function padroesDaRede(terminal: Block): ReceitaJson[] {
  const ids = new Set<string>();
  for (const m of coletarNaRede(terminal, (b) => b.typeId === ID, 8, 160)) for (const id of padroesDe(m)) ids.add(id);
  return [...ids].flatMap((id) => RECEITA.get(id) ?? []);
}

/**
 * A conta toda de uma fabricação, sem mexer em nada: o que sai da rede, o que fica nela no fim (o resultado, a sobra dos
 * ingredientes fabricados no caminho e os baldes vazios) e quantas fabricações são. Com `faltas`, não dá para fazer.
 */
type Plano = { usar: Map<string, number>; feito: Map<string, number>; faltas: Map<string, number>; vezes: number };
function planejar(estoque: Estoque, padroes: ReceitaJson[], receita: ReceitaJson, vezes: number): Plano {
  const plano: Plano = { usar: new Map(), feito: new Map(), faltas: new Map(), vezes: 0 };
  const somar = (m: Map<string, number>, id: string, n: number) => m.set(id, (m.get(id) ?? 0) + n);
  /** Separa até `qtd` do que serve para a chave: primeiro o que já foi fabricado, depois o que está na rede. */
  const separar = (chave: string, qtd: number): number => {
    let falta = qtd;
    for (const [id, n] of [...plano.feito]) {
      if (falta <= 0) return qtd;
      if (n <= 0 || !serve(chave, id)) continue;
      const k = Math.min(falta, n);
      plano.feito.set(id, n - k);
      falta -= k;
    }
    for (const id of chave.startsWith("#") ? estoque.ids() : [chave]) {
      if (falta <= 0) return qtd;
      if (!serve(chave, id)) continue;
      const k = Math.min(falta, estoque.tem(id) - (plano.usar.get(id) ?? 0));
      if (k <= 0) continue;
      somar(plano.usar, id, k);
      falta -= k;
    }
    return qtd - falta;
  };
  const fazer = (r: ReceitaJson, quantas: number, caminho: readonly string[]): boolean => {
    let ok = true;
    for (const [chave, qtd] of ingredientes(r)) {
      let falta = qtd * quantas - separar(chave, qtd * quantas);
      if (falta <= 0) continue;
      const sub = caminho.length < MAX_NIVEIS && !chave.startsWith("#") && !caminho.includes(chave) ? padroes.find((p) => p.resultado === chave) : undefined;
      if (sub) {
        if (fazer(sub, Math.ceil(falta / sub.qtd), [...caminho, r.resultado])) falta -= separar(chave, falta);
        else {
          ok = false; // a lista já diz o que faltou para ele
          continue;
        }
      }
      if (falta > 0) {
        somar(plano.faltas, chave, falta);
        ok = false;
      }
    }
    plano.vezes += quantas;
    somar(plano.feito, r.resultado, r.qtd * quantas);
    for (const v of r.volta ?? []) somar(plano.feito, v.item, v.qtd * quantas);
    return ok;
  };
  fazer(receita, vezes, []);
  return plano;
}

/**
 * Fabrica `vezes` a receita tirando da rede; ingredientes que faltam e têm padrão são fabricados antes. 1.64.0: primeiro faz a
 * conta inteira e só então mexe nos baús: ou faz tudo, ou nada sai (sem energia no meio, os ingredientes já tinham ido).
 */
export function fabricar(terminal: Block, lista: Inventario[], padroes: ReceitaJson[], r: ReceitaJson, vezes: number, j: Player): "ok" | "energia" | Map<string, number> {
  const estoque = new Estoque(lista);
  const plano = planejar(estoque, padroes, r, vezes);
  if (plano.faltas.size) return plano.faltas;
  if (j.getGameMode() !== GameMode.Creative && !consumir(terminal, plano.vezes)) return "energia";
  for (const [id, n] of plano.usar) estoque.tirar(id, n);
  for (const [id, n] of plano.feito) if (n > 0) guardar(lista, j, id, n);
  return "ok";
}

export const temMontador = (terminal: Block): boolean => coletarNaRede(terminal, (b) => b.typeId === ID, 1, 160).length > 0;

/** Menu "Fabricar" do Terminal. */
export async function menuFabricar(j: Player, terminal: Block, lista: () => Inventario[]): Promise<void> {
  const padroes = padroesDaRede(terminal);
  const f = new ActionFormData().title({ translate: "cl.ac.titulo" });
  for (const p of padroes) f.button({ rawtext: [nomeDe(p.resultado), { text: ` §7x${p.qtd}` }] });
  if (!padroes.length) f.body({ translate: "cl.ac.corpo", with: ["0"] });
  const r = await f.show(j);
  if (r.canceled || r.selection === undefined || !padroes[r.selection]) return;
  const receita = padroes[r.selection];
  const vezes = [1, 4, 16, 64];
  const q = new ActionFormData().title({ translate: "cl.ac.quanto", with: { rawtext: [nomeDe(receita.resultado)] } });
  for (const v of vezes) q.button({ translate: "cl.ac.vezes", with: [String(v), String(v * receita.qtd)] });
  const rq = await q.show(j);
  if (rq.canceled || rq.selection === undefined) return;
  const n = vezes[rq.selection];
  if (!terminal.isValid || terminal.typeId !== IDS.terminal) return; // quebrado com o menu aberto
  const foi = fabricar(terminal, lista(), padroes, receita, n, j);
  if (foi === "energia") return aviso(j, "cl.ac.sem_energia", 5);
  if (foi !== "ok") {
    const rawtext = [...foi].slice(0, 4).flatMap(([id, q], k): RawMessage[] => [{ text: `${k ? ", " : ""}${q}x ` }, nomeDe(id)]);
    return aviso(j, { translate: "cl.ac.falta", with: { rawtext: [{ rawtext }] } }, 6);
  }
  j.playSound("random.anvil_use", { pitch: 1.5, volume: 0.6 });
  aviso(j, { translate: "cl.ac.feito", with: { rawtext: [nomeDe(receita.resultado), { text: String(n * receita.qtd) }] } }, 5);
  registrarAcao(j, "autocraft");
}

// ---------- o bloco ----------
function nomeReceita(r: ReceitaJson): RawMessage {
  return { rawtext: [nomeDe(r.resultado), { text: r.qtd > 1 ? ` §7x${r.qtd}` : "" }] };
}

async function gravarPadrao(j: Player, b: Block): Promise<void> {
  if (gravadosEm(b).length >= MAX_PADROES) return aviso(j, "cl.ac.cheio");
  const inv = j.getComponent("minecraft:inventory")?.container;
  const criativo = j.getGameMode() === GameMode.Creative;
  const emBranco = () => (inv ? [...Array(inv.size).keys()].find((s) => inv.getItem(s)?.typeId === "cl:padrao_me_vazio") : undefined);
  if (!criativo && emBranco() === undefined) return aviso(j, "cl.ac.sem_padrao", 5);
  const rp = await new ModalFormData().title({ translate: "cl.ac.titulo" }).textField({ translate: "cl.ac.procurar" }, "").show(j);
  if (rp.canceled || !rp.formValues) return;
  const filtro = String(rp.formValues[0] ?? "").trim().toLowerCase();
  if (!filtro) return;
  const achadas = [...RECEITA.values()]
    .filter((r) => {
      const info = ITENS[r.resultado];
      return r.resultado.toLowerCase().includes(filtro) || info?.pt.toLowerCase().includes(filtro) || info?.en.toLowerCase().includes(filtro);
    })
    .slice(0, 24);
  if (!achadas.length) return aviso(j, "cl.ac.nenhuma", 5);
  const f = new ActionFormData().title({ translate: "cl.ac.titulo" });
  for (const r of achadas) f.button(nomeReceita(r));
  const r = await f.show(j);
  if (r.canceled || r.selection === undefined || !b.isValid || b.typeId !== ID) return;
  const escolhida = achadas[r.selection];
  // 1.64.0: confere de novo o que pode ter mudado com o menu aberto (outro jogador gravou, o padrão trocou de espaço).
  if (gravadosEm(b).length >= MAX_PADROES) return aviso(j, "cl.ac.cheio");
  if (!criativo && inv) {
    const s = emBranco(), p = s === undefined ? undefined : inv.getItem(s);
    if (s === undefined || !p) return aviso(j, "cl.ac.sem_padrao", 5);
    if (p.amount > 1) {
      p.amount--;
      inv.setItem(s, p);
    } else inv.setItem(s, undefined);
  }
  gravar("padroes", b, [...gravadosEm(b), escolhida.id]);
  aviso(j, { translate: "cl.ac.gravado", with: { rawtext: [nomeDe(escolhida.resultado)] } }, 5);
}

async function menuMontador(j: Player, b: Block): Promise<void> {
  const atuais = gravadosEm(b);
  const f = new ActionFormData().title({ translate: "cl.ac.titulo" }).body({ translate: "cl.ac.corpo", with: [String(atuais.length)] });
  f.button({ translate: "cl.ac.gravar" });
  for (const id of atuais) {
    const receita = RECEITA.get(id);
    f.button(receita ? nomeReceita(receita) : { text: id });
  }
  const r = await f.show(j);
  if (r.canceled || r.selection === undefined || !b.isValid || b.typeId !== ID) return;
  if (r.selection === 0) return gravarPadrao(j, b);
  // 1.64.0: a lista de agora, não a de quando o menu abriu (dois jogadores apagando ganhavam padrões de graça).
  const resto = gravadosEm(b), k = resto.indexOf(atuais[r.selection - 1]);
  if (k < 0) return menuMontador(j, b);
  resto.splice(k, 1);
  gravar("padroes", b, resto.length ? resto : undefined);
  // O padrão apagado volta como Padrão em Branco.
  if (j.getGameMode() !== GameMode.Creative) darAoJogador(j, "cl:padrao_me_vazio", 1);
  return menuMontador(j, b);
}

export const montadorMolecular: BlockCustomComponent = {
  onPlayerInteract(e) {
    const j = e.player;
    if (j) system.run(() => abrirUmMenu(j, () => menuMontador(j, e.block)));
  },
};

export function registrarAutocraft(): void {
  // Quebrado, o montador devolve os padrões como Padrões em Branco.
  quebrado(({ block, brokenBlockPermutation }) => {
    if (brokenBlockPermutation.type.id !== ID) return;
    const n = lerEm<string[]>("padroes", block.dimension, block.location, []).length;
    gravarEm("padroes", block.dimension, block.location, undefined);
    if (n) block.dimension.spawnItem(new ItemStack("cl:padrao_me_vazio", n), block.center());
  });
}
