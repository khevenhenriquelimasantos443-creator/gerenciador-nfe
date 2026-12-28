// Ao montar numa entidade, o jogo mostra a dica de como sair: action.hint.exit.<id> no toque, .console.<id> no teclado e no
// controle e .scheme.<id> nos esquemas de toque novos (os três nomes que o jogo usa para os bichos dele). Sem o texto aparece a
// chave crua. Usado pelas fases que têm entidade em que o jogador monta (f36 e f56).
export const dicaDeSair = (id) => [
  [`action.hint.exit.${id}`, ["Toque em agachar para sair", "Tap sneak to get off"]],
  [`action.hint.exit.console.${id}`, ["Pressione :_input_key.sneak: para sair", "Press :_input_key.sneak: to get off"]],
  [`action.hint.exit.scheme.${id}`, ["Toque em desmontar para sair", "Tap dismount to get off"]],
];
