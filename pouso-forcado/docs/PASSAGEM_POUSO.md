# Passagem do projeto: Pouso Forçado

Escrito em 2026-12-28, a partir dos arquivos da versão 1.63.3 (commit `f9538d9d`). Números, versões e caminhos foram tirados por comando.
Todos os caminhos partem da pasta `pouso-forcado/`, a não ser quando dito o contrário.

**Como ler as marcas**

- Sem marca ou **[CONFIRMADO]**: conferido no código, nos arquivos ou por comando.
- **[NÃO VERIFICADO]**: provável, mas ninguém provou (em geral, falta ver na tela do celular).
- **[NÃO SEI]**: não há como saber pelos arquivos nem pela conversa.
- **[CONVERSA]**: só existia na conversa com o dono do projeto. Não está no código.
- **[DIVERGÊNCIA]**: um documento ou comentário diz uma coisa e o código faz outra. Vale o código.

**Por onde começar:** leia as seções 1, 12 (decisões) e 13 (armadilhas); rode os comandos da seção 3; depois vá à seção 7 do sistema que vai mexer e à seção 14 (pendências).

**Palavras usadas aqui:** *BP* e *RP* = Behavior Pack e Resource Pack; *dono* = dono do projeto, que decide e testa no celular; *fase* = etapa do plano original (0 a 23); *vitrine* = cenas prontas para prints; *cE* = centésimo da unidade interna de energia (40 RF).

**Índice:** 1 Resumo · 2 Ambiente · 3 Build e testes · 4 Estrutura · 5 Packs · 6 Números · 7 Sistemas · 8 Progressão · 9 Dados salvos · 10 Convenções · 11 Arte e licenças · 12 Decisões · 13 Armadilhas · 14 Bugs e pendências · 15 Histórico · Apêndices A (scripts), B (capítulos), C (testador) e D (ferramentas e documentos)

---

## 1. Resumo

| | |
|---|---|
| O que é | Add-on de sobrevivência para Minecraft Bedrock, no estilo de um modpack do Java: um avião cai num deserto sem água, e a progressão vem por missões até consertar a nave e decolar |
| Inspiração | Modpack **Crash Landing** (Minecraft 1.6.4, de Iskandar) e os mods dele, depois trocados pelas versões mais novas de cada mod |
| Público | Quem joga Bedrock no **celular** e gosta de modpack técnico. Textos em português (principal) e inglês |
| Preço | Gratuito, sem fins comerciais (exigência das licenças de arte) |
| Versão atual | **1.63.3** (2026-12-27) |
| Minecraft | **Bedrock 26.30 ou mais novo** (`min_engine_version` 1.26.30). Sem experimentos |
| CurseForge | **Aprovado e no ar**: https://www.curseforge.com/minecraft-bedrock/addons/pouso-forcado. O dono contou 7 downloads em 2026-12-27 **[CONVERSA]** |
| Versão no CurseForge | **[NÃO SEI]** qual arquivo está publicado, nem se a 1.63.3 já foi enviada. O site recusa acesso automático (403). A página já estava em análise em 2026-12-22, antes da 1.61.0, então o primeiro arquivo deve ser 1.60.5 ou mais antigo **[NÃO VERIFICADO]** |
| Site e wiki | https://pouso-forcado.vercel.app (em português) |

O conteúdo planejado está todo no jogo: 49 capítulos e 432 missões. Daqui para a frente é acabamento, correção e publicação.

---

## 2. Ambiente

| | |
|---|---|
| Pasta | `/home/user/gerenciador-nfe/pouso-forcado` no contêiner de nuvem. O repositório se chama `gerenciador-nfe` e tem **outros projetos** na raiz (`finn`, `melivista`, `nfe`, `amazonia`, `skuhub`...): não mexa neles |
| Branch | `claude/dazzling-bell-twympv` (desenvolvimento e publicação do site) |
| Último commit do add-on | `f9538d9d`, 2026-12-27, "Pouso Forçado 1.63.3: céu da Lua sem a linha azul e creeper das cenas que não explode" |
| Mudanças não commitadas | Nenhuma ao começar este documento. Depois dele só entram este arquivo e o `CLAUDE.md` |
| Node | v22.24.0 (o README pede 18 ou mais novo) · npm 10.9.9 |
| TypeScript | 5.9.3 (única ferramenta de compilação, sem bundler) |
| Python | 3.13.18, com Pillow 13.0.0. O build só precisa do Python puro; Pillow é usado por importadores e geradores de arte e do site |
| Tipos do jogo | `@minecraft/server` 2.8.0 e `@minecraft/server-ui` 2.1.0 |
| Servidor de testes | Bedrock Dedicated Server 1.26.71.1 (não está no repositório) |

- O `CLAUDE.md` do add-on fica em `pouso-forcado/`, não na raiz do git, porque a raiz tem outros projetos. Se a conversa abrir na raiz, leia `pouso-forcado/CLAUDE.md` primeiro.
- O contêiner é temporário. O que não foi commitado e enviado some.
- O clone é raso: `git log` mostra só parte da história do repositório (203 commits tocam esta pasta).
- **Amazônia: Lendas e Sobrevivência** (`../amazonia/`, prefixo `am:`) é outro add-on do mesmo dono. É separado de propósito: não misture código, IDs nem arte.
- **[DIVERGÊNCIA]** `package.json` diz versão `0.1.0` e "Fase 6". É só texto velho; a versão real está nos manifests e em `scripts/config.ts:9`.

---

## 3. Build e testes

### Instalar, compilar, validar e empacotar

```bash
cd pouso-forcado
npm ci                                  # instala o TypeScript e os tipos
npx tsc --noEmit -p tsconfig.json       # só confere os tipos
npm run build                           # tudo: gera, compila, valida e empacota (uns 50 s)
```

Outros: `npm run compilar` (só `tsc`) e `npm run texturas` (só as texturas que faltam). **Não existem** `npm test` nem `npm run lint`.

[CONFIRMADO] Um clone limpo, só com o que está no git, compila com `npm ci` + `npm run build`. O `.mcaddon` que sai tem os mesmos 28.482 arquivos do publicado no repositório, com conteúdo igual, menos o `level.dat` (a semente do mundo é sorteada a cada build).

### O que o build faz (`tools/build.mjs`), em ordem

1. Escreve a versão na descrição dos 3 manifests.
2. Gera conteúdo: `gerar-harvestcraft`, `gerar-conteudo`, `aplicar-icones`, `gerar-catalogo`, `gerar-energia`.
3. **Apaga** `BP/scripts/` e compila `scripts/` com `tsc`.
4. `gerar-grupos` (criativo por mod) e `gerar-dicas`.
5. Arte e estruturas: `gerar-texturas`, `gerar-visual`, `gerar-nave`, `gerar-aviao`, `gerar-relevo`, `gerar-ui`, `gerar-artes-aprovadas`, `gerar-geracao.py`, `aplicar-icones` (de novo), `normalizar-lang`, `limpar-referencias`.
6. Valida: JSON válido, velocidade do `digger` inteira, nenhum estado de bloco com mais de 16 valores.
7. `testar-carga.mjs`: carrega `main.js` numa API falsa e falha se algo ler o mundo antes da hora.
8. Empacota. Ícones que ninguém cita ficam fora do pacote.

### Onde sai

| Arquivo | Tamanho | No git | Para quê |
|---|---|---|---|
| `dist/pouso-forcado.mcaddon` | 39,2 MB | sim | **O que se usa e publica**: os 3 packs + um mundo pronto |
| `dist/pouso-forcado.mcworld` | 21,6 MB | sim | Só o mundo, com os packs dentro (plano B) |
| `dist/pouso-forcado_BP.mcpack`, `_RP.mcpack`, `_menu.mcpack` | 3,9 / 16,8 / 3,9 MB | não | Packs soltos |

### Testes no servidor Bedrock

São **101 testes** de GameTest em `tools/teste/BP/scripts/testes.js`. O servidor não vem no repositório:

```bash
mkdir servidor && cd servidor     # FORA do repositório
curl -LO https://www.minecraft.net/bedrockdedicatedserver/bin-linux/bedrock-server-1.26.71.1.zip   # às vezes recusa: tente de novo
unzip -q bedrock-server-1.26.71.1.zip
```

Um teste à mão:

```bash
cd pouso-forcado && node tools/testar-servidor.mjs <pasta do servidor>    # monta o mundo de testes
cd <pasta do servidor> && LD_LIBRARY_PATH=. ./bedrock_server
# no console, depois de "Server started" (espere uns 6 s):
execute positioned 0 46 0 run gametest run pouso:varal
```

- `COM_AVIAO=1` ao montar o mundo do teste `aviao`; `MUNDO_INFINITO=1` nos testes `piramide_normal` e `perfil_relevo`.
- Todos de uma vez: use o testador em 4 servidores do **Apêndice C** (ele só existia fora do repositório).
- O mundo de testes troca a API para `2.13.0-beta`/`2.5.0-beta` e liga o GameTest. Isso acontece só lá.
- `node tools/testar-servidor.mjs` **apaga e refaz** `worlds/teste` na pasta do servidor.
- **[DIVERGÊNCIA]** O README ("Testes no servidor Bedrock") lista só 10 testes e pede `tickingarea`. Isso é antigo; o jeito acima é o que funciona.

**Último resultado:** o registro mais recente de cada um dos 101 testes é "passou" (2026-12-27). Os de `vitrine`, `vitrine3`, `vitrine_creeper` e `lua_vila` rodaram no código final da 1.63.3; os outros, em código da 1.63.x um pouco anterior. Em 2026-12-28 rodei de novo 14 deles no código final (varal, cinzel, lampada, explosao, dia, tela_maquina, vitrine_creeper, mkp_meka, compressor, quark4, ens, lua, waystone e petroleo): passaram. A lista inteira **não** foi repetida de uma vez na 1.63.3 final **[NÃO VERIFICADO]**.

**O que esses testes não pegam:** aparência, menus (o jogador simulado não responde formulário), toque real no celular, som e desempenho no aparelho.

### Publicar uma versão (sempre nesta ordem)

1. Mudar a versão em `BP/manifest.json` (4 lugares), `RP/manifest.json` (3), `RP_menu/manifest.json` (2) e `VERSAO` em `scripts/config.ts:9`.
2. Pôr "Novidades da X.Y.Z" no alto da lista de novidades do `README.md`.
3. `npx tsc --noEmit -p tsconfig.json`, `npm run build` e os testes do que mudou.
4. Atualizar o site: `node tools/gerar-dados-wiki.mjs --citados` e depois `python3 tools/gerar-pagina-nova.py` (para se a versão não bater). **Antes**, tenha `referencias/vanilla/pt_BR.lang` (ver seção 13), senão nomes de mobs saem crus.
5. Commit e `git push -u origin claude/dazzling-bell-twympv`. O site se atualiza sozinho em até 5 minutos.
6. Entregar o `dist/pouso-forcado.mcaddon` ao dono e lembrar: **o envio ao CurseForge é manual, só ele faz**.

---

## 4. Estrutura

Legenda: **F** = fonte, edite aqui · **G** = gerado, nunca edite à mão · **M** = misto (leia a nota).

```
pouso-forcado/
├── CLAUDE.md                 F  regras curtas para o Claude Code
├── README.md                 F  novidades de cada versão e explicação por fase (parte antiga desatualizada)
├── CREDITOS.md               F  créditos e licenças; vai dentro de cada pack
├── package.json, tsconfig.json
├── scripts/                  F  TypeScript (162 arquivos; ver Apêndice A)
│   ├── main.ts                  registra todos os componentes de bloco e sistemas
│   ├── config.ts                IDs, chaves salvas (PROPS) e TODO o balanceamento central
│   ├── armazenamento/           AE1, AE2, fabricação automática, barris JABBA
│   ├── blocos/                  máquinas das primeiras fases (peneira, condensador, montadora...)
│   ├── catalogo/                Catálogo de receitas (gerado.ts é G)
│   ├── conteudo/                gerado.ts e energia.ts: G
│   ├── galacticraft/            Lua, foguete, oxigênio, base e vila (vila_lua_dados.ts é G)
│   ├── harvest/                 HarvestCraft (gerado.ts é G)
│   ├── jogador/                 sede, temperatura, fome, painel, comandos, música, vitrine
│   ├── maquinas/                máquinas dos mods e telas
│   ├── missoes/                 Diário, lista de missões, progresso, sacolas
│   ├── mundo/                   relevo, cidades, masmorras, tempestade, Faraó, nave (os *_yung_dados.ts são G)
│   ├── tinkers/                 Tinkers' Construct
│   ├── util/                    ajudas comuns (rede de energia, dados salvos, menus, toque)
│   └── utilidades/              mochila, robô, waystones, artefatos, aeronaves...
├── BP/                       M  Behavior Pack
│   ├── scripts/              G  sai do tsc; fica fora do git
│   ├── items/ blocks/ recipes/ loot_tables/  M  quase tudo recriado do zero em todo build (lista das exceções abaixo)
│   ├── entities/ spawn_rules/ biomes/ trading/  F  o build não toca; alguns foram escritos uma vez por script de tools/
│   ├── structures/cl/        G  saem dos geradores de tools/ (sem --force, mantêm o que já existe)
│   ├── features/ feature_rules/ G  tools/gerar-geracao.py
│   └── item_catalog/         G  tools/gerar-grupos.mjs
├── RP/                       M  Resource Pack
│   ├── texts/                M  pt_BR.lang e en_US.lang: linhas à mão + linhas escritas pelo gerar-conteudo
│   ├── textures/items/cl/arte/  F  arte desenhada: é a que vale
│   ├── textures/items/cl/c/     G  ícones por fórmula: reescritos em todo build
│   ├── textures/*.json, blocks.json  G/M  reescritos pelos geradores
│   └── ui/                   F  server_form.json (Diário) e progress_screen.json
├── RP_menu/                  M  pack do menu (panorama, logo e dicas)
├── tools/                    F  build, geradores, importadores de mods e testes
│   ├── dados/conteudo/f10.mjs … f72.mjs   F  itens, blocos, receitas e nomes, por fase/versão
│   ├── dados/nave/aviao.json    F  modelo do avião, feito pelo dono
│   ├── artes/                F  arte aprovada e scripts que a gravaram (ver tools/artes/LEIAME.md)
│   └── teste/BP/             F  os 101 testes de GameTest
├── docs/                     F  pesquisa, licenças, pedidos de arte, CurseForge e wiki
│   ├── licencas/                texto da licença de cada mod com arte usada
│   ├── curseforge/              textos.md e 13 imagens da galeria
│   ├── wiki/nova/modelo.html F  modelo do site · wiki/site/ G · wiki/vercel/ F (o que fica na Vercel)
│   ├── wiki/wiki.html           wiki antiga (textos da 1.10.0), não é mais o site
│   └── pendencias.md            pendências curtas
├── site-novo/                   prévia antiga do site (não usada)
├── referencias/                 fora do git: arquivos do jogo e dos mods, só para consulta
└── dist/                     G  pacotes
```

**Nunca edite à mão:** `BP/scripts/`, `dist/`, `scripts/catalogo/gerado.ts`, `scripts/conteudo/gerado.ts`, `scripts/conteudo/energia.ts`, `scripts/harvest/gerado.ts`, `scripts/galacticraft/vila_lua_dados.ts`, `scripts/mundo/templo_yung_dados.ts`, `scripts/mundo/masmorra_yung_dados.ts`, `docs/wiki/site/`, `BP/features/`, `BP/feature_rules/`, `BP/item_catalog/`, `RP/textures/items/cl/c/`.

### Itens, blocos e receitas: o que é feito à mão

Medido apagando tudo num clone e rodando `gerar-harvestcraft` + `gerar-conteudo`. O build recria 2.474 dos 2.519 itens, 1.262 dos 1.283 blocos, 2.241 das 2.306 receitas e 104 das 158 tabelas de saque. **Só estes têm o JSON como fonte** (editar qualquer outro é trabalho perdido: o próximo build desfaz):

- **45 itens:** `agua_boa`, `agua_excelente`, `agua_impropria`, `agua_muito_suja`, `agua_suja`, `bicho_seda`, `bicho_seda_cozido`, `cadinho_cru`, `cajado`, `camel_pack`, `catalogo`, `celula_combustivel`, `circuito`, `cobre_po`, `cobre_quebrado`, `cobre_triturado`, `computador_bordo`, `coracao_farao`, `diario_bordo`, `faixa_mumia`, `ferro_po`, `ferro_quebrado`, `ferro_triturado`, `filtro`, `fruta_cacto`, `martelo_cobre`, `martelo_diamante`, `martelo_ferro`, `martelo_madeira`, `martelo_ouro`, `martelo_pedra`, `mascara`, `motor_nave`, `organizador`, `ouro_po`, `ouro_quebrado`, `ouro_triturado`, `pedrinha`, `placa_casco`, `porcelana` e as 5 `sacola_*`.
- **21 blocos:** `barril_madeira`, `barril_pedra`, `bateria`, `cabo`, `cadinho`, `compostor`, `condensador_agua`, `condensador_avancado`, `estufa`, `folha_infestada`, `gerador`, `gerador_monstros`, `idolo_amaldicoado`, `moinho`, `montadora`, `painel_nave`, `painel_solar`, `peneira`, `peneira_automatica`, `poeira`, `terminal`. Em quase todos o `gerar-visual.mjs` ainda reescreve a aparência, e o `gerar-grupos.mjs` reescreve a categoria do criativo de todos os itens e blocos.
- **65 receitas:** as desses itens e blocos. Regra prática: receita em `BP/recipes/` que começa com `c_` é gerada (o build apaga e refaz todas as `c_*`).

Para o resto, edite `tools/dados/conteudo/f<número>.mjs`. Para achar qual: `grep -rln "<id sem cl:>" tools/dados tools/*.py`. IDs compostos (ex.: `adaga_aco`) são montados no arquivo da fase, então procure também só a primeira parte.

**[DIVERGÊNCIA]** A árvore do README é da época das primeiras fases, e a seção "Texturas" dele ainda fala em placeholders. Use a árvore acima.

---

## 5. Packs

| | Comportamento (BP) | Recursos (RP) | Menu (RP_menu) |
|---|---|---|---|
| Nome | Pouso Forçado (Comportamento) | Pouso Forçado (Recursos) | Pouso Forçado (Menu) |
| UUID do pack | `4d9569a2-3c1b-4044-b3f4-74bd75dab9dd` | `3b16a1a8-8620-4d50-b02b-6528c756a7c0` | `2835057b-f8ce-43de-a6ad-250eb060d71e` |
| Módulos | dados `3023a31b-3ccf-428a-8fe0-e03fdf1cae27`; script `e417c113-dfc9-4e46-8dcc-5654a3e128c2` (`scripts/main.js`) | recursos `d946bad2-c11a-4206-914f-bb84dd77b986` | recursos `c79cc95e-c49f-4e22-b916-46e9eaf648e1` |
| Versão | 1.63.3 | 1.63.3 | 1.63.3 |
| Depende de | RP 1.63.3, `@minecraft/server` 2.8.0, `@minecraft/server-ui` 2.1.0 | BP 1.63.3 | nada |

