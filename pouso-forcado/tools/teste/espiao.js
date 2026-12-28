// O espião: só existe no mundo de testes. tools/testar-servidor.mjs copia este arquivo para dentro da cópia do add-on, com a
// lista de todos os módulos dele (MODULOS), e liga a permissão "script_eval" no manifest dessa cópia. NÃO vai no .mcaddon.
//
// O pacote de testes é outro pacote: não lê os dados salvos do add-on nem chama as funções dele. Com o espião, um teste faz
//   await espiar(`M["jogador/sede"].lerSede(j)`, robo)
// e recebe o valor. No código valem: M (os módulos), mc (@minecraft/server), world, system e j (o jogador passado, ou undefined).
import * as mc from "@minecraft/server";
import { MODULOS as M } from "./espiao_modulos.js";

mc.system.afterEvents.scriptEventReceive.subscribe(({ id, message }) => {
  if (id !== "espiao:pergunta") return;
  const [n, jogador, codigo] = JSON.parse(message);
  let r;
  try {
    r = { v: new Function("M", "mc", "world", "system", "j", `return (${codigo});`)(M, mc, mc.world, mc.system, jogador ? mc.world.getEntity(jogador) : undefined) };
  } catch (e) {
    r = { erro: `${e}` };
  }
  let texto;
  try {
    texto = JSON.stringify([n, r]);
  } catch {
    texto = JSON.stringify([n, {}]); // valor que não vira texto (bloco, entidade...)
  }
  mc.system.sendScriptEvent("espiao:resposta", texto.length < 2000 ? texto : JSON.stringify([n, { erro: `resposta de ${texto.length} letras não cabe` }]));
});
