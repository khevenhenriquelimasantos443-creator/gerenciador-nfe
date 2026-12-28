# Pouso Forçado: regras para o Claude Code

Add-on de sobrevivência para **Minecraft Bedrock 26.30+**: um avião cai num deserto sem água e o jogador progride por mods até consertar a nave. Versão atual **1.63.3**. Publicado no CurseForge.

**Antes de auditar, corrigir ou criar algo, leia `docs/PASSAGEM_POUSO.md`.** Ele tem cada sistema, dados salvos, decisões do dono, armadilhas e pendências. Este arquivo é só o resumo.

Todos os caminhos partem desta pasta (`pouso-forcado/`). O repositório tem outros projetos na raiz: não mexa neles. `../amazonia/` é outro add-on (prefixo `am:`): não misture.

## Regras permanentes

1. **Responda em português, curto e direto.** O dono testa no celular, não lê código.
2. **Celular em primeiro lugar.** Nada por tick sem necessidade; laço grande vai em `system.runJob`; meça com `/cl:diagnostico`.
3. **Nunca quebre um mundo salvo.** Não renomeie nem apague ID, dynamic property, state ou UUID. Mudou o formato? Leia o antigo e migre.
4. **Mecânica e números iguais aos do mod original.** Consulte o código do mod; não invente.
5. **Toda mecânica nova ganha missão no Diário**, receita no Catálogo, texto em `pt_BR` e `en_US`, crédito em `CREDITOS.md`, licença em `docs/licencas/` e teste.
6. **Arte só com aprovação.** Mostre antes e depois. Use a arte original só se a licença deixar; na dúvida, arte própria. Pedido de arte vai num ZIP só.
7. **Nunca diga "pronto" sem conferir.** Diga sempre o que não foi testado no jogo. O servidor de testes não mostra tela nem menus.
8. **Não peça senha, token ou chave na conversa.**
9. Se documento e código divergirem, **vale o código**.

## Comandos

```bash
npm ci                                   # uma vez
npx tsc --noEmit -p tsconfig.json        # confere os tipos (rápido)
npm run build                            # gera, compila, valida e empacota (uns 50 s)
node tools/testar-servidor.mjs <pasta do servidor Bedrock>   # monta o mundo de testes
```

- Saída principal: `dist/pouso-forcado.mcaddon` (vai para o git).
- Não existem `npm test` nem `npm run lint`.
- São 101 testes em `tools/teste/BP/scripts/testes.js`. Como rodar um ou todos: seção 3 e Apêndice C da passagem.
- O build sempre muda os arquivos de `dist/`. Se não for publicar: `git checkout -- dist`.

## Estrutura

| Pasta | O que é |
|---|---|
| `scripts/` | **Fonte** em TypeScript. `main.ts` registra tudo; `config.ts` tem IDs, chaves salvas e balanceamento |
| `tools/dados/conteudo/f*.mjs` | **Fonte** de quase todos os itens, blocos, receitas e nomes |
| `tools/` | Build, geradores, importadores e testes |
| `BP/`, `RP/`, `RP_menu/` | Packs. Boa parte é gerada |
| `RP/textures/items/cl/arte/` | **Fonte** dos ícones aprovados |
| `docs/` | Passagem, licenças, textos do CurseForge e wiki |
| `dist/` | Pacotes prontos |
| `referencias/` | Fora do git. O build não precisa dela |

## Não edite à mão (o build refaz)

- `BP/scripts/`, `dist/`, `BP/features/`, `BP/feature_rules/`, `BP/item_catalog/`, `docs/wiki/site/`
- `scripts/catalogo/gerado.ts`, `scripts/conteudo/`, `scripts/harvest/gerado.ts` e os `*_dados.ts`
- Receitas `BP/recipes/c_*.json` e quase todo `BP/items/` e `BP/blocks/`. As exceções (45 itens, 21 blocos, 65 receitas) estão na seção 4 da passagem.
- `RP/textures/items/cl/c/` (ícones por fórmula)

## Convenções

- Prefixo `cl:`. IDs em português, minúsculas, sem acento: `cl:condensador_agua`.
- Imports terminam em `.js`. Um sistema por arquivo, com `registrarX()` chamado em `scripts/main.ts`.
- Máquina: baú em cima = entrada, embaixo = saída, ciclo de 5 s, energia pelos cabos (`scripts/util/maquina.ts`).
- Use as ajudas prontas: `quebrado()` (quebra **e** explosão), `toqueNovo()`, `aviso()`, `nascerDoAddon()`, e `ler`/`gravar` de `scripts/util/dados.ts`.
- 1 E = 4.000 RF; 1 cE = 40 RF. Na tela, sempre RF.

## Proibições

- Experimentos e APIs beta. Dependência nova, só se o dono aprovar.
- Ler o mundo enquanto o script carrega (só dentro de evento).
- State com mais de 16 valores; velocidade de `digger` que não seja inteira.
- Propriedade em item que empilha; texto salvo com mais de 10.000 letras sem `gravarGrande`.
- Trazer de volta o que o dono rejeitou: tela de espaços no Tinkers, mundo infinito como padrão, minimapa, Nether, escorpião, monstros de dia, ícones com cara de IA.
- Copiar arte de Create, Thermal, Extra Utilities, HarvestCraft, Sophisticated Backpacks, Immersive Engineering e outros sem licença (lista na seção 11).
- Vender ou cobrar: as licenças de arte exigem que seja gratuito.
- Renomear o branch ou mover `docs/wiki/`: o site lê os arquivos daqui.

## Publicar uma versão

1. Versão em `BP/manifest.json` (4 lugares), `RP/manifest.json` (3), `RP_menu/manifest.json` (2) e `scripts/config.ts` (`VERSAO`).
2. "Novidades da X.Y.Z" no alto da lista do `README.md`.
3. `npx tsc --noEmit -p tsconfig.json`, `npm run build` e os testes do que mudou.
4. Site: `node tools/gerar-dados-wiki.mjs --citados` e `python3 tools/gerar-pagina-nova.py` (precisa de `referencias/vanilla/pt_BR.lang`; ver seção 13).
5. Commit e push no branch `claude/dazzling-bell-twympv`. Pull request só se o dono pedir.
6. Entregar o `.mcaddon` ao dono. **O envio ao CurseForge é manual, só ele faz.**

## Mantenha em dia

Mudou versão, sistema, dado salvo, decisão ou pendência? Atualize `docs/PASSAGEM_POUSO.md` no mesmo commit.