- Motor mínimo 1.26.30 nos três. **Nenhum experimento** e nenhuma API beta.
- **Nunca troque os UUIDs**: é por eles que o jogo e `tools/atualizar-mundo.py` reconhecem o add-on.
- O pack do menu não faz parte do mundo: ativa-se em Configurações → Recursos Globais.

---

## 6. Números (contados por comando na 1.63.3)

| O quê | Quantos | Observação |
|---|---|---|
| Blocos | 1.283 | `BP/blocks/` |
| Itens | 2.519 | `BP/items/` |
| Entidades | 45 | inclui invisíveis, projéteis e 3 antigas (`mesa_tc_*`) |
| Receitas em JSON | 2.306 | 1.439 com forma, 771 sem forma, 96 de fornalha |
| Receitas no Catálogo do site | 4.790 | em 128 fontes; soma as de máquina, que ficam em script |
| Missões | 432 em 49 capítulos | ver Apêndice B |
| Estruturas `.mcstructure` | 101 | `BP/structures/cl/` |
| Features / regras | 182 / 61 | só valem em mundo normal (infinito) |
| Biomas | 5 | 2 próprios e 3 desertos do jogo sobrescritos |
| Tabelas de saque | 158 | |
| Regras de nascimento | 41 | a maioria desliga animais |
| Sons | 6 | 5 músicas e o alarme industrial |
| Scripts | 162 `.ts` | viram 161 `.js` (`globais.d.ts` não gera código) |
| Texturas PNG no RP | 11.144 | nem todas entram no pacote |
| Modelos / vestíveis | 224 / 140 | |
| Linhas de texto | 6.652 | iguais em pt_BR e en_US |
| Testes no servidor | 101 | |

---
## 7. Sistemas

**Como ler.** *Testes* são nomes de testes do servidor (`pouso:<nome>`); passar neles prova a lógica, não a aparência. *No jogo* diz o que o dono viu no celular **[CONVERSA]**. **Se não houver linha "No jogo", ninguém confirmou na tela: [NÃO VERIFICADO].** "Pronto" quer dizer: completo no código e sem defeito conhecido.

Quase todo número fica em `scripts/config.ts`; os dos mods grandes ficam no próprio arquivo da máquina ou em `tools/dados/conteudo/`.

### 7.0 Como tudo se liga

- `scripts/main.ts` registra os componentes de bloco no `startup` (mais de 130 chamadas, quase todas embrulhadas em `comPerfil`, que mede o custo) e depois chama cerca de 100 funções `registrarX()`.
- **Padrão das máquinas:** baú em cima = entrada, baú embaixo = saída, energia pelos cabos, um ciclo a cada 100 ticks (5 s). Ajudas em `scripts/util/maquina.ts` (`inv`, `contar`, `tirar`, `entregar`, `cabe`, `gastarCE`).
- **Dados de bloco:** `scripts/util/dados.ts` (`ler`, `gravar`, `esquecer`, `lerGrande`, `gravarGrande`).
- **Quebra e explosão:** use `quebrado(fn)` de `scripts/util/explosao.ts`, nunca só `playerBreakBlock`.
- **Toque:** use `toqueNovo` de `scripts/util/toque.ts`. **Avisos:** use `aviso()` de `scripts/jogador/hud.ts`.
- **Outras ajudas:** `scripts/util/inventario.ts` (dar e gastar itens), `itens.ts` (item em JSON), `jogadores.ts` (o que cada um segura e veste), `menus.ts` (um menu por vez), `efeitos.ts` (partículas), `erros.ts`.
- **Comandos** (`scripts/jogador/comandos.ts`): `/cl:diagnostico`, `/cl:cidade`, `/cl:templo`, `/cl:piramide` e `/cl:destrocos` não pedem trapaças; `/cl:vitrine` pede.
- **`/scriptevent`** de uso normal: `cl:musica`, `cl:capsula`, `cl:tempestade`, `cl:tempestade_fim`. Os `cl:teste_*` existem só para o servidor de testes.
- **Mob criado pelo add-on:** use `nascerDoAddon` de `scripts/util/nascer.ts` (marca `cl:do_addon`), senão a regra do dia o remove.

### 7.1 Começo e nave

**Avião caído e começo**
- O que faz: o avião aparece com o primeiro jogador; baú de suprimentos e Painel da Nave na cabine; todos recebem o Diário.
- Arquivos: `scripts/mundo/nave.ts` (`garantirNave`), `scripts/jogador/boas_vindas.ts`, `tools/gerar-aviao.mjs`, `tools/dados/nave/aviao.json`.
- Números: 95×18×59 blocos, em 2 pedaços; baú em (64,3,34) e painel em (77,3,32). Suprimentos: 6 águas boas, 6 pães, 8 tochas, 4 terras, 2 mudas de carvalho, 4 linhas, 8 gravetos, 4 tigelas, 4 farinhas de osso.
- Dados: `nave_colocada`, `nave_chunk`, `nave_local`, `boas_vindas_vista`, `diario_recebido`.
- Liga com: relevo (deixa 5 chunks livres), reparo, Bússola do Avião.
- Estado: pronto. Testes: `aviao`. No jogo: visto em prints.

**Conserto da nave**
- O que faz: o Painel da Nave mostra 4 sistemas; "Instalar" gasta as peças da mochila. Vale para o mundo todo.
- Arquivos: `scripts/mundo/reparo.ts` (`consertados`), `SISTEMAS_NAVE` em `scripts/config.ts:1270`.
- Números: casco = 12 Placas de Casco + 8 vidros; computador = 1 Computador de Bordo; combustível = 8 Células de Combustível; motor = 1 Motor da Nave.
- Dados: `reparos`, `nucleo_salto`.
- Liga com: Montadora (peças), Faraó (coração do motor), Lua (Núcleo de Salto).
- Estado: pronto. Sem teste automático (é menu).

**Montadora**
- O que faz: fabrica as peças da nave com energia. É a ligação entre a linha de máquinas e o final.
- Arquivos: `scripts/blocos/montadora.ts` (`receitasDaMontadora`), `MONTADORA` em `scripts/config.ts:1245`.

| Peça | Energia | Ingredientes |
|---|---|---|
| Placa de Casco | 2 E | 3 ferros, 2 cobres |
| Circuito | 2 E | 2 redstones, 1 ouro, 1 cobre |
| Célula de Combustível | 3 E | 4 carvões, 1 Água Boa, 1 ferro |
| Computador de Bordo | 12 E | 6 circuitos, 1 diamante, 4 vidros, 4 ouros |
| Motor da Nave | 15 E | 1 Coração do Faraó, 4 blocos de ferro, 4 circuitos, 1 bateria |

- Dados: state `cl:progresso` (gasta 1 E por ciclo de 5 s).
- Estado: pronto. Sem teste próprio.

**Decolagem e final**
- O que faz: botão "Decolar" só com os 4 sistemas **e** o Núcleo de Salto. Contagem, subida com câmera livre, 12 telas de créditos, uma Sacola Lendária por jogador e modo infinito (o mundo continua).
- Arquivos: `scripts/mundo/decolagem.ts` (`decolar`, `confirmarDecolagem`).
- Números: contagem de 5 s, subida de 160 ticks.
- Dados: `final` (dia em que decolou). Mundo que já tinha decolado antes da 1.6.1 não precisa do Núcleo.
- Estado: pronto, mas a cena **nunca foi vista no celular [NÃO VERIFICADO]**.

### 7.2 Mundo

**Relevo do mundo plano**
- O que faz: decora cada chunk uma vez: dunas, mármore, calcário, petróleo, cactos, arbustos secos, morros, mesas, rochas e estruturas.
- **O jogo não roda features em mundo plano** (provado na 26.30.5 e na 26.71.1). Desde a 1.64.0, `natural.ts` põe por script o que só elas punham: veios de corindo (9 cores), jaspe e xisto, a horta árida e três plantas
  selvagens, as 20 ilhas e os 4 geodos de slime (`NATURAL_PLANO` em `scripts/config.ts`). O que no mod é do Nether ou do End fica no deserto. Antes, uns 720 itens não tinham como ser feitos no mapa pronto.
- Arquivos: `scripts/mundo/relevo.ts` (`registrarRelevo`), `dunas.ts` (`alturaDuna`), `minerios.ts` (`porMinerios`, `porVeios`), `natural.ts` (`naturaisDoChunk`, `porNaturais`), `tipo.ts`.
- **Conteúdo novo que nasce no mundo precisa dos dois lados:** a feature (mundo infinito) e `natural.ts` ou a peneira (mapa pronto).
- Mundo do pacote (`tools/gerar-mundo.mjs`): plano, rocha-mãe 1, arenito 103, areia 5 (topo no y=44), sem trapaças, dificuldade normal.
- Números: raio de 12 chunks, 3 chunks a cada 10 ticks. Chances por chunk: morro 0,06, mesa 0,04, rochas 0,1, cacto 0,35.
- Dados: `semente_relevo`, `tipo_mundo`. A marca de chunk pronto é um bloco de ardósia reforçada no y=−63: **não mude**, senão o relevo é refeito por cima das construções.
- Estado: pronto. Testes: `vanilla`, `petroleo`, `perfil_relevo`, `natural`, `relevo_plano` (100 chunks de verdade). No jogo: visto em prints, menos as ilhas e os geodos no deserto **[NÃO VERIFICADO]**.

**Mundo normal (infinito)**
- O que faz: se o jogador puser os packs num mundo comum, vale a geração do Minecraft com deserto e estruturas por features. O mundo que vem no `.mcaddon` é **plano**.
- Arquivos: `scripts/mundo/nativo.ts`, `tools/gerar-geracao.py`, `BP/features`, `BP/feature_rules`, `BP/biomes`.
- Estado: parcial por escolha: foi o padrão só na 1.15.0 e o dono voltou ao plano na 1.15.1. Testes: `nativo`, `piramide_normal`.

**Estruturas do deserto**

| Estrutura | Arquivo | Números | Testes |
|---|---|---|---|
| Cidade abandonada | `scripts/mundo/cidade.ts` | uma por célula de 40 chunks, 7×7 chunks, prédios de 2 a 9 andares | não tem |
| Masmorra | `scripts/mundo/masmorra.ts` | 4% por chunk; 35% fundas; metade das comuns tem poço. As fundas têm Orquídea Vermelha, Caixa de Monstros e às vezes gerador de Esqueleto Wither (1.64.0) | `bau_saque`, `spawner`, `natural` |
| Templo soterrado e destroços | `scripts/mundo/raras.ts` | um de cada por célula de 242 chunks | `nativo` |
| Pirâmide do YUNG's | `scripts/mundo/templo_yung.ts` | uma por célula de 300 chunks | `yung`, `piramide_normal` |
| Masmorra dos Esqueletos | `scripts/mundo/masmorra_yung.ts` | uma por 46×46 chunks, y −50 a −30, 3 variantes. Desde a 1.64.0 também no mapa pronto, só onde o subsolo está intacto | `masmorra_yung`, `relevo_plano` |

- Geradores de monstros: `scripts/util/spawner.ts` (do jogo) e `scripts/blocos/gerador_monstros.ts` (bloco antigo do add-on, ainda registrado).
- Lugares achados contam para missões por `scripts/mundo/pontos.ts` (`registrarPonto`).
- Dados: `pontos`, `visitados`, `alturas_cidades`, `piramides_postas`, `cl:masmorra_yung:*`, `cl:viu_masmorra_yung:*`.
- Comandos sem trapaça: `/cl:cidade`, `/cl:templo`, `/cl:piramide`, `/cl:destrocos`.
- Estado: pronto.

**Noite, horda e regra do dia**
- O que faz: reforço de monstros à noite; a cada 10 noites vem a horda; de dia nada hostil fica na superfície (os da noite se enterram na areia, mesmo atacando).
- Arquivos: `scripts/mundo/horda_noturna.ts`, `HORDA` em `scripts/config.ts:154`.
- Números: 2 monstros por jogador a cada 10 s, limite de 25 por perto, a 12–28 blocos. Ondas às 14000, 17000 e 20000, com 8 + 1 por dia (até 30). De dia confere a cada 5 s, até 8 blocos abaixo da superfície.
- Dados: `onda_feita`. Tag `cl:do_addon` isenta o mob.
- Estado: pronto. Testes: `dia`. **[DIVERGÊNCIA]** `README.md:1649` ainda diz que monstros ao sol pegam fogo: desde a 1.3.7 eles se enterram.

**Tempestade de areia, redemoinhos e meteoros**
- Tempestade: `scripts/mundo/tempestade.ts` (`comecarTempestade`, `tempestadeRestante`). Chance de 1/45 por minuto, dura 15 min, pausa mínima de 15 min, sede ×1,5, ar piora, névoa pelo comando `/fog`. Dados: `tempestade_ate`, `tempestade_fim`. Chamar: `/scriptevent cl:tempestade`. No jogo: vista em prints.
- Redemoinho: `scripts/mundo/redemoinho.ts`. Joga para o alto quem chega a 3 blocos. Teste `redemoinho`.
- Meteoro, Bússola do Avião e Saco de Dormir: `scripts/mundo/extras.ts`. Meteoro: 1 chance em 40 por minuto, a 40–90 blocos; traz as prensas do AE2. Saco: 16 usos, só sem monstro a 12 blocos e fora da horda. Teste `saco`.
- Estado: pronto.

**Cápsulas de carga**
- O que faz: a cada 10 dias, numa hora sorteada (pode ser de noite), cai uma cápsula com água, comida e animais. É a fonte de vaca, ovelha, galinha, porco e coelho (1.64.0: a pele e a carne dele não tinham de onde vir): animais não nascem no deserto (`BP/spawn_rules`).
- Arquivos: `scripts/mundo/capsulas.ts` (`derrubarCapsula`), `CAPSULA` em `scripts/config.ts:937`.
- Dados: `capsula_dia`, `capsula_proxima`, `capsulas`. Chamar: `/scriptevent cl:capsula`.
- Estado: pronto. Sem teste automático.

**Sem Nether:** `scripts/mundo/nether.ts` impede o portal. Teste `nether`. Pronto.

**Diagnóstico:** `/cl:diagnostico` (`scripts/mundo/diagnostico.ts`, `scripts/util/perfil.ts`) mostra biomas, versão e quanto tempo de script cada sistema gastou no último minuto. É a primeira ferramenta para reclamação de lentidão. Testes: `perfil`, `perfil_relevo`.

### 7.3 Sobrevivência

**Sede, temperatura e ar (EnviroMine)**
- O que faz: a cada 1,5 s calcula calor, água e ar de cada jogador no Sobrevivência.
- Arquivos: `scripts/jogador/ambiente.ts` (o cálculo), `sede.ts` (`lerSede`, `mudarSede`), `temperatura.ts`, `aguas.ts` (`beberDireto`), `caldeirao.ts`, `hud.ts` (painel).
- Números: água 0–100, perde 0,03 por ciclo (mais no sol e correndo), fraqueza abaixo de 10, 4 de dano em zero. Dia 50 °C, sombra −14, noite ÷ 9; insolação em 39/41/43 °C, hipotermia em 35/32/30 °C. Máscara com 1.000 de carga, filtro +500, Camel Pack 100.
- Dados: `hidratacao`, `corpo`, `ar`, `desidrata`, `congelamento` (e os antigos `sede` e `temperatura`, migrados).
- Qualidades de água: excelente > boa > suja > muito suja > imprópria (salgada, que desidrata).
- Estado: pronto. Testes: `caldeirao`, `danos` (o resto não tem teste). No jogo: o painel aparece nos prints.

**Fome e variedade (Hunger Overhaul)**
- Arquivos: `scripts/jogador/fome.ts`, `variedade.ts`; `FOME` em `scripts/config.ts:1509`.
- O que faz: comida crua vale pouco; regeneração própria só com fome ≥ 7; "Bem Alimentado"; repetir comida rende 75%, 50% e 25%.
- Dados: `bem_alimentado`, `regra_regen`, `cl:provadas`, `cl:refeicoes`.
- Estado: pronto. Sem teste próprio.

**Ferramentas do Minecraft são ruins de propósito**
- `scripts/jogador/ferramentas_vanilla.ts`: gastam 8 vezes mais, dão Cansaço e Fraqueza. É a regra que empurra para o Tinkers. Teste `vanilla`. Pronto.

**Interface do jogador**
- Painel fixo e avisos: `scripts/jogador/hud.ts` (uma escrita na barra de ação por segundo).
- "O que estou olhando": `scripts/jogador/olhar.ts`. Organizador e reposição da mão: `organizador.ts`. Opções: `opcoes.ts` (`olhar_desligado`, `reabastecer_desligado`).
- Música: `scripts/jogador/musica.ts`, 5 faixas por momento, pausa de 1 a 3 min; desliga com `/scriptevent cl:musica` (`cl:musica_off`). O dono ouviu as faixas **[CONVERSA]**.
- Estado: pronto.

**OpenBlocks:** `scripts/jogador/openblocks.ts`. Asa-Delta, Elevador (até 20 blocos) e Túmulo ao morrer (`cl:tumulo:*`). Testes: `elevador`, `tumulo`, `jetpack_tocha_tumulo`. Pronto.

### 7.4 Diário, missões e Catálogo

**Missões**
- Arquivos: `scripts/missoes/lista.ts` (as 432 missões), `progresso.ts` (`conferir`, `concluir`, `contar`, `entregar`), `diario.ts` (telas), `entrega.ts` (Caixa de Entrega), `sacolas.ts` (recompensas).
- Regra: a missão exige as de `requer`; sem `requer`, exige a anterior do capítulo; a primeira do capítulo exige o `requer` do capítulo. **`requer` é sempre id de missão, nunca de capítulo:** da 0.22.0 à 1.63.3, 37 dos 49 capítulos citavam outro capítulo e nunca abriam (só 111 das 432 missões eram alcançáveis). Corrigido na 1.64.0: cada um abre com uma missão do começo do capítulo que citava. `tools/validar.mjs` prova que as 432 abrem; teste no servidor: `missoes`.
- Textos: `cl.missao.<id>.titulo` e `.desc`, `cl.capitulo.<id>.nome` e `.desc` nos dois `.lang`.
- Dados: `missoes` (JSON versão 2: `f` feitas, `pl` puladas, `c` contadores, `d` dia de abertura, `e` recompensa por escolher), `historia_lida`.
- Tela: `RP/ui/server_form.json` (frágil; leia a seção 13 antes de mexer).
- Estado: pronto. No jogo: visto em prints. A correção da 1.63.1 (botão Opções dentro do painel e resumo de volta) **ainda não foi vista no celular [NÃO VERIFICADO]**.

**Catálogo de receitas (JEI)**
- Arquivos: `scripts/catalogo/catalogo.ts` (`abrirCatalogo`, `registrarNoCatalogo`), `faltantes.ts`, `gerado.ts`.
- Máquina nova precisa chamar `registrarNoCatalogo` com as receitas.
- Estado: pronto. Nomes e ícones corrigidos na 1.63.2/1.63.3 **[NÃO VERIFICADO]** no celular.

