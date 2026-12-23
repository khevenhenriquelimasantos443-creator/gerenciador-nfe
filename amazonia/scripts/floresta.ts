import { ItemStack, world } from "@minecraft/server";
import { AO_COMER, COLETA, FACAO_MULTIPLICA, IRA } from "./config.js";
import { ira } from "./curupira.js";
import { fatorSorte } from "./sorte.js";

/** Açaí, castanha e guaraná das folhas de selva; mandioca do mato. Com o facão na mão, rende o dobro. */
export function registrarFloresta(): void {
  world.afterEvents.playerBreakBlock.subscribe(({ player, block, brokenBlockPermutation }) => {
    const tabela = COLETA[brokenBlockPermutation.type.id];
    if (!tabela) return;
    const mao = player.getComponent("minecraft:inventory")?.container?.getItem(player.selectedSlotIndex);
    const vezes = mao?.typeId === "am:facao" ? FACAO_MULTIPLICA : 1;
    const fator = (ira(player) >= 50 ? IRA.colheitaComRaiva : 1) * fatorSorte(player); // a mata brava esconde os frutos; panema também
    for (const [item, chance] of tabela) {
      let n = 0;
      for (let i = 0; i < vezes; i++) if (Math.random() < chance * fator) n++;
      if (n > 0) block.dimension.spawnItem(new ItemStack(item, n), block.center());
    }
  });
  world.afterEvents.itemCompleteUse.subscribe(({ source, itemStack }) => {
    for (const [efeito, segundos, nivel] of AO_COMER[itemStack.typeId] ?? []) {
      try {
        source.addEffect(efeito, segundos * 20, { amplifier: nivel });
      } catch {
        // efeito com outro nome nesta versão do jogo
      }
    }
  });
}