### 7.5 Base: Ex Nihilo, comida e plantação

| Mecânica | Arquivos | Números | Dados | Testes |
|---|---|---|---|---|
| Peneira e malhas | `scripts/blocos/peneira.ts`, `PENEIRA` e `PENEIRA_SORTEIO` em `config.ts`, `tools/importar-ens.py` | 14 toques por bloco; ferro 1/5, ouro 1/32, cobre/estanho/alumínio 1/18, ósmio/zinco 1/24; a malha muda a tabela (o Catálogo mostra as duas). Aceita também Cascalho do Nether e Pedra do End. Quebrada, devolve a malha | `cl:malha:*` | `ens`, `peneira_malhas` |
| Martelos, cajado e seda | `scripts/blocos/nihilo.ts` | bicho-da-seda 1/100 por folha, infestada 1/15 | não tem | não tem; a seda foi vista no jogo |
| Barril | `scripts/blocos/barril.ts` | composto em 1.000 ticks | chave por bloco | não tem |
| Cadinho | `scripts/blocos/cadinho.ts` | 10.000 mB; calor vem do bloco de baixo | chave por bloco | não tem |
| Condensadores | `scripts/blocos/condensador.ts` | 1 balde/30 s; o Avançado, 10 s | state `cl:cheio` | não tem |
| Compostor | `scripts/blocos/compostor.ts` | 8 pontos, 20 s = 1 terra | state | não tem |
| Estufa | `scripts/blocos/estufa.ts` | área 9×9, 50% por ciclo de 10 s, terra sempre molhada | não tem | não tem |
| Plantações e hortas (HarvestCraft 2) | `scripts/blocos/plantacao.ts`, `scripts/harvest/hc2.ts`, `tamareira.ts` | 4× mais devagar que o jogo, 0,5 fora do bioma certo | state `cl:estagio` | `hc2` |
| Farmer's Delight 1.3 | `scripts/maquinas/farmers.ts`, `farmers_novo.ts` | panela com até 6 ingredientes | `cl:panela:*`, `cl:tabua:*`, `cl:fogao:*`, `cl:composto:*`, `cl:porcoes:*`, `cl:nutricao_ate`, `cl:conforto_ate` | `farmers`, `farmers2` |
| Varal | `scripts/tinkers/varal.ts` | 4 ganchos, 5 min | `cl:varal:*` | `varal` |

Estado de todos: pronto. O tempo real de crescimento nunca foi medido em jogo longo **[NÃO VERIFICADO]**.

### 7.6 Energia

- **Unidade:** a tela mostra RF. Por dentro, 1 E = 4.000 RF e 1 cE = 40 RF. Conversões: 2,5 J do Mekanism = 1 RF; 1 MJ do BuildCraft = 10 RF.
- **Rede:** `scripts/util/rede.ts` (`gerar`, `consumir`, `energiaDaRede`). Não guarda estado: cada máquina procura em até 64 blocos de cabo por ciclo. A bateria guarda no state `cl:carga` (0–15); as células guardam em `cl:celula:*`.
- **Geradores básicos** (`scripts/blocos/energia.ts`): Solar 1 E/5 s, a Carvão 2 E/5 s, Moinho 1 a 3 E/5 s conforme a altura. Bateria: 15 E.
- **Célula que guarda a carga e Tesseract:** `scripts/maquinas/energia_extra.ts` (`cl:tesseract:*`, `cl:tesseratos`).
- **Cabos:** os braços ligam em qualquer bloco de energia (states `cl:n`, `cl:s`, `cl:l`, `cl:o`, `cl:cima`, `cl:baixo`). Leste e oeste estavam trocados até a 1.62.2.
- Estado: pronto. Testes: `celula`, `cabos`, `torre`. No jogo: painéis solares vistos em prints.

### 7.7 Tinkers' Construct 3 e Iguana Tweaks

- O que faz: peças, ferramentas montadas com nível e XP, modificadores, traços por material, fundição, armaduras, slimes.
- Arquivos: `scripts/tinkers/mesas.ts` (menus), `ferramenta.ts` (`criarFerramenta`, `recalcular`, `consertar`), `tracos.ts`, `fundicao.ts`, `armas.ts`, `slime.ts`, `extras_tc.ts`; `telas_tc.ts` só limpa restos da 1.56/1.57.
- Números: `TINKERS` (`config.ts:458`): durabilidade ×0,5, XP 100 ×1,35 por nível, até nível 6, 1 espaço de modificador no início e +1 nos níveis 2, 4 e 6; conserto de 25% por item. `FUNDICAO` (`config.ts:559`): até 4 camadas, 2.592 mB por camada, lingote 144 mB, tanque 4.000 mB, 10 mB de lava por item. Aço = 144 mB de ferro + 1 carvão; bronze = 3 cobre + 1 estanho.
- Dados no item: `tc:dur`, `tc:max`, `tc:mods`, `tc:nivel`, `tc:xp`, `tc:hab`, `tc:lig`, `tc:cabo`, `tc:esp`, `tc:slime`, `tc:escudo`. No mundo: `cl:fundicoes`, `cl:tanque:*`, `cl:fusor:*`, `cl:ligador:*`, `cl:aquecedor:*`, `cl:bau_tc:*`.
- Estado: pronto. **As mesas usam menus com ícones, por decisão do dono (seção 12).**
- Testes: `tinkers3`, `tinkers3_completo`, `tinkers3_fundicao`, `tinkers3_slime`, `tinkers3_armas`, `tinkers3_fusor`, `tinkers3_extras`. No jogo: o dono usou os menus.

### 7.8 Mods de máquina

| Mod | Arquivos em `scripts/maquinas/` | O que tem | Dados principais | Testes |
|---|---|---|---|---|
| Thermal Expansion 11 | `thermal.ts`, `thermal11.ts` | pulverizador, fornalha, fundidora, serraria, precipitador, dínamos, insolador, pirolisador | `cl:dinamo:*`, `cl:th_*` | `th11`, `tela_maquina`, `maquina_espacos` |
| Mekanism 10.7 (minério ×2 a ×4) | `mekanism.ts`, `mekanism10.ts` | processamento, cilindros de gás | `cl:gas:*`, `cl:mk10_q:*` | `mekanism10` |
| Mekanism química (×5) | `mekanism_quimica.ts` | oxidador, dissolução, lavador, cristalizador, tanques | `cl:mkq:*`, `cl:mkt:*` | `mkq` |
| Mekanism melhorias | `mekanism_upgrades.ts` | fábricas, 4 níveis, melhorias de 0 a 8 | `cl:mk_upg:*`, `cl:mk_cred:*` | `mku` |
| Mekanism logística | `mekanism_utilidades.ts` | canos, tubos, transportadores, bomba, minerador digital, teletransportador, entrelaçador | `cl:mks:*`, `cl:mkm:*`, `cl:mk_qe`, `cl:mk_tps` | `mkl_caixa`, `mkl_cano`, `mkl_transportador`, `mkl_bomba`, `mkl_minerador`, `mkl_tp`, `mkl_qe` |
| Mekanism multiblocos | `mekanism_multiblocos.ts`, `mekanism_nuclear.ts` | tanque dinâmico, evaporação, indução, caldeira, fissão, turbina, fusão | `cl:mk_mb`, `cl:mkah:*` e irmãos | `mkm_tanque`, `mkm_fissao`, `mkm_turbina`, `mkm_inducao`, `mkm_caldeira`, `mkm_maquinas` |
| Mekanism radiação | `mekanism_radiacao.ts` | nível por chunk e dose por jogador; roupa Hazmat | `cl:mk_rad`, `cl:mk_dose` | `mkm_radiacao` |
| Mekanism equipamentos | `mekanism_equipamentos.ts`, `mekanism_robit.ts`, `mekanism_qio.ts` | Meka-Tool, MekaSuit, Robit, QIO | `cl:mk_qio:*`, `cl:mk_qio_arr`, `mk_*` no item | `mkp_meka`, `mkp_qio`, `mkp_robit` |
| Mekanism Generators, Tools, Additions | `mekanism_extra.ts`, `mekanism_additions.ts` | geradores, balão, TNT de obsidiana | `cl:queima:*`, `cl:resto:*` | `mekanism`, `additions` |
| Ender IO 9 | `enderio.ts`, `enderio9.ts`, `condutos.ts` | ligas, triturador SAG, almas, tanques, condutos | `cl:eio_*:*`, `cl:esfera:*`, `eio_on`, `alma` | `enderio`, `enderio9`, `additions` |
| Create 6 | `create.ts` | rotação e estresse, mó, prensa, misturador, trituradoras | `cl:rpm:*`, `cl:trabalho:*`, `cl:moinho16` | `create` |
| Immersive Engineering 12 | `immersive.ts`, `immersive12.ts` | forno de coque, alto-forno, moinho, prensa, refinaria, termelétrico | `cl:coque:*`, `cl:alto:*`, `cl:ie_*` | `immersive`, `ie12` |
| BuildCraft 8 | `buildcraft.ts`, `buildcraft8.ts` | petróleo, bomba, refinaria, pedreira, motores, enchedor | `cl:pedreira:*`, `cl:motor:*`, `cl:bc_*` | `refinaria`, `pedreira`, `petroleo`, `bc8` |
| PneumaticCraft 8 | `pneumatic.ts` | pressão, câmara, compressores | `cl:comp:*`, `cl:valv:*`, `cl:camaras` | `pnc` |
| Powah! | `powah.ts` | 7 níveis de geradores, células e cabos, orbe, reator | `cl:pw_*:*`, `cl:pw_ender` | `powah`, `powah_reator` |
| Extreme Reactors 2.4 | `reator.ts`, `turbina.ts` | reator de 3 a 7 de lado, turbina de 3 a 9 | `cl:reatores`, `cl:reator:*`, `cl:turbina:*` | `turbina` (o reator não tem teste próprio) |
| MineFactory Reloaded | `mfr.ts` | plantar, colher, adubar, ordenhar, triturar, esteira | `cl:mfr:*` | não tem |
| Sync | `sync.ts` | corpos reserva (600 cE cada), sem vidas | `cl:corpos`, `cl:corpo:<id>`, `cl:corpos_n:*`, `cl:construtor:*` | não tem |
| Chisel, BiblioCraft, ChickenChunks | `decoracao.ts` | cinzéis, estante, prateleira, expositor, âncora de chunk | `cl:guarda:*`, `cl:cabide:*`, `cl:ch_alvo:*`, `cl:ancoras` | `cinzel`, `ch18`, `estante`, `lampada` |
| AutoPackager | `empacotador.ts` | junta 9 lingotes em bloco etc., 25 cE | não tem | `ferro_comprimido` (parte) |

- Estado de todos: pronto. No jogo: fila de máquinas vista em prints (`/cl:vitrine 2` e `3`); o uso de cada uma, **[NÃO VERIFICADO]**.
- **Telas:** `espacos.ts` (tela de espaços com entidade invisível `cl:maquina_tela`), `tela.ts` (tela de texto antiga, agachado + tocar), `fora_tela.ts` (blocos sem tela). Entrada: slots 0–2, 9–11, 18–20. Saída: 5–7, 14–16, 23–25. Bater de mão vazia esconde a entidade por 3 s, para poder quebrar a máquina.

### 7.9 Armazenamento

| Mecânica | Arquivos | Números | Dados | Testes |
|---|---|---|---|---|
| Terminal (rede de baús) | `scripts/blocos/terminal.ts` | até 48 baús e 160 blocos, 1 E por abertura, 40 itens por página | não guarda | não tem |
| AE1 e ExtraCells | `scripts/armazenamento/ae.ts`, `virtual.ts` | células 1k a 64k, 63 tipos, alcance sem fio 32 | conteúdo no item (`me`), `cl:pontos_acesso` | não tem |
| Fabricação automática | `scripts/armazenamento/autocraft.ts` | 9 padrões por Montador Molecular | `cl:padroes:*` | não tem |
| AE2 (Inscritor, Carregador) | `scripts/armazenamento/ae2.ts` | prensas vêm dos meteoros | state | `ae2` |
| JABBA | `scripts/armazenamento/jabba.ts` | 1 tipo, 64 pilhas | `cl:jabba:*` | não tem |
| Iron Chests | `scripts/utilidades/baus_grandes.ts` | 45 a 108 espaços, em páginas de 27 | entidade `cl:bau_grande` | `armazenamento` |
| Storage Drawers | `scripts/utilidades/gavetas.ts` | 32 pilhas (1×1), 16×2, 8×4 | `cl:gaveta:*`, `cl:guarda:<código>` | `armazenamento`, `explosao` |

Estado: pronto.

### 7.10 Utilidades

| Mecânica | Arquivos em `scripts/utilidades/` | Dados | Testes |
|---|---|---|---|
| Mochila (6 níveis) e melhorias | `mochila.ts`, `mochila_niveis.ts`, `melhorias_mochila.ts` | item: `cl:conteudo`, `cl:bolsa`; entidade: `cl:mochila_tipo`, `cl:pag`, `cl:paginas`, `cl:dono` | `mochila`, `mochila_sb`, `mochila_niveis`, `mochila_fornalha` |
| Robô Minerador (CC: Tweaked) | `robo.ts`, `cctweaked.ts` | entidade: `cl:comb`, `cl:prog`, `cl:dono`, `cl:av`, `cl:ferr`; `cl:monitor:*`, `cl:som:*` | `robo`, `cct` |
| Waystones | `waystones.ts` | `cl:pedras_caminho`, `cl:pedras_partilha`, `cl:pedras_ativas`, `cl:ultima_pedra`, `cl:placa_dobra:*` | `waystone`, `waystones2` |
| Artefatos (46) | `artefatos.ts` | `cl:artefatos`, `cl:artefatos_vistos` | `artefatos` |
| Jetpacks | `jetpacks.ts` | `eio_rf` no item | `jetpack_tocha_tumulo` |
| Aeronaves (biplano, dirigível, girocóptero, quadricóptero) | `aeronaves.ts` | entidade: `cl:caldeira` | `immersive` |
| Extra Utilities 1 e 2 | `extrautils.ts`, `xu2.ts` | `cl:laco`, `cl:bicho` no item | `extrautils`, `xu2` |
| Quark 4 | `quark.ts`, `quark4.ts` | `cl:cocho:*`, tag `cl:caixa_monstros` | `farmers`, `quark4` |
| TorchMaster | `tochas.ts` | `cl:megatochas`, `cl:lanterna:*` | `jetpack_tocha_tumulo` |

Estado: pronto. **[NÃO VERIFICADO]** dirigir aeronaves e voar de jetpack no celular (o jogador simulado não monta).

### 7.11 Lua (Galacticraft 5)

- **Dimensão** `cl:lua`: `scripts/galacticraft/lua.ts` (`registrarDimensaoLua`, `alturaTerreno`, `pedirArea`). O terreno é feito por script, um chunk por vez. Chunk pronto = rocha-mãe em (x0, 0, z0). Testes: `lua`, `lua_voo`.
- **Foguete:** `foguete.ts`. Tanque de 1.000 mB; sair da Terra gasta tudo, sair da Lua gasta 70%. Fica de pé só no meio da plataforma 3×3. Se o jogo fechar na viagem, o foguete volta ao inventário (`cl:viagem`, com o combustível que ainda tinha). Desde a 1.64.0, o foguete em viagem leva a marca `cl:viajante` (o id de quem viaja; `emUso` em `maquinas.ts`): ninguém mais o lança, recolhe ou abastece, e o que sobra de uma viagem interrompida some. Se o destino não carregar em 60 s, a viagem é desfeita e o foguete volta com o tanque de antes. Testes: `compressor`, `viagem`, `foguete_regras`.
- **Oxigênio:** `oxigenio.ts`. Tanques de 900, 1.800 e 2.700; gasta 1 a cada 9 ticks; precisa de máscara, equipamento e tanque; sem ar, 2 de dano a cada 100 ticks. Gravidade é imitada com Super Pulo III e Queda Lenta.
- **Máquinas:** `maquinas.ts` (Compressor, Fabricador de Circuitos, Bancada da NASA, Carregador de Combustível, Coletor, Compressor e Distribuidor de Oxigênio). `PECAS_FOGUETE` está em `scripts/galacticraft/maquinas.ts`. Dados: `cl:queima:*`, `cl:o2:*`, `cl:comb:*`, `cl:raio:*`.
- **Base lunar e chefe:** `base.ts` (`lerBase`). Fica a 160–240 blocos do primeiro pouso; a Bússola do Avião aponta. Masmorra em y=26; o Esqueleto Evoluído Gigante (150 de vida) solta a chave; o Baú do Tesouro dá o **Núcleo de Salto**. Dados: `cl:base_lua`, `cl:masmorra_lua:*`, `cl:viu_base`. Testes: `base`, `base_regras`.
  - Desde a 1.64.0: o Baú do Tesouro é **inquebrável** (no mod a dureza é 100.000). Na Base da história ele volta, fechado, enquanto o Núcleo não saiu (`nucleo: true` em `cl:base_lua`). Núcleo e chave não somem no chão. Chave perdida: outra aparece ao entrar na sala do chefe vencido (no mod o próprio chefe volta depois de 15 minutos). O dono de cada chefe é a masmorra mais perto dele. No Pacífico o jogo recusa o chefe: a sala avisa.
- **Vila e ruínas:** `vila.ts`. Vila por 34×34 chunks (até 10 aldeões), ruína por 32×32. Trocas em `BP/trading/`. Dados: `cl:sitio_lua:*` (`e`: 0 nada, 1 feito, 2 cancelado, 3 em obra), `cl:viu_*`. Teste: `lua_vila`.
- **Monstros:** o que o jogo faz nascer em `cl:lua` vira o evoluído (`lua.ts`). O jogo **não conta** no limite dele monstro posto por script: por isso o limite próprio de 10 evoluídos num raio de 72 blocos (`LOTACAO`). Sem ele, eram 200 vivos em 3 minutos. Testes: `lua_monstros`.
- **Chegar a um lugar** (base, vila, ruína) conta para a missão a cada entrada (`util/entradas.ts`); `cl:viu_*` só cuida do aviso da primeira vez.
- Estado: pronto. No jogo: vila, monstros, chefe e céu vistos pela vitrine; o céu perto do horizonte (corrigido na 1.63.3) **ainda não [NÃO VERIFICADO]**. A viagem normal, jogando do zero, também **[NÃO VERIFICADO]**.

### 7.12 Criaturas

| Criatura | ID | Vida / dano | Onde |
|---|---|---|---|
| Múmia | `cl:mumia` | 30 / 4 | noite, masmorras, Faraó |
| Golem de Areia | `cl:golem_areia` | 60 / 8 | tempestade (12% a cada 2 s, até 2 por perto) |
| **Faraó Amaldiçoado** | `cl:farao` | 300 / 10 | Ídolo Amaldiçoado tocado à noite |
| Evoluídos (zumbi, esqueleto, creeper, aranha, bruxa, enderman) | `cl:*_evoluido`, `cl:*_evoluida` | 30/3, 25, 25, 22/2, 26, 40/7 | Lua |
| **Esqueleto Evoluído Gigante** | `cl:esqueleto_chefe` | 150 | masmorra da Lua |
| Aldeão Lunar | `cl:aldeao_lunar` | 20 | vila lunar |
| Filhotes do Mekanism | `cl:creeper_bebe`, `cl:enderman_bebe`, `cl:esqueleto_bebe`, `cl:esqueleto_errante_bebe` | 20 (enderman 40/7) | às vezes no lugar do monstro adulto (`mekanism_additions.ts`) |
| Slimes do Tinkers | `cl:slime_ceu`, `cl:slime_ender`, `cl:terracubo` | por tamanho | ilhas de slime |
| Escorpião do Deserto | `cl:escorpiao` | 16 / 3 | **fora do jogo desde a 1.1.0**: a entidade só existe para não quebrar mundos antigos |

- Faraó: `scripts/mundo/farao.ts`, `FARAO` em `config.ts:1228`. Chama 3 servos a cada 12 s (até 8), rajada de 5 de dano a cada 7 s em raio 7, tempestade abaixo de 50% de vida. Solta o Coração do Faraó. Sem teste automático; visto parado na vitrine; a luta **[NÃO VERIFICADO]** na versão atual.
- Golem e escorpião: `scripts/mundo/monstros.ts`.
- **Entidades que não são bichos** (não apague, há mundos com elas): `maquina_tela`, `bau_grande`, `mochila`, `texto_monitor`, `assento`, `ceu_lua`, `balao`, `pas_moinho`, `roda_agua_giro`, `tnt_obsidiana_acesa`, `foguete`, `robit`, `robo_minerador`, as aeronaves `biplano`, `dirigivel`, `girocoptero` e `quadricoptero`, o `picarango_voando` e os projéteis `bola_brilhante_proj`, `dardo_proj`, `efln_proj`, `machado_arremesso_proj` e `shuriken_proj`. As `mesa_tc_bigorna`, `mesa_tc_estacao` e `mesa_tc_pecas` são restos da 1.56/1.57: só existem para serem limpas.
- **[DIVERGÊNCIA]** O comentário no alto de `monstros.ts` diz que múmia e escorpião nascem à noite. O próprio arquivo remove o escorpião.

### 7.13 Vitrine (cenas para prints)

- `/cl:vitrine [0-8]` (`scripts/jogador/vitrine.ts`): 1 avião, 2 máquinas, 3 base, 4 Lua, 5 Faraó, 6 chefe da Lua, 7 monstros da Lua, 8 slimes e filhotes, 0 modo foto. Precisa de trapaças. Use num mundo só para isso: ela constrói no lugar.
- Dados: `cl:vitrine_ancora`, `cl:vitrine_cena`, tag `cl:da_vitrine`. Os creepers param com o evento `cl:parar`.
- Testes: `vitrine`, `vitrine3`, `vitrine_creeper`. No jogo: usada nos prints. As cenas 7 e 8 com a correção do creeper ainda não foram revistas.

### 7.14 Menu do jogo

- `RP_menu/` (panorama, logo e dicas), `tools/gerar-panorama.mjs`, `tools/gerar-dicas.mjs`. Tela de carregamento: `RP/ui/progress_screen.json`. Pronto.

---

## 8. Progressão: do avião à Lua e ao fim

Confirmado nas receitas de `BP/recipes`, em `scripts/config.ts` e em `scripts/mundo/reparo.ts`. O caminho é livre: isto é a ordem mais curta que destrava tudo.

| Etapa | O que fazer | O que destrava | Capítulo |
|---|---|---|---|
| 1. A Queda | Pegar os suprimentos do baú do avião, plantar as 2 mudas na terra, beber a Água Boa | madeira | `chegada` |
| 2. Peneira | 4 gravetos, 1 linha e 2 tábuas. Linha vem do bicho-da-seda (cajado nas folhas) | pedregulho, cobre, ferro, sementes | `chegada`, `nihilo` |
| 3. Terra e cascalho | Compostor ou Barril (restos viram terra); martelo (pedra → cascalho → areia → poeira) | mais minério e plantação | `nihilo` |
| 4. Água própria | **Condensador**: 4 ferros, 1 vidro, 1 balde, 3 pedras | água boa sem fim | `chegada`, `enviromine` |
| 5. Comida e abrigo | Fruta do cacto, plantações, Varal, Estufa; primeira horda na 10ª noite | sobreviver | `farmers`, `harvestcraft` |
| 6. Ferramentas de verdade | Mesa de Moldes, Construtor de Peças e Estação de Ferramentas (padrão em branco + madeira) | minerar bem | `tinkers` |
| 7. Fundição | Tijolos refratários e controlador | moldes, bronze, **aço** | `fundicao` |
| 8. Energia | Gerador (5 ferros, fornalha, 2 cobres, redstone), cabos, Bateria, Painel Solar | todas as máquinas | `energia` |
| 9. Máquinas | Estrutura de Máquina (4 ferros, 4 vidros, 1 ouro) e depois Thermal, Mekanism, Ender IO etc. | minério dobrado, ligas | `thermal` e outros |
| 10. Montadora | 5 ferros, 1 pistão, 2 redstones, 1 bancada | Placa de Casco, Circuito, Célula de Combustível, Computador de Bordo | `nave` |
| 11. Faraó | 4 Faixas de Múmia (múmias), 4 ouros e arenito entalhado = Ídolo; tocar à noite e vencer | **Coração do Faraó** | `deserto` |
| 12. Motor da Nave | Montadora: coração + 4 blocos de ferro + 4 circuitos + 1 bateria (15 E) | os 4 sistemas consertados | `nave` |
| 13. Combustível de foguete | Bomba num bolsão de petróleo (y −24 a 8, 1 a cada ~30 chunks) e Refinaria | Balde de Combustível | `buildcraft` |
| 14. Peças do foguete | Compressor (placas), Fabricador (wafers), **Placa Reforçada** (3 aço + 3 alumínio + 3 bronze = 2), Bancada da NASA | Foguete: 1 bico, 8 placas reforçadas, 4 aletas, 1 motor | `galacticraft` |
| 15. Traje | Máscara, Equipamento e Tanque de Oxigênio cheios; levar combustível, plataforma e carregador para voltar | respirar na Lua | `galacticraft` |
| 16. Lua | Plataforma 3×3 (9 blocos), Carregador encostado, 1.000 mB, "Lançar" | queijo, safira, vila | `galacticraft` |
| 17. Base lunar | Seguir a Bússola do Avião, vencer o chefe, abrir o Baú do Tesouro com a chave | **Núcleo de Salto** | `galacticraft` |
| 18. Decolagem | Voltar, instalar o Núcleo no Painel da Nave e "Decolar" | créditos, Sacola Lendária e modo infinito | `final` |

**Obrigatórios sem outro caminho:** Coração do Faraó (só do Faraó) e Núcleo de Salto (só do Baú do Tesouro, sem receita). Por isso a Lua vem **antes** do final.

Duração total de uma partida do zero até o fim: **[NÃO SEI]**; ninguém jogou inteira na versão atual.

---

## 9. Dados salvos

**Regra de ouro:** nome de chave, ID de item/bloco/entidade e valores de state **nunca mudam nem somem**. Se o formato mudar, leia o antigo e migre (veja como `sede.ts` e `temperatura.ts` fazem).

**Guarda automática (1.64.0):** `tools/nomes-salvos.mjs` lê todos os nomes salvos do código e compara com `tools/dados/nomes_salvos.json`, com esta seção e com o retrato da versão publicada (`tools/dados/publicado.json`: IDs, states, UUIDs, pilhas e inventários da 1.60.5). O build **falha** se um nome sumir, mudar ou não estiver escrito aqui. Nome novo: `node tools/nomes-salvos.mjs --gravar` (só acrescenta) e uma linha nesta seção.

### 9.1 Dynamic properties do jogador

Todas levam o prefixo `cl:`. ⛔ = apagar ou renomear faz o jogador perder algo.

| Chave | Tipo | Dono (`scripts/`) | Padrão / nota |
|---|---|---|---|
| `boas_vindas_vista` | booleano | `jogador/boas_vindas.ts` | ausente |
| `diario_recebido` ⛔ | booleano | `missoes/diario.ts` | ausente; sem ela, ganha outro Diário |
| `historia_lida` | booleano | `missoes/diario.ts` | ausente |
| `missoes` ⛔ | JSON v2 | `missoes/progresso.ts` | vazio |
| `visitados` | JSON | `mundo/pontos.ts` | `[]` |
| `hidratacao` ⛔ | número 0–100 | `jogador/sede.ts` | 100 |
| `corpo` ⛔ | número em °C | `jogador/temperatura.ts` | 37 |
| `ar` | número 0–100 | `jogador/ambiente.ts` | 100 |
| `desidrata`, `congelamento` | número / `nivel:tempo` | `jogador/ambiente.ts` | 0 |
| `sede`, `temperatura` | número | antigos (até 0.18) | só lidos para migrar |
| `bem_alimentado` | tick | `jogador/fome.ts` | 0 |
| `provadas`, `refeicoes` | JSON | `jogador/variedade.ts` | `[]` |
| `nutricao_ate`, `conforto_ate` | tick | `maquinas/farmers.ts` | 0 |
| `olhar_desligado`, `reabastecer_desligado`, `musica_off` | booleano | `jogador/opcoes.ts`, `jogador/musica.ts` | desligado |
| `artefatos` ⛔, `artefatos_vistos` | JSON | `utilidades/artefatos.ts` | vazio; guarda os artefatos equipados |
| `pedras_ativas` ⛔, `ultima_pedra` | JSON / texto | `utilidades/waystones.ts` | vazio |
| `mk_dose` | número (Sv) | `maquinas/mekanism_radiacao.ts` | 0 |
| `viagem` ⛔ | número (mB) | `galacticraft/foguete.ts` | ausente; devolve o foguete se o jogo fechar |
| `viu_base`, `viu_<sítio>`, `viu_masmorra_yung:<n>` | booleano | `galacticraft/base.ts`, `galacticraft/vila.ts`, `mundo/masmorra_yung.ts` | ausente |
| `moinho16` | booleano | `maquinas/create.ts` | ausente (missão) |
| `decolou` | booleano | `mundo/decolagem.ts` | (1.64.0) já viu a decolagem até o fim e recebeu a missão e a Sacola Lendária |
| `vitrine_cena` | número | `jogador/vitrine.ts` | ausente |

### 9.2 Dynamic properties do mundo

| Chave | Tipo | Dono (`scripts/`) | Nota |
|---|---|---|---|
| `nave_colocada` ⛔, `nave_chunk` ⛔, `nave_local` ⛔ | booleano / `cx,cz` / JSON | `mundo/nave.ts` | sem ela, o avião é posto de novo |
| `nave_obra` | JSON `{x,y,z,t,s?}` | `mundo/nave.ts` | (1.64.0) só existe enquanto o avião está sendo montado: se o mundo fechar no meio, a montagem continua ao voltar (`s`: os suprimentos já foram dados) |
| `semente_relevo` ⛔ | número | `mundo/relevo.ts`, `util/aleatorio.ts` | muda tudo que é sorteado no mapa |
| `tipo_mundo` ⛔ | `plano` ou `normal` | `mundo/tipo.ts` | descoberto uma vez |
| `alturas_cidades`, `piramides_postas` ⛔, `pontos` | JSON | `mundo/cidade.ts`, `mundo/templo_yung.ts`, `mundo/pontos.ts` | |
| `reparos` ⛔, `nucleo_salto` ⛔, `final` ⛔ | lista / booleano / dia | `mundo/reparo.ts`, `mundo/decolagem.ts` | progresso do final |
| `tempestade_ate`, `tempestade_fim` | tempo absoluto | `mundo/tempestade.ts` | |
| `onda_feita` | `dia:k` | `mundo/horda_noturna.ts` | |
| `capsula_dia`, `capsula_proxima`, `capsulas` | número / JSON | `mundo/capsulas.ts` | `capsulas`: as 10 últimas, com `q` = jogadores que já acharam cada uma (1.64.0) |
| `regra_regen` | booleano | `jogador/fome.ts` | |
| `base_lua` ⛔, `masmorra_lua:*` ⛔, `sitio_lua:*` ⛔, `masmorra_yung:*` ⛔ | JSON | `galacticraft/base.ts`, `galacticraft/vila.ts`, `mundo/masmorra_yung.ts` | o que já foi construído |
| `corpos`, `corpo:<id>` ⛔, `corpos_n:<dono>`, `construtor:<pos>` | JSON | `maquinas/sync.ts` | inventários inteiros |
| `guarda:<código>` ⛔ | JSON | `util/item_guarda.ts` | conteúdo de baú grande ou gaveta que está em forma de item |
| `almas:<id>` ⛔ | JSON | `tinkers/ferramenta.ts` | (1.64.0) ferramentas Vinculadas à Alma de quem morreu e ainda não renasceu |
| `mk_qio:<freq>#i`, `#n`, `mk_qio_arr` ⛔ | JSON em pedaços | `maquinas/mekanism_qio.ts` | itens do QIO |
| `fundicoes`, `reatores`, `camaras`, `tesseratos`, `pontos_acesso`, `ancoras`, `megatochas`, `xu2_tochas`, `bc_marcos`, `pw_ender`, `mk_qe`, `mk_tps`, `mk_mb`, `mk_rad` | JSON | o arquivo de cada mod | índices de blocos (`xu2_tochas`: Tocha Magnum e Candelabro, `utilidades/xu2.ts`) |
| `pedras_caminho` ⛔, `pedras_partilha` ⛔ | JSON | `utilidades/waystones.ts` | |
| `vitrine_ancora`, `vitrine_y<n>` | `x,z` / número | `jogador/vitrine.ts` | onde fica a vitrine e a altura do chão de cada cena |

### 9.3 Dados por bloco ⛔

Chave `cl:<tipo>:<dimensão>:x,y,z`, por `scripts/util/dados.ts`. Textos grandes vão em pedaços de 10.000 letras (`#0`, `#1`... e `#n` com a quantidade); também lê os pedaços antigos de 30.000.

**Os dois mais delicados:** `drive` (Drive ME, até 10 células) e `baume` (Baú ME, 1 célula), em `armazenamento/ae.ts`. Cada um guarda a célula **com todos os itens dela** (`{id, itens}`): apagar ou renomear some com o armazenamento inteiro da rede.

| Dono (`scripts/`) | Tipos |
|---|---|
| `armazenamento/ae.ts` | **`drive`**, **`baume`** |
| `maquinas/immersive.ts` | `alto`, `coque`, `forno_centro`, `velas` |
| `maquinas/immersive12.ts` | `ie_cresce`, `ie_etanol`, `ie_oleo`, `ie_queima`, `ie_refino`, `ie_termo` |
| `tinkers/fundicao.ts` | `aquecedor`, `bacia`, `dreno`, `fundicao`, `fusor`, `ligador`, `mesa`, `tanque` (`mesa` e `bacia`: o molde e a peça pronta em cima delas) |
| `tinkers/extras_tc.ts` | `bau_tc` |
| `tinkers/varal.ts` | `varal` |
| `maquinas/buildcraft.ts` | `motor`, `pedreira` |
| `maquinas/buildcraft8.ts` | `bc_cavados`, `bc_obra`, `bc_prof`, `bc_queima` |
| `maquinas/decoracao.ts` | `cabide`, `ch_alvo`, `guarda` |
| `util/maquina.ts` | `ce` (troco de energia de cada máquina) |
| `util/rede.ts`, `maquinas/energia_extra.ts`, `maquinas/mekanism_quimica.ts`, `maquinas/mekanism_utilidades.ts` | `celula` (carga das células) |
| `maquinas/energia_extra.ts` | `tesseract` |
| `maquinas/pneumatic.ts` | `camara`, `comp`, `valv` |
| `maquinas/farmers.ts` | `fogao`, `panela`, `tabua` |
| `maquinas/farmers_novo.ts` | `cesto`, `composto`, `porcoes` |
| `utilidades/quark4.ts` | `cocho` |
| `galacticraft/maquinas.ts` | `comb`, `o2`, `raio`, `queima` |
| `maquinas/enderio.ts` | `esfera`, `queima`, `queima_t` |
| `maquinas/enderio9.ts` | `eio_cuba`, `eio_dreno`, `eio_fazenda`, `eio_gerador`, `eio_motor`, `eio_tanque`, `eio_xp` |
| `maquinas/mekanism.ts` | `gas` |
| `maquinas/mekanism_extra.ts` | `queima`, `resto` |
| `maquinas/mekanism10.ts` | `mk10_q` |
| `maquinas/mekanism_upgrades.ts` | `mk_cred`, `mk_upg` |
| `maquinas/mekanism_quimica.ts` | `mkq`, `mkt` |
| `maquinas/mekanism_nuclear.ts` | `mkah`, `mkal`, `mkbr`, `mkes`, `mkla`, `mklq`, `mklt`, `mkq` |
| `maquinas/mekanism_multiblocos.ts` | `mkr` |
| `maquinas/mekanism_qio.ts` | `mkqf`, `mkqfil` |
| `maquinas/mekanism_utilidades.ts` | `mk_qe`, `mk_tp`, `mkb`, `mkm`, `mkm_n`, `mkpl`, `mks` |
| `maquinas/mfr.ts` | `mfr` |
| `maquinas/powah.ts` | `pw_agua`, `pw_comb`, `pw_ender`, `pw_nucleo`, `pw_orbe`, `pw_reator`, `pw_vinculo` |
| `maquinas/reator.ts` | `reator` |
| `maquinas/turbina.ts` | `turbina`, `vapor` |
| `maquinas/create.ts` | `rpm`, `trabalho` |
| `maquinas/thermal.ts` | `dinamo` |
| `maquinas/thermal11.ts` | `th_creosoto`, `th_prog`, `th_rf` |
| `maquinas/sync.ts` | `construtor` |
| `armazenamento/autocraft.ts` | `padroes` |
| `armazenamento/jabba.ts` | `jabba` |
| `utilidades/gavetas.ts` | `gaveta` |
| `utilidades/cctweaked.ts` | `monitor`, `som` |
| `utilidades/tochas.ts` | `lanterna` |
| `utilidades/waystones.ts` | `placa_dobra` |
| `blocos/peneira.ts` | `malha` |
| `missoes/entrega.ts` | `dono` |
| `jogador/openblocks.ts` | `tumulo` |

`blocos/barril.ts` (`barril`) e `blocos/cadinho.ts` (`cadinho`) montam a chave por conta própria, no mesmo formato.

**Itens guardados inteiros (1.64.0, `util/itens.ts` + `util/cofre.ts`):** Túmulo, corpos do Sync, mochilas, baús grandes, Cesto, móveis e baús do Tinkers guardam cada item como JSON (tipo, quantidade, nome, texto, propriedades, desgaste, encantamentos). O que a API não deixa ler (dentro de bolsa e shulker, poção, estandarte, cama, enfeite de armadura, livro escrito...) vai numa **estrutura do mundo** `cl:cofre_<código>`, e o JSON leva o código em `cofre`. ⛔ Não apagar essas estruturas: cada uma é um item de alguém. JSON acima de 10.000 letras vai em pedaços (`#0`, `#1`... e `#n`), no mundo, na entidade ou no item (`lerJson`/`gravarJson`).

### 9.4 Dados no item ⛔

- Tinkers: `tc:*` (seção 7.7). Célula ME: `me`. Camel Pack, máscara e energia: `agua`, `carga`, `usos`, `cl:agua`, `cl:carga`, `cl:comb`, `cl:o2`, `cl:h2`, `cl:modo`.
- Bolsas e laços: `cl:conteudo`, `cl:bolsa`, `cl:abaco`, `cl:sb_comb`, `cl:bicho`, `cl:laco`. Almas: `alma`, `alma_m`. Ender IO: `eio_on`, `eio_rf`.
- Mekanism: `mk_caixa`, `mk_h2`, `mk_mod`, `mk_modo`, `mk_o2`, `mk_pasta`, `mk_e`, `mkqf`. Powah: `pw_dono`, `pw_e`, `pw_nome`.
- O jogo só aceita propriedade em item que **não empilha**. Bloco que guarda coisa usa `util/item_guarda.ts`.

### 9.5 Tags, scoreboards e states

- **Tags de entidade:** `cl:do_addon` (isenta da regra do dia), `cl:da_vitrine`, `cl:caixa_monstros`, `cl_eio_gerado`. **Tag de item:** `cl:mk_ferramenta` e as `cl:*` usadas em receitas.
- **Scoreboards:** nenhum.
- **Texto na descrição do item:** `§8#<código>` (`MARCA` em `util/item_guarda.ts`) liga o baú grande ou a gaveta em forma de item ao `guarda:<código>` do mundo.
- **States de bloco ⛔:** `cl:estagio` (149 blocos), `cl:carga`, `cl:cheio`, `cl:nivel`, `cl:pronto`, `cl:progresso`, `cl:combustivel`, `cl:aberto`, `cl:acesa`, `cl:aceso`, `cl:ligado`, `cl:girando`, `cl:extrai`, `cl:fluido`, `cl:conteudo`, `cl:infest`, `cl:insercao`, `cl:maduro`, `cl:parte`, `cl:pendurado`, `cl:solido` e as ligações dos cabos `cl:n`, `cl:s`, `cl:l`, `cl:o`, `cl:cima`, `cl:baixo`. Não tire valores nem mude a ordem; o limite é 16 valores por state.

### 9.6 Dados nas entidades ⛔

| Entidade | Chaves | Dono (`scripts/`) | O que é |
|---|---|---|---|
| Baú grande (o recipiente aberto) | `bau_tipo`, `pag`, `paginas` | `utilidades/baus_grandes.ts` | qual baú é, a página aberta e **os itens das outras páginas** |
| Mochila no chão | `mochila_tipo`, `pag`, `paginas` | `utilidades/mochila.ts` | o mesmo, para a mochila |
| Robô Minerador | `dono`, `prog`, `ferr`, `comb`, `av` | `utilidades/robo.ts` | dono, programa, ferramenta, combustível e se é o avançado |
| Robit | `mk_dono`, `mk_casa`, `mk_segue`, `mk_pega`, `mk_e` | `maquinas/mekanism_robit.ts` | dono, onde nasceu, se segue, se pega itens e a energia |
| Aeronaves | `caldeira` | `utilidades/aeronaves.ts` | combustível e o que está queimando |
| Foguete | `comb`, `viajante` | `galacticraft/foguete.ts` | combustível em mB; o id de quem está viajando nele (só durante a viagem) |
| Animais | `cruzou`, `ordenha` | `jogador/fome.ts`, `maquinas/mfr.ts` | tick do último cruzamento e da última ordenha |
| Faraó | `chamou_tempestade` | `mundo/farao.ts` | só chama a tempestade uma vez |
| Projéteis | `dano_extra`, `item` | `tinkers/extras_tc.ts`, `tinkers/armas.ts` | dano a mais da flecha; qual shuriken ou bola foi jogada |
| Mesas do Tinkers da 1.57.0 | `tc_prev` | `tinkers/telas_tc.ts` | só lida, para desmontar as antigas sem perder item |

---
## 10. Convenções

**Nomes**
- Prefixo de tudo: `cl:` (constante `NS` em `scripts/config.ts:6`; vem de *Crash Landing*). A Amazônia usa `am:`.
- IDs em português, minúsculas, sem acento, com `_`: `condensador_agua`. Itens de mods têm prefixo curto do mod só quando preciso: `mk_`, `eio_`, `pw_`, `ie_`, `th_`, `bc_`, `tc:` (propriedades do Tinkers).
- Nome novo de propriedade, state ou ID: escolha bem, porque nunca mais muda.

**Código**
- TypeScript estrito, funções e comentários em português. Cada arquivo abre com um comentário dizendo o que faz, os números e a versão em que entrou.
- Um sistema por arquivo, com uma função `registrarX()` chamada em `scripts/main.ts`.
- Número de balanceamento vai em `scripts/config.ts` com comentário de unidade, não espalhado.
- Imports com `.js` no fim (o jogo não resolve sem extensão).
- `try/catch` em volta do que pode falhar por chunk descarregado; erro real vai para `avisarErro` (`scripts/util/erros.ts`), que mostra uma vez no chat.
- Desempenho no celular vem primeiro: nada por tick sem necessidade, laços grandes em `system.runJob`, medir com `/cl:diagnostico`.

**Texto**
- Todo texto do jogo em `RP/texts/pt_BR.lang` **e** `en_US.lang`, com as mesmas chaves. Nos conteúdos gerados, o nome nos dois idiomas vai no `f<número>.mjs`.
- Português curto e direto. Chaves: `tile.cl:<id>.name` (bloco), `item.cl:<id>.name` (item), `cl.<sistema>.<coisa>` (mensagens), `cl.missao.*`, `cl.capitulo.*`.

**Textura**
- Ícones de 16×16 a 64×64, fundo transparente. Arte desenhada fica em `RP/textures/items/cl/arte/<id>.png` e faces de bloco em `RP/textures/blocks/cl/arte/<id>_<face>.png`.
- `RP/textures/items/cl/c/` é o ícone por fórmula, refeito no build. O `aplicar-icones.mjs` liga a arte desenhada quando existe.
- Arte nova: grave em `arte/` e guarde o script ou os PNG em `tools/artes/`.

**Mecânica nova: lista do que fazer**
1. Ler o código e a licença do mod de origem; usar os números dele. 2. Itens, blocos e receitas em `tools/dados/conteudo/f<n>.mjs`. 3. Script em `scripts/`, registro em `scripts/main.ts`. 4. `registrarNoCatalogo` se tiver receita própria. 5. **Missões no Diário** (regra do dono). 6. Textos nos 2 idiomas. 7. Crédito em `CREDITOS.md` e licença em `docs/licencas/`. 8. Teste em `tools/teste/BP/scripts/testes.js`. 9. Novidade no `README.md`.

---

## 11. Arte e licenças

- **Código:** todo escrito para este projeto.
- **RP:** CC BY-NC-SA 4.0. Por isso o add-on **tem de ser gratuito**.
- Fonte completa: `CREDITOS.md` (vai dentro de cada pack) e `docs/licencas/` (31 textos de licença e `usados.json`, que diz quais itens usam arte de cada mod).

**Arte original do mod (licença permite)**

| Mod | Licença | Mod | Licença |
|---|---|---|---|
| Mekanism, Generators, Tools, Additions | MIT | Applied Energistics 2 | CC BY-NC-SA 3.0 |
| Ender IO 9 | CC0 | PneumaticCraft | GPLv3 |
| Tinkers' Construct 3 | MIT (antigas CC BY 3.0) | Big Reactors | MIT |
| Farmer's Delight | MIT | BuildCraft | MMPL |
| Quark | CC BY-NC-SA 3.0 | OpenBlocks | MIT |
| Immersive Aircraft | GPLv3 | Chisel | GPLv2 |
| Galacticraft 5 | MIT | ChickenChunks | MIT |
| Powah! | LGPL-3.0 | EnviroMine | CC BY-NC-SA 4.0 |
| YUNG's (estruturas) | LGPL-3.0 | Ex Nihilo: Sequentia | CC BY-NC-SA 4.0 |
| Iron Chests | GPL-3 | Waystones 1.7.10 | MIT |
| Storage Drawers, Artifacts, Iron Jetpacks, TorchMaster | MIT | ComputerCraft / CC: Tweaked | CCPL / MPL |

**Só ideias e números, com arte própria (a licença não deixa copiar a arte):** Create, Galacticraft antigo, Extra Utilities 1 e 2, Thermal, MineFactory Reloaded, HarvestCraft, Sync, JABBA, BiblioCraft, Ex Nihilo antigo, Backpacks, Sophisticated Backpacks, Extreme Reactors, Immersive Engineering e Waystones novo. **Não importe textura desses.**

**Outras origens**
- Avião: modelo feito pelo dono (`tools/dados/nave/aviao.json`).
- Músicas: 5 faixas CC0 do OpenGameArt em `RP/sounds/music/cl/`. Alarme: do Mekanism (MIT).
- Panorama, armaduras tingidas e monstros evoluídos partem de arquivos oficiais da Mojang (`Mojang/bedrock-samples`).

**Os ícones novos já foram aplicados? Sim.**

| Versão | O que entrou |
|---|---|
| 1.55.1 | 555 ícones do AI Studio |
| 1.60.0 a 1.60.5 | texturas de 10 mobs, 95 ícones refeitos e blocos 1 a 50 da rodada 2 |
| **1.62.0** | **1.028 ícones desenhados no Photoshop; 25 mantidos como estavam** (`tools/artes/photoshop/MANTIDOS.txt`) |
| 1.62.1 | 8 mobs do Photoshop. Golem de Areia e Robit ficaram com a versão de `tools/artes/gerar-mobs.mjs` |

O estado final de cada ícone está em `RP/textures/items/cl/arte/`. Os scripts de `tools/artes/` já rodaram e **não** fazem parte do build; se rodar um antigo de novo, copie depois os PNG de `tools/artes/photoshop/` de volta (`tools/artes/LEIAME.md`).

---

## 12. Decisões do dono

Quase tudo aqui é **[CONVERSA]**; o que deixou rastro no código aponta para ele.

**Regras permanentes**

| Decisão | Por quê |
|---|---|
| Respostas e textos em português, curtos e diretos | preferência do dono |
| Celular em primeiro lugar | é onde ele e o público jogam |
| Mecânicas e números iguais aos do mod original | "eu quero o mod igual ele é no Java" |
| Toda mecânica nova entra no Diário | é assim que o jogador descobre |
| Arte: mostrar antes e depois; aplicar só com aprovação | ele escolhe imagem por imagem |
| Pedido de arte (`.md` com instruções) sempre num ZIP só, junto com os moldes | ele repassa a outra ferramenta |
| Nunca dizer "pronto" sem conferir; dizer o que não foi testado no jogo | já houve sistema dado como pronto que não estava |
| IDs e mundos antigos nunca quebram | há jogadores com mundo salvo |
| Envio ao CurseForge é feito por ele, à mão | a conta é dele |
| Não pedir nem colar chave ou senha na conversa; sem créditos pagos de OpenAI | segurança e custo |

**O que foi decidido no jogo**

| Decisão | Por quê |
|---|---|
| Um mundo **plano** de deserto, com relevo por script | o mundo infinito (1.15.0) tirou a cara do deserto; ele mandou voltar (1.15.1) |
| Progressão só pelos mods; ferramenta do Minecraft é ruim | igual ao Crash Landing (1.16.0) |
| Sem Nether | igual ao Crash Landing (1.2.0) |
| De dia, nenhum monstro na superfície, nem atacando | pedido dele (1.3.7) |
| Horda só a cada 10 noites; noite mais leve | a primeira versão era pesada demais (1.1.0) |
| Cápsula a cada 10 dias, em hora sorteada | pedido dele (1.59.0) |
| Tempestade de 15 min | 25 min cansava (1.16.1) |
| Galacticraft só até a Lua (sem Marte nem estação) | escopo |
| O final exige a Lua (Núcleo de Salto) | dá motivo para ir (1.6.1) |
| Energia mostrada em RF | linguagem dos mods |
| Sync sem sistema de vidas | decisão da pesquisa (`docs/pesquisa-mods.md`, seção 5) |
| AE sem canais | simplicidade |
| Máquinas com tela de espaços | como no Java (1.57.0) |
| Mesas do Tinkers por **menus**, com ícone em cada botão | ver rejeições |
| Botão "Baixar" do site leva ao CurseForge | "é lá que tem que ser baixado" |
| Títulos e descrição do CurseForge em inglês | público do site |

**O que ele rejeitou (não ofereça de novo)**

- **Tela de espaços nas mesas do Tinkers** (1.56): "O tinkers tá péssimo assim, volta pro que tava mas deixa do lado do nome do molde um ícone dele". Revertido na 1.58.0.
- **Mundo infinito como padrão** (1.15.0) e **minimapa** (tentado da 0.13.5 à 0.13.7, tirado na 0.13.8).
- **Escorpião do Deserto** e **camelo-zumbi**: fora do jogo.
- **Ícones com cara de ChatGPT ou desenhados por fórmula**: "ficou meio diferente algo que não encaixa na temática". O padrão aprovado é o do Photoshop (1.62.0).
- **Fluxos complicados**: "Tudo isso ai ta muito complexo". Prefira menos passos.
- **Lycanites Mobs** e mobs demais de outros mods.

---

## 13. Armadilhas

### Limites do Bedrock e a solução adotada

| Limite | Solução no projeto |
|---|---|
| Bloco não tem inventário nem tela | entidade invisível em cima (`cl:maquina_tela`, `cl:bau_grande`, `cl:mochila`) |
| Item não abre tela | a mochila vira entidade no chão |
| Add-on não tem líquido | petróleo é um bloco sem colisão, animado |
| Item que empilha não guarda propriedade | `scripts/util/item_guarda.ts` guarda no mundo e escreve um código no item |
| Propriedade grande demais dá erro | pedaços de 10.000 letras (`gravarGrande`) |
| State de bloco aceita no máximo 16 valores | o build confere; por isso a bateria vai de 0 a 15 |
| `destroy_speeds` do `digger` precisa ser inteiro | o build confere |
| Tique aleatório não chega aos blocos do add-on | `minecraft:tick` com sorteio próprio |
| Script não escolhe o mob do spawner | uma estrutura por mob (`BP/structures/cl/spawner_<mob>.mcstructure`) |
| Não dá para mudar a gravidade | efeitos na Lua |
| Mundo plano não gera minério nem relevo | tudo por script, em `scripts/mundo/relevo.ts` |
| Só uma linha de barra de ação | tudo passa por `hud.ts` e `aviso()` |
| Ler o mundo enquanto o script carrega dá erro | só dentro de evento; `tools/testar-carga.mjs` barra no build |

### Bugs que deram trabalho

- **Explosão não chama `playerBreakBlock`.** O conteúdo se perdia (1.53.2). Use sempre `quebrado(fn)`.
- **`isFirstEvent` às vezes vem falso** no primeiro toque. Use `toqueNovo`.
- **Leste e oeste trocados** nos braços dos cabos (corrigido na 1.62.2). O modelo olha para o norte; teste os 4 lados.
- **Duas versões do pack no mesmo mundo:** `main.ts` avisa e para. É a primeira suspeita quando "nada funciona" depois de atualizar.
- **O mundo guarda uma cópia dos packs.** Instalar versão nova não muda o mundo aberto. Soluções: mundo novo; duplicar o mundo e trocar os packs (o dono testou na 1.16.3); ou `python3 tools/atualizar-mundo.py <mundo.mcworld> [saída]`.
- **40 IDs do Java que não existem no Bedrock** quebravam receitas em silêncio (1.63.2). A tradução está em `tools/dados/java_bedrock.json` e `tools/ids_bedrock.py`.
- **Creeper da vitrine explodia** (1.63.3): agora recebe o evento `cl:parar`. O evento está nos JSON das duas entidades e nos geradores (`tools/gerar-bebes.mjs`, `tools/gerar-evoluidos.mjs`).
- **Linha azul no horizonte da Lua:** o anel da cúpula (`FUNDO_ANEL = 17` em `tools/gerar-ceu-lua.mjs`) precisa cobrir o fundo.
- **O gerador apagava a arte desenhada:** por isso `aplicar-icones.mjs` roda duas vezes no build. Não tire a segunda.
- **`gerar-vila-lunar.py` reescreve o Aldeão Lunar:** depois dele, copie de volta a textura de `tools/artes/photoshop/`.

### JSON UI (`RP/ui/server_form.json`)

- O espaço do formulário tem tamanho zero: use tamanho fixo, nunca porcentagem do pai.
- `%c` é a soma dos filhos; `%cm`, o maior filho.
- Texto que começa com número some: ponha `§r` antes.
- Filho de `stack_panel` horizontal ignora `offset`.
- Grade de 2 colunas ficou vazia (1.3.9): use lista.
- Não há como ver isso fora do jogo. Mude pouco por vez e peça print.

### Testes e ferramentas

- O pacote de testes não lê as propriedades do add-on: ele manda `scriptevent` (`cl:teste_*`) e olha o mundo.
- Jogador simulado não abre menu, não monta e não carrega chunk em dimensão nova.
- `gametest run` antes de 6 s do "Server started" falha à toa.
- Já falharam às vezes por acaso e passaram repetindo: `viagem`, `tinkers3_slime`, `piramide_normal`.
- `referencias/` não vai para o git. O build não precisa dela, mas `gerar-armaduras.mjs`, `gerar-bebes.mjs`, `gerar-evoluidos.mjs`, `icones-blocos.py` e o site precisam dos arquivos de https://github.com/Mojang/bedrock-samples em `referencias/vanilla/`. **[CONFIRMADO]** Sem `referencias/vanilla/pt_BR.lang`, rodar `gerar-dados-wiki.mjs` troca "Enderman" por `entity.enderman.name` em 8 notas do site.
- Rodar o build suja o git: `level.dat` é sorteado, então o `.mcaddon` e o `.mcworld` mudam sempre. Se não for publicar: `git checkout -- dist`.

### Não tente de novo

- Rodar o Minecraft neste contêiner ou no navegador, ou usar o computador do dono: não dá. A saída é o servidor de testes e os prints dele.
- Baixar dados do CurseForge por script: responde 403.
- Terreno da Lua todo de uma vez: travava o celular (refeito na 1.17.0, um chunk por vez).
- Mandar o jogador abrir o `.mcaddon` por alguns gerenciadores de arquivos do Android: falha. Abrir pelo Telegram funcionou **[CONVERSA]**.

---

## 14. Bugs e pendências

Não há defeito **grave** conhecido nem `TODO`/`FIXME` no código. "Conhecido" é a palavra-chave: a maior parte dos sistemas nunca foi jogada no celular na versão atual.

| # | Gravidade | O quê | Como ver | Arquivo suspeito | O que falta |
|---|---|---|---|---|---|
| 1 | **Alta** (publicação) | Não se sabe se a 1.63.3 está no CurseForge | abrir a página, aba Files | `docs/curseforge/textos.md` | o dono enviar o `.mcaddon`, os textos e as 13 imagens |
| 2 | Média | Partida inteira nunca jogada na versão atual | mundo novo, do avião à decolagem | todos | jogar e anotar o que trava ou confunde |
| 3 | Média | Aeronaves, jetpack, viagem à Lua e luta com os chefes sem confirmação no celular | usar cada um | `scripts/utilidades/aeronaves.ts`, `jetpacks.ts`, `scripts/galacticraft/foguete.ts`, `scripts/mundo/farao.ts` | teste do dono |
| 4 | Média | Multijogador quase não foi testado | 2 celulares no mesmo mundo | `scripts/missoes/progresso.ts`, `scripts/jogador/hud.ts` | teste; o servidor só provou 3 jogadores parados |
| 5 | Média | Desempenho da 1.63.3 no celular não medido | `/cl:diagnostico` depois de 1 min numa base cheia | `scripts/util/perfil.ts` | números do aparelho |
| 6 | Baixa (visual) | 8 blocos são cubos cheios quando deveriam ter forma: `lampada`, `lanterna`, `cabide_armadura`, `suporte_ferramentas`, `prateleira`, `expositor`, `idolo_amaldicoado`, `gerador_monstros` | colocar no chão | `BP/blocks/<id>.json` usa `minecraft:geometry.full_block` **[CONFIRMADO]** | o dono não respondeu se quer refazer: **pergunte antes** |
| 7 | Baixa (visual) | Diário da 1.63.1 não revisto | abrir o Diário | `RP/ui/server_form.json` | print |
| 8 | Baixa (visual) | Céu da Lua perto do horizonte não revisto | `/cl:vitrine 4` | `tools/gerar-ceu-lua.mjs` | print |
| 9 | Baixa (visual) | Cenas 5 a 8 da vitrine, câmera da viagem de foguete e cena da decolagem | `/cl:vitrine 5` a `8`; ir à Lua; terminar o jogo | `scripts/jogador/vitrine.ts`, `scripts/galacticraft/foguete.ts`, `scripts/mundo/decolagem.ts` | print |
| 10 | Baixa | Sistemas sem teste automático: cidade, cápsula, Faraó, tempestade, sede, fome, Sync, MFR, JABBA, Terminal, barril, cadinho, reator do Extreme Reactors | ver a seção 7 | `tools/teste/BP/scripts/testes.js` | escrever os testes |
| 11 | Baixa | Masmorra de Zumbis do YUNG's nunca foi feita | não existe no jogo | `tools/gerar-masmorra-yung.py` | ideia, não promessa |
| 12 | Baixa (docs) | README antigo: a linha 8 fala da 1.13.0; a 1641 diz que há minérios do jogo no subsolo; a 1649, que o sol queima monstros; a 1652 lista suprimentos velhos (Condensador e balde); árvore, "Como testar" e "Testes no servidor" também são velhos | ler o README | `README.md` | reescrever essas partes |
| 13 | Baixa (docs) | `docs/pendencias.md` diz que falta o link do CurseForge no site, mas ele já está lá; `docs/testar-1.0.md` é da 1.0.0; `package.json` diz 0.1.0 | ler | esses arquivos | atualizar |
| 14 | Baixa (visual) | Catálogo da 1.63.2/1.63.3 não revisto: nomes "Qualquer vegetal" e "Qualquer tronco" e ícones dos itens do Minecraft | abrir o Catálogo | `scripts/catalogo/catalogo.ts`, `tools/gerar-catalogo.mjs` | print |

---

## 15. Histórico

O detalhe de cada versão está no `README.md` ("Novidades da X.Y.Z"). Lista completa: `git log --format='%h %ad %s' --date=short -- .`

| Período | Versões | O que mudou |
|---|---|---|
| 18 a 19/10/2026 | 0.x (fases 0 a 9) | deserto, avião, peneira, sede, energia, exploração, Faraó, conserto da nave, Diário 2.0, Catálogo |
| 19 a 22/10 | 0.18 a 0.29 (fases 11 a 23) | Ex Nihilo, EnviroMine, HarvestCraft, Tinkers, Thermal, AE, MFR, PneumaticCraft, Sync, reatores, Chisel |
| 22/10 | **1.0.0** | decolagem, créditos e modo infinito; 1.0.1 troca pelo avião atual |
| 23 a 29/10 | 1.1 a 1.4 | noite mais leve, sem Nether, Mekanism leve, BuildCraft, OpenBlocks, arte das fases, visual da nave nos menus |
| 30/10 | 1.5 a 1.12 | Diário em painel, **Lua** e Núcleo de Salto (1.6.x), Ender IO, Create, Waystones, Farmer's Delight, Quark |
| 31/10 a 2/11 | 1.13 a 1.19 | Immersive, YUNG's, mundo infinito e volta ao plano, progressão só pelos mods, Lua sem travar, Powah |
| 3 a 4/11 | 1.20 a 1.50 | cada mod trocado pela versão mais nova; Tinkers 3 completo; Mekanism completo (partes 1 e 2) |
| 8 a 16/11 | 1.51 a 1.55.1 | resto do Mekanism, revisão geral, vila lunar, masmorra do YUNG's, 555 ícones |
| 20 a 21/11 | 1.56 a 1.59 | telas de espaços nas máquinas, Tinkers volta aos menus, música, cápsula a cada 10 dias |
| 9 a 11/12 | 1.60.0 a 1.60.5 | mobs e ícones novos |
| 22/12 | 1.61.0 | `/cl:vitrine` |
| 23/12 | 1.62.0 a 1.63.0 | 1.028 ícones do Photoshop, 8 mobs, cabos corrigidos, cenas dos chefes |
| 26/12 | 1.63.1 | Diário e céu da Lua corrigidos |
| 27/12 | 1.63.2 | receitas dos reatores, 40 IDs trocados, Catálogo completo, site novo |
| 27/12 | **1.63.3 (atual)** | céu da Lua sem linha azul, creeper das cenas não explode |

**Publicada × atual**

- **No CurseForge: [NÃO SEI].** A página foi enviada para análise antes de 2026-12-22 21:57, então o primeiro arquivo é provavelmente 1.60.5 ou anterior **[NÃO VERIFICADO]**.
- **No repositório: 1.63.3**, em `dist/pouso-forcado.mcaddon`.
- Se a publicada for mesmo a 1.60.x, faltam lá: a vitrine, os ícones do Photoshop, os mobs novos, o conserto dos cabos, o céu da Lua, as receitas dos reatores e os 40 IDs. Vale pedir ao dono que confira a versão na aba Files.
- **Site:** a Vercel serve só `docs/wiki/vercel/` (`index.html` e `vercel.json`), que busca `docs/wiki/site/index.html` deste branch no GitHub. Por isso, mudar o nome do branch ou do repositório **derruba o site**. `/baixar` e `/mundo` levam ao CurseForge.

---
## Apêndice A. Todos os scripts (162)

Uma linha por arquivo de `scripts/`: linhas, o que é e o que exporta. Cada arquivo abre com um comentário mais completo.


**`scripts/`**

- `config.ts` (1552): IDs, chaves salvas (`PROPS`) e balanceamento.
- `globais.d.ts` (7): Declara o `console` do jogo para o TypeScript.
- `main.ts` (434): Ponto de entrada: registra componentes, comandos e sistemas.

**`scripts/armazenamento/`**

- `ae.ts` (251): AE1 e ExtraCells: células ME, Drive, Baú ME e Terminal sem fio. — `itemDaCelula`, `registrarAE`
- `ae2.ts` (117): Applied Energistics 2 de hoje (1.22.0): o Inscritor, o Carregador e o Fluix feito na água, com as receitas do mod (DADOS_F42, de… — `registrarAE2`
- `autocraft.ts` (193): Fabricação automática do Applied Energistics (1.2.0), num bloco só: o Montador Molecular guarda até 9 padrões (receitas de bancada do jogo e do… — `fabricar`, `menuFabricar`, `registrarAutocraft`
- `jabba.ts` (307): Barril de Armazenamento do JABBA (1 tipo, 64 pilhas) e melhorias. — `registrarJabba`
- `virtual.ts` (92): Inventários "virtuais" (Fase 18): o barril do JABBA e as células ME guardam um mapa item -> quantidade (numa propriedade do mundo), não um inventário… — `simples`, `registrarInventario`

**`scripts/blocos/`**

- `barril.ts` (154): Barril do Ex Nihilo (madeira e pedra).
- `cadinho.ts` (99): Cadinho do Ex Nihilo (porcelana cozida). — `calorEmbaixo`, `resumoCadinho`
- `compostor.ts` (53): Compostor de Terra: toque com restos (carne podre, sementes, folhas, colheitas...) na mão.
- `condensador.ts` (125): Condensador de Água - A cada ciclo (minecraft:tick no JSON, 30 s) produz 1 balde de água.
- `energia.ts` (149): Blocos de energia (Fase 5). — `creditar`
- `estufa.ts` (66): Estufa: a cada minecraft:tick (10 s) olha a área em volta (ESTUFA.raio, de yAbaixo a yAcima).
- `gerador_monstros.ts` (55): Gerador de Monstros: o bloco das cidades e masmorras. — `registrarGeradorMonstros`
- `montadora.ts` (121): Montadora: máquina de energia que faz as peças da nave (receitas em MONTADORA, config.ts). — `nomeItem`, `receitasDaMontadora`
- `nihilo.ts` (90): Ferramentas do Ex Nihilo e a seda. — `registrarNihilo`
- `peneira.ts` (140): Peneira (como a do Ex Nihilo): toque nela com terra, cascalho, areia ou poeira na mão para carregar 1 bloco; depois cada toque peneira um pouco… — `peneirar`
- `plantacao.ts` (100): Plantações do Pam's HarvestCraft com a regra do Hunger Overhaul (Fase 14). — `crescerPlantacao`, `registrarPlantacao`
- `terminal.ts` (226): Terminal de Armazenamento: uma rede de baús no estilo Applied Energistics. — `abrirTerminal`, `abrirInventarios`

**`scripts/catalogo/`**

- `catalogo.ts` (461): Catálogo (no estilo do JEI): começa pelos mods (como as abas do JEI), cada um com a lista dos seus itens; busca por nome (ou "@mod") em todos. — `nomeDe`, `registrarNoCatalogo`, `verItem`, `abrirCatalogo`, `registrarCatalogo`
- `faltantes.ts` (94): Receitas que já funcionavam no jogo e não apareciam no Catálogo, lidas das mesmas tabelas que as máquinas usam: Farmer's Delight (Panela de Cozinha… — `registrarFaltantes`
- `gerado.ts` (66036): **Gerado** por `tools/gerar-catalogo.mjs`.

**`scripts/conteudo/`**

- `energia.ts` (6): **Gerado.** Listas de blocos com energia e com entrada/saída.
- `gerado.ts` (42): **Gerado** por `tools/gerar-conteudo.mjs`.

**`scripts/galacticraft/`**

- `base.ts` (497): A Base de Pesquisa Lunar (1.6.1): o sinal que o rádio da nave pega. — `lerBase`, `registrarBase`
- `foguete.ts` (277): O Foguete Tier 1 do Galacticraft. — `registrarFoguete`
- `lua.ts` (460): A Lua do Galacticraft como dimensão própria (Bedrock 26.30: dimensionRegistry, gerador vazio). — `registrarDimensaoLua`, `alturaTerreno`, `pedirArea`, `pedirSuperficie`, `areaComSuperficie`, `registrarLua`
- `maquinas.ts` (310): Máquinas do Galacticraft (1.6.0), no padrão das outras: baú em cima = entrada, baú embaixo = saída. — `itemFoguete`, `registrarMaquinasGC`
- `oxigenio.ts` (150): Oxigênio e gravidade na Lua (Galacticraft). — `gravarOxigenio`, `prontoParaLua`, `painelLua`, `registrarOxigenio`
- `vila.ts` (324): A Vila Lunar e as Ruínas Lunares do Galacticraft 5 (licença MIT), com as peças do mod montadas fora do jogo (tools/gerar-vila-lunar.py: 4 vilas e 3… — `vilaPerto`, `registrarVilaLunar`
- `vila_lua_dados.ts` (3): **Gerado** por `tools/gerar-vila-lunar.py`.

**`scripts/harvest/`**

- `gerado.ts` (13): **Gerado** por `tools/gerar-harvestcraft.mjs`.
- `hc2.ts` (163): Pam's HarvestCraft 2 (1.47.0; Crops e Trees, 1.21.1). — `crescerArvoreHc`, `registrarHc2`
- `tamareira.ts` (82): Tamareira (HarvestCraft, 1.2.0). — `registrarTamareira`

**`scripts/jogador/`**

- `aguas.ts` (76): Águas e jeitos de beber. — `aplicarAgua`, `beberDireto`, `registrarAguas`
- `ambiente.ts` (365): O "tracker" do EnviroMine: a cada 30 ticks (1,5 s), para cada jogador no sobrevivência, 1) temperatura do ar: dia 50 °C, noite ÷ 9 (deserto), sombra… — `gravarCamel`, `gravarMascara`, `acharCamel`, `lerAr`, `registrarAmbiente`
- `boas_vindas.ts` (27): Mensagem de boas-vindas, uns 2 s depois de entrar. — `registrarBoasVindas`
- `caldeirao.ts` (39): Purificar água no caldeirão (EnviroMine, 1.2.0): caldeirão com água e calor embaixo (fogo, fogueira acesa, lava, magma). — `registrarCaldeirao`
- `comandos.ts` (109): Comandos de localização, sem precisar de trapaças. — `registrarComandos`
- `ferramentas_vanilla.ts` (67): As ferramentas do próprio Minecraft são péssimas (a progressão é a dos mods, como no Crash Landing). — `registrarFerramentasVanilla`
- `fome.ts` (188): Hunger Overhaul (iguanaman), com os valores padrão da versão do Crash Landing. — `rotuloFome`, `registrarFome`
- `hud.ts` (168): Painel fixo na barra de ação: água e temperatura do corpo, redesenhado a cada segundo (o jogo apaga a barra de ação depois de uns 3 s, então ela… — `duasLinhas`, `aviso`, `registrarHud`
- `musica.ts` (73): Música de fundo (faixas CC0 do OpenGameArt, ver CREDITOS.md), uma por momento do jogo. — `registrarMusica`
- `olhar.ts` (87): "O que estou olhando" (no estilo do WAILA): nome do bloco ou do bicho na mira, de que "mod" ele é e um detalhe (energia da bateria, combustível… — `linhaOlhar`
- `opcoes.ts` (22): Opções do jogador (aberto pelo Diário): liga/desliga o "o que estou olhando" na barra de ação e o reabastecimento automático da mão. — `abrirOpcoes`
- `openblocks.ts` (190): OpenBlocks: Asa-Delta, Elevador e Túmulo. — `registrarOpenBlocks`
- `organizador.ts` (146): Organizador e reabastecimento (no estilo do Inventory Tweaks). — `ordenar`, `registrarOrganizador`
- `sede.ts` (51): Sede = hidratação do EnviroMine: 0 a 100 por jogador (dynamic property PROPS.hidratacao). — `lerSede`, `mudarSede`, `desidratar`, `registrarSede`
- `temperatura.ts` (41): Temperatura do corpo do EnviroMine, em °C (dynamic property PROPS.corpo). — `lerTemperatura`, `mudarTemperatura`, `registrarTemperatura`
- `variedade.ts` (57): Variedade na comida (o "Spice of Life" que o Crash Landing usava, 1.2.0): o jogo lembra as últimas HISTORICO comidas. — `registrarVariedade`
- `vitrine.ts` (431): `/cl:vitrine`: cenas prontas para os prints da página. — `registrarVitrine`, `vitrine`

**`scripts/maquinas/`**

- `buildcraft.ts` (270): Petróleo, bomba, refinaria, pedreira e motor a combustão. — `registrarBuildcraft`
- `buildcraft8.ts` (304): BuildCraft 8 (números do código do mod, em MJ; 1 MJ = 10 RF; 1 E = 4.000 RF; o gasto é em cE = 40 RF). — `comecarObra`, `registrarBuildcraft8`
- `condutos.ts` (175): Condutos do Ender IO (1.11.0). — `registrarLigacao`, `atualizar`, `redeDe`, `inventariosEncostados`, `destinosDaRede`, `porNosDestinos`, `moverItens` …
- `create.ts` (341): Create: rotação, estresse e as máquinas. — `rede`, `registrarCreate`
- `decoracao.ts` (333): Fase 23: Chisel, BiblioCraft e ChickenChunks. — `registrarDecoracao`
- `empacotador.ts` (44): Empacotador Automático (AutoPackager, Fase 18): a cada 5 s compacta até EMPACOTADOR.porCiclo vezes o que estiver no baú de cima (9 lingotes = 1… — `registrarEmpacotador`
- `enderio.ts` (173): Ender IO (1.8.0; 1.20.0: atualizado para o Ender IO 9, o mais novo, com as receitas e os números de tools/dados/conteudo/enderio.json, lido do código… — `registrarEnderIO`
- `enderio9.ts` (983): Ender IO 9 (1.20.0): as máquinas e os itens que o Ender IO mais novo tem e o pack ainda não tinha. — `registrarItemComEnergia`, `capacidadeDaPilha`, `definirCarga`, `registrarEnderIO9`
- `energia_extra.ts` (194): Células de Energia que guardam a carga ao quebrar e o Tesseract. — `registrarEnergiaExtra`
- `espacos.ts` (325): As máquinas com tela de espaços, como no Java. — `espacosDe`, `garantirEspacos`, `registrarEspacos`
- `farmers.ts` (230): Farmer's Delight (1.12.0). — `registrarFarmers`
- `farmers_novo.ts` (224): Farmer's Delight 1.3.0 (o mais novo). — `registrarFarmersNovo`
- `fora_tela.ts` (13): Blocos que ficam sem a tela da máquina (1.55.0) e sem os espaços (1.57.0).
- `immersive.ts` (388): Immersive Engineering (1.13.0), com os números do código do IE 1.20.1. — `rfDoDinamo`, `registrarImmersive`
- `immersive12.ts` (245): As máquinas novas do Immersive Engineering 12.4, em bloco único (baú de entrada em cima, de saída embaixo, energia da rede). — `rfTermo`, `registrarImmersive12`
- `mekanism.ts` (210): Mekanism da 1.3.0: separador, evaporador e cilindros de gás. — `registrarMekanism`
- `mekanism10.ts` (225): Mekanism 10.7 (1.21.0), o mais novo: as máquinas de processamento com as receitas do mod (DADOS_F41, lido do código por tools/importar-mekanism.py) e… — `registrarMekanism10`
- `mekanism_additions.ts` (115): Mekanism Additions (1.11.0). — `registrarMekanismAdditions`
- `mekanism_equipamentos.ts` (726): Mekanism completo, parte 5 (1.53.0): equipamentos, com os números do GearConfig (energia no item em RF; 2,5 J = 1 RF). — `registrarEquipamentos`
- `mekanism_extra.ts` (204): Os add-ons do Mekanism (1.7.0), com os números do código do Mekanism (J/t do Mekanism: 100 J/t = 1 E a cada 5 s). — `produzir`, `gerador`, `agora`, `solAlto`, `ceuAberto`, `registrarMekanismExtra`
- `mekanism_multiblocos.ts` (707): Multiblocos do Mekanism (1.52.0), com os números do Mekanism 10.7.19 / Generators. — `estruturaEm`, `darCalor`, `laserEm`, `registrarMultiblocos`
- `mekanism_nuclear.ts` (319): Máquinas da parte 4 (1.52.0), números do Mekanism 10.7.19 (1 cE = 100 J). — `registrarNuclear`
- `mekanism_qio.ts` (345): QIO do Mekanism (1.53.0): os itens ficam numa frequência (pública ou privada, como no mod). — `registrarQio`
- `mekanism_quimica.ts` (437): Mekanism completo, parte 1 (1.49.0): a química do Mekanism 10.7.19 (DADOS_F66, de tools/importar-mekanism-completo.py). — `registrarPonta`, `registrarMekanismQuimica`
- `mekanism_radiacao.ts` (114): Radiação do Mekanism (1.52.0), com as escalas do mod (RadiationManager): o nível do lugar em Sv/h, por chunk, e a dose de cada jogador em Sv. — `radiar`, `soltarQuimicos`, `formatarSv`, `registrarProtecao`, `registrarRadiacao`
- `mekanism_robit.ts` (205): Robit (Mekanism, 1.53.0): o robozinho do mod. — `registrarRobit`
- `mekanism_upgrades.ts` (209): Mekanism completo, parte 2 (1.50.0): melhorias e fábricas, com as fórmulas do mod (MekanismUtils; maxUpgradeMultiplier = 10). — `aceitarMelhorias`, `rodarMk`, `textoMelhorias`, `registrarNiveis`, `registrarMelhorias`
- `mekanism_utilidades.ts` (899): Mekanism completo, parte 3 (1.51.0), com os números do Mekanism 10.7.19 (DADOS_F68, de tools/importar-mekanism-completo.py). — `registrarMekanismUtilidades`
- `mfr.ts` (384): MineFactory Reloaded: plantar, colher, adubar, ordenhar, triturar e esteira. — `bloco`, `recolher`, `quebrar`, `madura`, `adubar`, `registrarMFR`
- `pneumatic.ts` (365): PneumaticCraft: ar na rede, pressão, câmara e compressores. — `registrarPneumatic`
- `powah.ts` (645): Powah! (1.18.0), com os números do código do mod (owmii/Powah): 7 níveis de cada gerador, célula e cabo. — `registrarPowah`, `registrarPowahCompleto`
- `reator.ts` (345): Big Reactors (Fase 22), com fórmula fechada (sem a simulação de calor e radiação do mod). — `registrarReator`
- `sync.ts` (201): Sync (Fase 21): corpos reserva com inventário próprio. — `registrarSync`
- `tela.ts` (157): A tela da máquina, para toda máquina que tem tela no mod de origem (as que gastam, geram ou guardam energia e as máquinas do conteúdo). — `textoTela`, `abrirTelaMaquina`, `registrarTelas`
- `thermal.ts` (201): Thermal Expansion: pulverizador, fornalha, fundidora, serraria, precipitador e dínamo. — `feito`, `maquina`, `registrarThermal`
- `thermal11.ts` (183): Thermal Expansion 11 (números em tools/dados/thermal11.json, do código do mod). — `registrarThermal11`
- `turbina.ts` (190): A turbina do Extreme Reactors 2.4 (fórmula fechada, sem simular a rotação). — `portaDeTurbina`, `deixarVapor`, `registrarTurbina`

**`scripts/missoes/`**

- `diario.ts` (365): Diário de Bordo 2.0 (no estilo do Hardcore Questing Mode): item que abre o livro de missões. — `entregarDiario`, `registrarMissoes`
- `entrega.ts` (91): Caixa de Entrega (o "Quest Delivery System" do Hardcore Questing Mode, 1.2.0). — `registrarEntrega`
- `lista.ts` (1221): Missões do Diário de Bordo, em capítulos (como os "conjuntos" do Hardcore Questing Mode).
- `progresso.ts` (230): Progresso das missões, salvo por jogador numa dynamic property (JSON, versão 2): f = ids concluídos; pl = ids pulados (contam como concluídos para as… — `lerEstado`, `textoPilhas`, `contarTudo`, `contarNoInventario`, `feitoDe`, `darItens`, `tirarDoInventario` …
- `sacolas.ts` (65): Sacolas de recompensa (como no Hardcore Questing Mode): comum, boa, ótima, épica e lendária. — `sortearGrupo`, `chancesDaSacola`, `registrarSacolas`

**`scripts/mundo/`**

- `capsulas.ts` (180): Cápsulas de carga: pedaços da nave que ainda estavam em órbita. — `derrubarCapsula`, `registrarCapsulas`
- `cidade.ts` (298): Cidades abandonadas. — `alturaDaCidade`, `cidadeDoChunk`, `foraDaCidade`, `cidadeMaisProxima`, `construirQuarteirao`
- `decolagem.ts` (136): Fase 10: a decolagem. — `decolar`, `confirmarDecolagem`, `registrarDecolagem`
- `diagnostico.ts` (30): Linha de diagnóstico no chat e o `/cl:diagnostico`. — `mostrarDiagnostico`
- `dunas.ts` (138): Dunas por ruído contínuo: a altura de cada coluna vem de uma função do mundo inteiro (coordenadas globais + semente), então as dunas atravessam os… — `alturaDuna`, `porDunas`
- `extras.ts` (155): Bússola do Avião, Saco de Dormir e meteoros. — `registrarExtras`
- `farao.ts` (158): Faraó Amaldiçoado, o chefe do deserto. — `registrarFarao`
- `horda_noturna.ts` (213): Reforço da noite, horda a cada 10 noites e a regra do dia. — `registrarHordaNoturna`
- `masmorra.ts` (55): Masmorras: salas escondidas no subsolo, escuras, com um Gerador de Monstros no meio e baús. — `talvezMasmorra`
- `masmorra_yung.ts` (179): A Masmorra dos Esqueletos do YUNG's Better Dungeons (LGPLv3), montada das peças do mod por tools/gerar-masmorra-yung.py (3 variantes de 31×13×31, com… — `registrarMasmorraYung`
- `masmorra_yung_dados.ts` (3): **Gerado** por `tools/gerar-masmorra-yung.py`.
- `minerios.ts` (57): Veios do mundo plano: o jogo não gera minérios em mundo plano, então cada chunk recebe seus veios uma única vez, junto com o relevo… — `porMinerios`
- `monstros.ts` (119): Golem de Areia: nasce perto de quem está ao ar livre durante a tempestade de areia (GOLEM_AREIA.chancePorCiclo a cada 2 s, no máximo… — `registrarMonstros`
- `nativo.ts` (60): As estruturas raras da geração natural (1.15.0, mundo normal): o jogo as põe pelas features (tools/gerar-geracao.py) no chunk do canto de cada célula… — `piramideMaisProxima`, `nativoMaisProximo`, `naPiramideNativa`, `pertoDeRaraNativa`
- `nave.ts` (101): Põe o avião, o baú de suprimentos e o Painel da Nave. — `garantirNave`
- `nether.ts` (33): Sem Nether (como no Crash Landing): o portal não acende. — `registrarSemNether`
- `pontos.ts` (98): Lugares para achar (missões de exploração): masmorras e destroços ficam guardados em PROPS.pontos quando são gerados; cidades são calculadas… — `registrarPonto`, `registrarPontos`
- `raras.ts` (75): Estruturas raras (templo soterrado, destroços de nave): cada tipo divide o mapa em quadrados de RARAS[i].celula chunks; cada quadrado tem no máximo… — `raraDoChunk`, `foraDasRaras`, `raraMaisProxima`
- `redemoinho.ts` (108): Redemoinhos de poeira (1.10.0), os "dust devils" do Weather2: de dia, fora da tempestade de areia, de vez em quando nasce um redemoinho a 24-40… — `registrarRedemoinho`, `redemoinhoEm`
- `relevo.ts` (345): Relevo do mundo plano: o mundo gera só camadas planas de areia, pedra e ardósia. — `tipoDoMundo`, `registrarRelevo`
- `reparo.ts` (170): Conserto da nave (Fase 8): o Painel da Nave fica dentro da nave caída (posto junto com o baú de suprimentos; também tem receita). — `consertados`
- `tempestade.ts` (110): Tempestade de areia: começa a qualquer hora, ao acaso (TEMPESTADE.chancePorMinuto), com uma pausa mínima depois de cada uma… — `tempestadeRestante`, `comecarTempestade`, `registrarTempestade`
- `templo_yung.ts` (186): Templo do Deserto do YUNG's Better Desert Temples (1.14.0): a pirâmide de 83×83 montada das peças do mod por tools/gerar-templo-yung.py, em pedaços… — `foraDoYung`, `pedacoDoChunk`, `porPedaco`, `registrarTemploYung`, `temploYungMaisProximo`
- `templo_yung_dados.ts` (3): **Gerado** por `tools/gerar-templo-yung.py`.
- `tipo.ts` (12): Tipo do mundo, descoberto uma vez pelo relevo (scripts/mundo/relevo.ts) e guardado no mundo: "plano" (os mundos do add-on até a 1.14, com o relevo…

**`scripts/tinkers/`**

- `armas.ts` (147): Armaduras, escudos, arcos e arremessáveis do Tinkers' Construct 3 (1.28.0, Tinkers completo parte 3). — `registrarArmas`
- `extras_tc.ts` (420): 1.30.0 (Tinkers' Construct 3 completo, parte 5): livros, ferramentas antigas, cajados de slime, geringonças (EFLN, Bola Brilhante, Estilingue de… — `registrarExtrasTC`
- `ferramenta.ts` (500): Ferramentas montadas do Tinkers' Construct, com as regras do Iguana Tweaks (Fases 15 e 16). — `ferramentaDe`, `nivelDe`, `modsDe`, `atualizar`, `criarFerramenta`, `recalcular`, `consertar` …
- `fundicao.ts` (751): Fundição do Tinkers' Construct (Fase 16). — `somar`, `tirar`, `ligas`, `registrarFundicao`
- `mesas.ts` (427): As três mesas do Tinkers' Construct (Fase 15). — `materialDoItem`, `aplicarModificador`, `registrarTesteModificadores`
- `slime.ts` (88): Mundo dos slimes do Tinkers' Construct 3 (1.27.0, Tinkers completo parte 2). — `crescerArvore`
- `telas_tc.ts` (47): 1.56.0 deu às mesas do Tinkers uma tela de espaços (entidade invisível em cima da mesa); a 1.58.0 voltou aos menus. — `registrarLimpezaTelasTinkers`
- `tracos.ts` (364): Traços do Tinkers' Construct 3 (1.26.0, Tinkers completo parte 1). — `tracosDe`, `slimeMax`, `ganharSlime`, `desgaste`, `noGolpe`, `noAbate`, `aoQuebrar` …
- `varal.ts` (99): Varal (o Drying Rack do Tinkers): até VARAL.ganchos itens pendurados, cada um com a hora em que fica pronto (tempo absoluto do mundo). — `registrarVaral`

**`scripts/util/`**

- `aleatorio.ts` (48): Sorteio com semente (mulberry32), semente do mundo e saque. — `rng`, `sementeDoMundo`, `chunkDaNave`, `sortearSaque`
- `blocos.ts` (29): Ler e mudar states `cl:` e pegar os 6 vizinhos. — `lerEstado`, `definirEstado`, `vizinhos`
- `dados.ts` (78): Dados guardados por bloco (Fases 15+): um JSON numa propriedade do mundo com chave "cl:<tipo>:<dimensão>:x,y,z". Apagar o bloco deve apagar a chave… — `ler`, `gravar`, `lerEm`, `gravarEm`, `registrarDetalhe`, `lerGrande`, `gravarGrande`
- `efeitos.ts` (11): Solta partícula sem quebrar se falhar. — `particula`
- `energia.ts` (14): A energia aparece em RF na tela.
- `erros.ts` (12): Mostra erro uma vez por sessão no chat. — `avisarErro`
- `explosao.ts` (40): Bloco que guarda dados (itens, líquidos, frequências, melhorias) tem de soltar tudo e limpar o que guardou também quando quebra por explosão… — `quebrado`
- `inventario.ts` (149): Trocar balde, criar baú com itens, gastar e dar itens. — `encherUmBalde`, `criarBauCom`, `gastarDaMao`, `itemNaMao`, `soltarEmCima`, `trocarDaMao`, `trocarMao` …
- `item_guarda.ts` (40): Item que leva coisa dentro (baú grande, gaveta). — `guardarNoItem`, `lerDoItem`, `lerCodigo`
- `itens.ts` (90): Guardar um item (ou o inventário inteiro de um jogador) como JSON, com quantidade, nome, texto, propriedades, desgaste e encantamentos. — `salvarItem`, `carregarItem`, `esvaziarJogador`, `vestirJogador`
- `jogadores.ts` (40): O que cada jogador segura na mão e veste no peito, guardado por id. — `registrarJogadores`
- `maquina.ts` (94): Ajudas das máquinas das Fases 17+ (Thermal Expansion, MineFactory, AutoPackager...): entrada = inventário em cima, saída = inventário embaixo (se não… — `inv`, `inventarioVizinho`, `contar`, `tirar`, `primeiro`, `entregar`, `cabe` …
- `menus.ts` (13): Impede abrir dois menus ao mesmo tempo. — `abrirUmMenu`
- `nascer.ts` (17): Mobs que o próprio add-on põe no mundo (cápsulas, Geradores de Monstros, Faraó e múmias, Golem de Areia, slime do barril) levam esta marca: a regra… — `nascerDoAddon`
- `perfil.ts` (68): Medição de custo para o /cl:diagnostico: quanto tempo de script cada sistema gastou no último minuto e quantos blocos de cada máquina estão ativos… — `medir`, `comPerfil`, `relatorio`, `registrarPerfil`
- `rede.ts` (157): Rede de energia sem estado guardado: quem precisa (gerador ou máquina) faz uma busca em largura a partir de si, andando pelos cabos e blocos de… — `definirAoPassarNoCabo`, `definirPares`, `procurarNaRede`, `coletarNaRede`, `registrarArmazem`, `energiaDaRede`, `gerar` …
- `spawner.ts` (17): Gerador de monstros do próprio Minecraft (1.15.1): um spawner com o mob escolhido, posto como uma estrutura de um bloco… — `porSpawner`
- `toque.ts` (17): Toque novo num bloco (para os eventos de interação que repetem enquanto o dedo fica no bloco). — `toqueNovo`

**`scripts/utilidades/`**

- `aeronaves.ts` (380): Immersive Aircraft (1.13.0): a física de voo é a do código do mod (AircraftEntity, AirplaneEntity, Rotorcraft, AirshipEntity, GyrodyneEntity… — `registrarAeronaves`
- `artefatos.ts` (454): Os artefatos do mod Artifacts 15.1.3 (MIT), com os números do ItemConfigs.java do mod. — `registrarArtefatos`
- `baus_grandes.ts` (298): Os baús do Iron Chests (Cobre 45, Ferro 54, Ouro 81, Diamante/Cristal/Obsidiana 108, Terra 1). — `registrarBausGrandes`
- `cctweaked.ts` (179): CC: Tweaked 1.121, sem Lua. — `escreverMonitor`, `imprimir`, `encadernar`, `registrarCcTweaked`
- `extrautils.ts` (177): Extra Utilities (1.10.0), os pedaços que cabem no Bedrock. — `registrarExtraUtils`
- `gavetas.ts` (477): Storage Drawers 13.2 (o mais novo). — `registrarGavetas`
- `jetpacks.ts` (129): Iron Jetpacks: voo, pairar e gasto de energia. — `registrarJetpacks`
- `melhorias_mochila.ts` (379): Melhorias do Sophisticated Backpacks (1.14.0; 1.25.0 com o SB 3.26) para a Mochila: a melhoria vai DENTRO da mochila (aberta no chão) e vale enquanto… — `registrarMelhoriasMochila`
- `mochila.ts` (367): Mochila (1.10.0), a do mod Backpacks (Eydamos): 27 espaços. — `registrarMochila`
- `mochila_niveis.ts` (21): Níveis da mochila (1.25.0), os do Sophisticated Backpacks 3.26 (o mais novo; Config.java): Couro 27 espaços e 1 melhoria, Cobre 45 e 1, Ferro 54 e 2…
- `quark.ts` (183): Quark (1.12.0). — `registrarQuark`
- `quark4.ts` (649): Quark 4.1 (o mais novo). — `registrarQuark4`
- `robo.ts` (541): Robô Minerador (1.10.0): a Mining Turtle do ComputerCraft, com os dois programas que todo mundo usava. — `registrarRobo`
- `tochas.ts` (124): TorchMaster 21.9 (xalcon, MIT). — `registrarTochas`
- `waystones.ts` (342): Waystones (1.10.0), como no mod do BlayTheNinth. — `registrarWaystones`
- `xu2.ts` (279): Extra Utilities 2 (números das páginas do mod no wiki do FTB). — `plantar`, `pegarComLaco`, `soltarDoLaco`, `protegidoXu`, `registrarXu2`

---

## Apêndice B. Capítulos e missões do Diário (49 capítulos, 432 missões)

Ordem de `scripts/missoes/lista.ts`. "Abre com" é o `requer` do capítulo (id de missão). O site tem o texto de cada uma (`docs/wiki/site/dados/missoes.json`).

| # | Capítulo | id | Missões | Abre com | Missões, em ordem |
|---|---|---|---|---|---|
| 1 | A Queda | `chegada` | 12 | livre | Raízes, Lenha, Oficina improvisada, Pedra da peneira, Fogo, Metal, Água no deserto, Primeira gota, Sobreviva à noite, Caçador, Primeira colheita, Papel para o diário |
| 2 | Máquinas | `maquinas` | 10 | `bancada` | Garimpeiro, Ouro na areia, Malha de Ferro, Diamante da peneira, Barro, Nada se perde, Terra nova, Mais água, Estufa, Fazenda no deserto |
| 3 | Do Nada (Ex Nihilo) | `nihilo` | 15 | `bancada` | Martelada, Poeira, Pedrinhas, Minério do nada, Barril, Terra no barril, Argila, Cadinho, Lava, Obsidiana, Cajado, Quartzo sem Nether, Cajado de osso, Bicho-da-seda, Fazenda de seda |
| 4 | Clima e Fome (EnviroMine) | `enviromine` | 7 | `agua` | Água fervida, Paladar, Camel Pack, Cantil cheio, Bem alimentado, Filtros, Máscara de gás |
| 5 | Ferramentas (Tinkers' Construct) | `tinkers` | 8 | `peneira` | Primeiro padrão, Peças, Picareta de Sílex, Caixa de ferramentas, Acostumando, Conserto, Varal, Picareta de Obsidiana |
| 6 | Fundição (Tinkers' Construct) | `fundicao` | 7 | `tc_padrao` | Tijolos refratários, Fundição montada, Metal derretido, Molde de ouro, Bronze, Picareta de Bronze, Modificador |
| 7 | Tinkers' Construct 3 | `tinkers3` | 22 | `fu_tijolos` | Colheita, Material composto, Ferro-Porco, Cobalto, Manyullyn, Decapitação, Ilha de slime, Slime do céu, Aço de Slime, Geodo de slime, Árvore de slime, Armadura de Placa, Arco Longo, Quicar, Shuriken, Fusor, Fundição Fantástica, Molde de areia, Bigorna do Tinker, Habilidade, Enciclopédia, Ferramenta antiga |
| 8 | Máquinas (Thermal Expansion) | `thermal` | 8 | `fu_tijolos` | Estrutura de Máquina, Célula de Energia, Dobrando minério, Sem fio, Defesa da base, Dínamo de Redstone, Oficina elétrica, Célula Ressonante |
| 9 | Mekanism | `mekanism` | 40 | `te_estrutura` | Eletrólise, Salmoura, Cubo de Energia, Minério ×3, Minério ×4, Voando, Enriquecer, Aglomerados, Estilhaços, Circuito Elite, Serraria de Precisão, Oxidador Químico, Ácido Sulfúrico, Minério ×5, Plástico do Mekanism, Melhorias, Fábricas, Chumbo, Caixa do Mekanism, Cabo Universal, Canos e Tubos, Transportador Logístico, Minerador Digital, Teletransporte, Entrelaçamento Quântico, Urânio, Multibloco, Matriz de Indução, Combustível Físsil, Proteção, Reator de Fissão, Turbina Industrial, Antimatéria, Fusão, Robit, QIO, Meka-Tool, Módulos, MekaSuit, Leitura Sísmica |
| 10 | Mekanism: Geradores e Ferramentas | `mekanism_extra` | 9 | `me_separador` | Ósmio, Circuito de controle, Calor, Bio, Vento, Sol forte, Paxel, Armadura de aço, Obsidiana refinada |
| 11 | Ender IO | `enderio` | 20 | `te_estrutura` | Capacitor, Fundição de Ligas, Liga Condutiva, Aço Sombrio, Liga Vibrante, Banco de Capacitores, Viajante, Sol vibrante, Grãos do Infinito, Almário, Alma no frasco, O Ender, Fatiar e Emendar, Vincular almas, Hootch, Motor de Almas, Criadouro, Guardar XP, Cajado de Viagem, Fazenda automática |
| 12 | Create | `create` | 7 | `peneira` | Liga de Andesita, Girando, Farinha, Chapas, Latão, Moinho de vento, Lavagem |
| 13 | Mekanism Additions | `additions` | 8 | `me_separador` | Plástico, Luz de painel, Estrada, Balão, Explosão de obsidiana, Condutos, Painel da Máquina, Como no Java |
| 14 | Farmer's Delight | `farmers` | 5 | `bancada` | Faca, Na tábua, Panela no fogo, Bem alimentado, Despensa |
| 15 | Quark | `quark` | 5 | `bancada` | Jaspe, Colheita com toque, Picarango, Corda, Armazém |
| 16 | Immersive Engineering | `ie` | 6 | `bancada` | Martelo na mão, Forno de Coque, Creosoto, Madeira tratada, Aço do jeito antigo, Força do vento |
| 17 | Powah! | `powah` | 13 | `bancada` | Pasta Dielétrica, Fogo que vira energia, Guardar energia, Cabos, Energizar, Calor da terra, Sol do deserto, Cristal Ardente, Uraninita, Fissão, Energia sem fio, Bateria cheia, Raio na mão |
| 18 | Immersive Aircraft | `aircraft` | 4 | `ie_martelo` | Motor a vapor, Na força das pernas, De novo no céu, Devagar e sempre |
| 19 | Melhorias da Mochila | `mochilas` | 11 | `ut_pedra` | Base de melhoria, Atração, Lanche automático, Descarregar, Mochila de Cobre, Mochila de Ouro, Mochila de Netherita, Fornalha de bolso, Reposição, A grande pirâmide, Mochila na mão |
| 20 | BuildCraft 8 | `bc8` | 4 | `bc_petroleo` | Motor Stirling, Poço de Mineração, Comporta, Enchedor |
| 21 | Thermal 11 | `thermal11` | 4 | `te_estrutura` | Dínamo, Gemas viram energia, Insolador, Pirolisador |
| 22 | Extra Utilities 2 | `xu2` | 5 | `ut_pedra` | Fazenda de espinhos, No laço, Pérola que nasce, Orquídea Vermelha, Tocha Magnum |
| 23 | CC: Tweaked | `cct` | 6 | `ut_pedra` | Robô lenhador, Robô agricultor, Robô guarda, Robô Avançado, Monitor, Impressora |
| 24 | Immersive Engineering 12 | `ie12` | 6 | `ie_martelo` | Prensa de Metal, Salitre do deserto, Biodiesel, Gerador a Diesel, Quente e frio, Campânula de Jardim |
| 25 | Quark 4.1 | `quark4` | 10 | `qk_jaspe` | Cristal na caverna, Lâmpada de Cristal, Caixa de Monstros, Senta aí, Colher de Pedreiro, Bolsa de Sementes, Cocho, Barra de Ferro, Nuvem Engarrafada, Batatinha |
| 26 | Extreme Reactors | `extreme` | 3 | `peneira` | Turbina montada, Refrigeração ativa, Ludicrita |
| 27 | Waystones 26 | `waystones2` | 3 | `ut_pedra` | Pedras de Partilha, Placa de Dobra, Pergaminho vinculado |
| 28 | Farmer's Delight 1.3 | `farmers2` | 4 | `fd_faca` | Torta de Maçã, Banquete, Solo Rico, Planta selvagem |
| 29 | Jetpacks, Tochas e Túmulo | `jetpacks` | 4 | `ut_pedra` | Primeiro voo, Jetpack de Diamante, Mega Tocha, Lanterna Sinalizadora |
| 30 | Baús e Gavetas (Iron Chests, Storage Drawers) | `gavetas` | 7 | `ut_pedra` | Baú de Cobre, Melhorar sem esvaziar, Baú de Diamante, Gaveta, Gaveta melhorada, Compactadora, Controlador |
| 31 | Artefatos (Artifacts) | `artefatos` | 4 | `ut_pedra` | Estojo de Artefatos, Primeiro artefato, Colecionador, Todos os espaços |
| 32 | Utilidades | `utilidades` | 9 | `peneira` | Pedra do Caminho, De pedra em pedra, Mochila, Robô Minerador, Programa terminado, Lixeira, Construtor, Compressão, Redemoinho |
| 33 | BuildCraft | `buildcraft` | 4 | `te_estrutura` | Ouro negro, Refino, Motor, Pedreira |
| 34 | Galacticraft | `galacticraft` | 25 | `bc_petroleo` | Alumínio, Safira Lunar, Basalto Lunar, Compressor, Placa Reforçada, Wafers, Tanque cheio, Traje, Foguete, Rumo à Lua, A Lua é de queijo, De volta, Bolha de ar, Evoluídos, Enderman de traje, Bruxa lunar, O sinal, O guardião, Núcleo de Salto, Vila Lunar, Vizinhos de Outro Mundo, Ruínas Lunares, Decoração de Estanho, Caçador de Chefes, Bobina nova |
| 35 | Armazenamento (JABBA e AE) | `armazenamento` | 12 | `te_estrutura` | Barril, Upgrades, Mudança, Empacotador, Certus, Fábrica automática, Célula ME, Sem fio, Prensas do céu, Processador Lógico, Fluix na água, 256k |
| 36 | Fazenda automática (MineFactory) | `mfr` | 7 | `te_estrutura` | Resina, Plástico, Plantadeira, Colheitadeira, Triturador, Esgoto vira adubo, Mais longe |
| 37 | Ar comprimido (PneumaticCraft) | `pneumatic` | 8 | `te_estrutura` | Compressor, 10 bar, Compressor Líquido, Gelo azul, Câmara de pressão, Ferro comprimido, Eletrônica, Diamante de carvão |
| 38 | Corpos reserva (Sync) | `sync` | 4 | `pn_compressor` | Núcleo Sync, Clone, Troca de corpo, De volta |
| 39 | Reator (Big Reactors) | `reator` | 5 | `te_estrutura` | Yellorium, Peças da cidade, Reator montado, Fissão, Blutônio |
| 40 | Decoração (Chisel e BiblioCraft) | `decoracao` | 9 | `tc_padrao` | Cinzel, Cinzel de Diamante, Cinzel Automático, Templo no deserto, Mármore, Biblioteca, Cabide, Cores, Sempre ligado |
| 41 | Cozinha do Deserto (HarvestCraft) | `harvestcraft` | 16 | `peneira` | Oásis, Primeira colheita, Horta, Panela, Sal, Caldo, Fubá, Tortilhas, Suco gelado, Horta silvestre, Rolo de Massa, Macarrão, Pomar, Fruta do pé, Sopa quente, Burrito |
| 42 | Comida e Vida | `comida` | 9 | `noite` | Carga perdida, Cantil, Fruta do deserto, Rebanho, Couro, Despensa cheia, Criador, Sinais da nave, Bem hidratado |
| 43 | Energia | `energia` | 8 | `ferro` | Luz do sol, Guardar energia, Fiação, Energia à noite, Vento do deserto, Garimpo automático, Linha de produção, Turbo |
| 44 | Exploração | `exploracao` | 8 | `noite` | Sinal de rádio, Desligar a fonte, Debaixo da terra, Ossos no Escuro, Não estamos sozinhos, Aguentar o vento, Exterminador, Profundezas |
| 45 | Perigos do Deserto | `deserto` | 6 | `cacador` | Os mortos andam, Cascas secas, Feito de areia, Faixas antigas, O ídolo, O Faraó Amaldiçoado |
| 46 | Consertar a Nave | `nave` | 8 | `painel` | Linha de montagem, Tudo num lugar só, Chapas de metal, Tapar os buracos, Eletrônica, Cérebro da nave, Tanque cheio, Coração de fogo |
| 47 | Final: a decolagem | `final` | 5 | `motor` | Decolagem, Colono, Usina, Arquivo completo, Tripulação |
| 48 | Sobrevivente | `extras` | 8 | `montadora` | Rumo de casa, Acampamento, Estrela cadente, Fogo no deserto, Entregas, Voo livre, Sobe e desce, De volta |
| 49 | Equipamento | `equipamento` | 4 | livre | O Catálogo, Tudo no lugar, Surpresa!, Sucata útil |

---

## Apêndice C. Testador em paralelo

Roda os 101 testes em 4 servidores ao mesmo tempo (uns 10 a 15 minutos **[NÃO VERIFICADO]** com esta versão; 8 testes levaram 48 s em 2026-12-28). Ele não está no repositório como arquivo: salve o texto abaixo como `rodar.py` **fora** de `pouso-forcado/` e rode de dentro dela, depois do build.

```bash
cd pouso-forcado
python3 <pasta>/rodar.py <pasta do servidor> <pasta de trabalho>              # todos
python3 <pasta>/rodar.py <pasta do servidor> <pasta de trabalho> varal lua     # só estes
```

Cada teste deixa o registro em `<pasta de trabalho>/<teste>.txt`. Rode em segundo plano: a lista inteira passa do limite de um comando comum.

```python
# Uso (em pouso-forcado/, depois do build): python3 rodar.py <pasta do servidor Bedrock> <pasta de trabalho> [teste ...]
import os, queue, re, shutil, subprocess, sys, threading, time
BDS, TRAB, *ESCOLHA = [os.path.abspath(a) if i < 2 else a for i, a in enumerate(sys.argv[1:])]
FONTE = open("tools/teste/BP/scripts/testes.js", encoding="utf8").read()
T = {n: int(t.replace("_", "")) for n, t in re.findall(r'^teste\("(\w+)", ([\d_]+)', FONTE, re.M)}
fila, trava, ruins = queue.Queue(), threading.Lock(), []
for n in sorted(ESCOLHA or T, key=lambda n: -T[n]): fila.put(n)
def um(pasta, n):
    env = dict(os.environ)
    if n == "aviao": env["COM_AVIAO"] = "1"
    if n in ("piramide_normal", "perfil_relevo"): env["MUNDO_INFINITO"] = "1"
    subprocess.run(["node", "tools/testar-servidor.mjs", pasta], env=env, stdout=subprocess.DEVNULL, check=True)
    p = subprocess.Popen(["./bedrock_server"], cwd=pasta, env={"LD_LIBRARY_PATH": ".", "PATH": "/usr/bin:/bin"},
                         stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    fim, linhas, r = threading.Event(), [], ["TEMPO ESGOTADO"]
    def mandar(c): p.stdin.write(c + "\n"); p.stdin.flush()
    def ler():
        for l in p.stdout:
            linhas.append(l)
            if "Server started" in l: threading.Timer(6, mandar, [f"execute positioned 0 46 0 run gametest run pouso:{n}"]).start()
            m = re.search(r"onTest(Passed|Failed)", l)
            if m: r[0] = "passou" if m[1] == "Passed" else "FALHOU " + l.strip()[:260]; threading.Timer(1, fim.set).start()
    threading.Thread(target=ler, daemon=True).start()
    fim.wait(min(T[n] / 20 * 2 + 45, 420))
    try: mandar("stop"); p.wait(12)
    except Exception: p.kill()
    open(f"{TRAB}/{n}.txt", "w").write("".join(linhas))
    return r[0]
def trabalhar(i):
    pasta = f"{TRAB}/servidor{i}"
    shutil.copytree(BDS, pasta, symlinks=True, ignore=shutil.ignore_patterns("worlds", "ContentLog*"), dirs_exist_ok=True)
    s = open(pasta + "/server.properties").read()
    s = re.sub(r"(?m)^server-port=.*", f"server-port={22000 + i * 2}", s)
    s = re.sub(r"(?m)^server-portv6=.*", f"server-portv6={22001 + i * 2}", s)
    open(pasta + "/server.properties", "w").write(s)
    while not fila.empty():
        try: n = fila.get_nowait()
        except queue.Empty: break
        t = time.time(); r = um(pasta, n)
        with trava: print(f"{n}: {r} ({time.time() - t:.0f}s)", flush=True); r == "passou" or ruins.append(n)
os.makedirs(TRAB, exist_ok=True)
ts = [threading.Thread(target=trabalhar, args=(i,)) for i in range(4)]
[t.start() for t in ts]; [t.join() for t in ts]
print("FIM. Não passaram:", ruins or "nenhum")
```

---

## Apêndice D. Ferramentas e documentos

### `tools/`

| Grupo | Arquivos |
|---|---|
| Build e validação | `build.mjs`, `testar-carga.mjs`, `testar-servidor.mjs`, `normalizar-lang.mjs`, `limpar-referencias.mjs` |
| Rodam em todo build | `gerar-harvestcraft.mjs`, `gerar-conteudo.mjs`, `aplicar-icones.mjs`, `gerar-catalogo.mjs`, `gerar-energia.mjs`, `gerar-grupos.mjs`, `gerar-dicas.mjs`, `gerar-texturas.mjs`, `gerar-visual.mjs`, `gerar-nave.mjs`, `gerar-aviao.mjs`, `gerar-relevo.mjs`, `gerar-ui.mjs`, `gerar-artes-aprovadas.mjs`, `gerar-geracao.py`, `gerar-mundo.mjs` |
| À mão, sem nada de fora | `gerar-foguete.mjs`, `gerar-baloes.mjs`, `gerar-modelos-utilidades.mjs`, `gerar-ceu-lua.mjs`, `desenhar-similares.py`, `desenhar-xu2.py`, `desenhar-gui-tc.py`, `tingir-lampadas.py` |
| À mão, precisam dos arquivos da Mojang em `referencias/vanilla/` | `gerar-armaduras.mjs`, `gerar-bebes.mjs`, `gerar-evoluidos.mjs`, `icones-blocos.py`; e `gerar-panorama.mjs`, que recebe a pasta `resource_pack` deles no comando |
| À mão, precisam do código de um mod | `importar-*.py`, `gerar-aeronaves.py`, `gerar-vila-lunar.py`, `gerar-templo-yung.py`, `gerar-masmorra-yung.py` (o uso está no alto de cada um) |
| Site | `gerar-dados-wiki.mjs`, `gerar-pagina-nova.py`. Antigos: `gerar-wiki.py`, `gerar-site-novo.py` |
| Pedidos e listas de arte | `gerar-pedido-photoshop.py`, `listar-*.py`, `importar-icones.py`, `exportar-texto.py`, `exportar-leiame-artes.py`, `gerar-icones-ia.py` (usa API paga: **não use**, o dono não quer créditos) |
| Mundos | `atualizar-mundo.py` (troca os packs dentro de um `.mcworld`), `leveldb-vazio.mjs` |
| Bibliotecas internas | `png.mjs`, `zip.mjs`, `crc32.mjs`, `nbt.mjs`, `nbt_java.py`, `mcstructure.mjs`, `pintura.mjs`, `ids_bedrock.py`, `mek_mapa.py` |

**Cuidado:** rodar de novo um importador ou gerador "à mão" pode desfazer arte aprovada e correções feitas depois. Rode num clone, compare com `git diff` e só então traga o que mudou.

### `docs/`

| Caminho | O que é | Vale hoje? |
|---|---|---|
| `docs/PASSAGEM_POUSO.md` | este documento | sim |
| `docs/pendencias.md` | pendências curtas | quase (ver a pendência 13) |
| `docs/pesquisa-mods.md`, `docs/pesquisa/` | regras dos mods do Crash Landing e as decisões (seção 5) | sim, como referência |
| `docs/licencas/` | licenças da arte | sim |
| `docs/curseforge/` | textos em inglês e 13 imagens da página | sim |
| `docs/wiki/` | site: modelo em `nova/`, resultado em `site/`, hospedagem em `vercel/` | sim (menos `wiki.html` e `wiki.fonte.html`, da 1.10.0) |
| `docs/icones-todos/` | lista de todos os ícones com a origem do desenho | sim |
| `docs/prompt-photoshop/`, `docs/prompt-photoshop-mobs/` | últimos pedidos de arte, já atendidos | modelo para pedidos novos |
| `docs/icones-refazer/`, `docs/icones-refazer-2/`, `docs/icones-chatgpt/`, `docs/mobs-refazer/` | pedidos de arte já atendidos | histórico |
| `docs/icones.md`, `docs/icones-formato.md`, `docs/icones-faltando.md`, `docs/icones-fases-15-23.md`, `docs/prancha-icones.png`, os `docs/prompt-*.md` | listas e pedidos das primeiras fases | histórico |
| `docs/proposta-galacticraft.md`, `docs/resumo-para-chatgpt.md`, `docs/testar-1.0.md` | planos já cumpridos | histórico |
| `docs/site/` | logo, ícones e prints usados nas primeiras versões do site | histórico |
