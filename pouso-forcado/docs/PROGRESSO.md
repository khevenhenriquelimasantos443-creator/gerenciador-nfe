# Progresso da auditoria (a partir da 1.63.3)

Se a sessão parar, **continue por este arquivo**. Pedido do dono: auditar e corrigir o add-on inteiro, fase por fase, até a entrega.

- **Branch de trabalho:** `claude/beautiful-hopper-elhhun`. **Não tocar** em `claude/dazzling-bell-twympv` (o dono leva para lá depois de testar no jogo).
- **Cópia de segurança:** o commit `97be6c9` (ponta da `dazzling-bell`, igual ao ZIP 1.63.3 enviado pelo dono).
- **Base para mundos antigos:** 1.60.5, a versão do CurseForge, commit `87b79bb`.
- Um commit por fase. Subagentes só leem e relatam; todo bug é confirmado antes de corrigir.

## Situação

| Fase | Situação |
|---|---|
| 0. Mapeamento, build e testes de base | **pronta** |
| 1. Estrutura | **pronta** |
| 2. Referências cruzadas (validador em `tools/`) | **pronta** |
| 3. Receitas e progressão | **pronta** |
| 4. Sobrevivência e missões | **pronta** |
| 5. Máquinas, energia e armazenamento | em andamento |
| 6. Veículos, Lua, mobs e mundo | falta |
| 7. Scripts | falta |
| 8. Arte, interface, textos e licenças | falta |
| 9. Desempenho no celular | falta |
| 10. Segunda passada e mundo da 1.60.5 | falta |
| Entrega (versão, `.mcaddon`, relatórios, roteiro, changelog) | falta |

## Decisões do dono para esta auditoria

1. Completar a seção 9 da passagem com os 17 nomes salvos que faltam (destaque para Drive ME e Baú ME). Não renomear nenhum. Criar um teste que falhe se um nome salvo sumir ou mudar.
2. Filhotes do Enderman e do Esqueleto Errante em formato compatível com a 26.30, mesmo comportamento (conferir o ataque à distância).
3. Segunda cópia do pack no mesmo mundo: avisar e parar por completo. Nunca bloquear quem usa uma versão só.
4. `/cl:diagnostico` mede também os 28 tipos de bloco que ficaram de fora.
5. Sede e receitas `hc_*`: corrigir o documento, não o jogo.
6. Filhotes da Mojang: origem no `CREDITOS.md`; se a licença não permitir ou houver dúvida, `LICENCAS_PENDENTES.md`.
7. Atualizar `README.md`, `docs/pendencias.md` e `package.json`.
8. Rodar os 101 testes antes e no fim. Criar testes para sistemas sem cobertura quando der.
9. Os 8 blocos em forma de cubo: só listar (nome, caminho, o que falta).

## Como testar aqui

```bash
npm ci && npm run build            # uns 45 s; depois: git checkout -- dist (se não for publicar)
# servidores oficiais, fora do repositório:
#   https://www.minecraft.net/bedrockdedicatedserver/bin-linux/bedrock-server-1.26.71.1.zip   (o mais novo)
#   https://www.minecraft.net/bedrockdedicatedserver/bin-linux/bedrock-server-1.26.30.5.zip   (a versão mínima do add-on)
python3 tools/rodar-testes.py <servidor> <pasta de trabalho> [teste ...]                      # 26.71: uns 12 min para todos
API=2.9.0-beta,2.2.0-beta PORTA=24600 python3 tools/rodar-testes.py <servidor 26.30.5> <pasta> [teste ...]
```

O servidor traz os pacotes vanilla (receitas, entidades, saque) em `behavior_packs/vanilla*`, dentro de arquivos `.brarchive`.

## Fase 0: o que foi medido (1.63.3, sem nenhuma mudança)

- **Build:** passou, 45 s, sem erro. O resultado é igual ao que está no git (só `dist/` muda, por causa do `level.dat` sorteado).
- **Testes:** **101 de 101 passaram** no servidor 1.26.71.1. Nenhum erro de conteúdo do motor em nenhum dos 101 registros.
- **Contagem (igual à passagem):** 2.519 itens, 1.283 blocos, 45 entidades, 2.306 receitas, 158 tabelas de saque, 41 regras de spawn, 101 estruturas, 182 features e 61 regras,
  432 missões em 49 capítulos, 162 scripts, 224 modelos, 140 attachables, 11.151 PNG, 6.652 textos em cada idioma.
- **Código incompleto:** nenhum TODO, FIXME ou função vazia de verdade. São 148 `catch` vazios, todos com o motivo escrito.
- **Sistemas:** os da seção 7 da passagem (conferidos no código na leitura inicial).

## Fase 1: estrutura

- **Varredura por script** nos 18.481 arquivos dos três packs: nenhum JSON inválido, chave repetida, arquivo vazio, BOM, codificação errada, caminho longo, acento ou maiúscula fora do lugar.
- **Manifestos:** UUIDs iguais aos publicados e sem repetição, BP e RP dependem um do outro, versões iguais, `entry` existe, `@minecraft/server` 2.8.0 e `@minecraft/server-ui` 2.1.0 (as estáveis da 26.30).
- **Experimentos:** nenhum. O add-on não usa API beta (só o mundo de testes do servidor usa).
- **Versão mínima testada pela primeira vez:** os 102 testes rodaram no servidor **1.26.30.5**: 101 passaram e 1 (`tinkers3_extras`) falhou por instabilidade do próprio teste (o item caía fora do raio procurado; repetido 7 vezes, passou nas 7).
- **Filhotes (PF-001):** formato 1.26.10 (Enderman) e 1.26.30 (Esqueleto Errante), os mesmos do jogo na 26.30. Ataque à distância com os campos que a 26.30 entende e os mesmos números
  (15 blocos, 3 s; 2 s no difícil). A imunidade ao frio, que nas versões novas virou um componente, ficou num sensor de dano que existe em todas. Teste novo `filhotes`, aprovado na 26.30.5 e na 26.71.1.

## Fase 2: referências cruzadas

- **Validador novo:** `node tools/validar.mjs` (`--tudo` lista tudo). Roda em 7 s, faz parte do `npm run build` e para o build se achar um erro. Confere os 18.481 arquivos: itens, blocos e suas permutações,
  entidades (BP × RP, modelo, textura, animação, controlador), receitas, saque, trocas, spawn, features, as 101 estruturas bloco a bloco, missões, Catálogo, sons, partículas, névoas, textos nos dois idiomas
  e 108 mil textos do código. As listas do jogo (26.30) vêm de `tools/dados/vanilla_minima.json`, tirada do próprio servidor.
- **Guarda dos dados salvos:** `tools/nomes-salvos.mjs`, chamado pelo validador. Falha se sumir ou mudar um nome salvo (138 propriedades, 111 chaves por bloco, 5 marcas), se um nome novo não estiver na seção 9
  da passagem, ou se faltar algum item, bloco, state, espaço de entidade ou UUID da 1.60.5 (`tools/dados/publicado.json`). Nada sumiu entre a 1.60.5 e hoje.
- **De 2.544 erros para zero.** A maioria era regra errada do próprio validador; os reais estão na lista (PF-011 a PF-020).
- **O achado mais grave da auditoria até aqui, PF-011:** 37 dos 49 capítulos do Diário nunca abriam. Só 111 das 432 missões podiam ser feitas. É assim desde a 0.22.0, também na 1.60.5 publicada.
  Agora as 432 abrem (provado por script) e o teste `missoes` prova no servidor que um capítulo de mod abre e dá a recompensa uma vez só, na 26.30.5 e na 26.71.1. Quem já tem mundo não perde nada:
  os capítulos abrem sozinhos, e as missões "ter no inventário" que o jogador já cumpre se completam na hora.
- **As 101 estruturas** foram carregadas e lidas bloco a bloco nos dois servidores: nenhum bloco desconhecido.
- **Sobras (só listadas; não atrapalham):** 4.244 imagens que nada usa (3 MB; fontes dos ícones por fórmula), 488 chaves do `terrain_texture.json`, 1.267 blocos fora do `blocks.json` (usam o som padrão, de pedra),
  a estrutura `vila_lua_1_2_1` é toda de ar (fica: o código conta com ela pelo número). Lista completa: `node tools/validar.mjs --tudo`.

## Fase 3: receitas e progressão

- **Grafo de obtenção:** um modelo por script (receitas, máquinas, saque, trocas, mobs, blocos do mundo, peneira, barris, missões e as regras escritas no código) calcula tudo o que dá para conseguir a partir do avião,
  no mapa pronto. Antes: **864 itens visíveis sem caminho e 34 missões impossíveis** (11 diretas e 23 presas atrás delas). Agora: **41 itens, todos explicados abaixo, e nenhuma missão impossível**.
- **Causa principal (PF-021):** o jogo não roda features em mundo plano. Provado nos dois servidores: zero blocos de feature no plano; no infinito, aparecem.
- **Laços que duplicam** (programa linear sobre 6.596 transformações, com e sem Esfera de Trituração): carvão, quartzo, pó de blaze e pedra luminosa cresciam sem fim. Corrigidos. O que sobra é de propósito: pedra do gerador de
  pedregulho, plantas, cogumelos, terra do barril, cascalho e sílex.
- **Conflito de receitas:** o validador agora compara as 2.312 receitas entre si e com as 1.637 do Minecraft, na mesma mesa, em qualquer posição e espelhadas. Zero conflitos sem prioridade definida.
- **Os 41 que ficam sem caminho, de propósito:** blocos que só existem no mundo e soltam outra coisa (grama, capim, folhas e cachos de slime, moitas, plantas, nuvem, minério de queijo e de safira lunar), itens de criativo ou antigos
  (`jetpack_criativo`, `bau_tesouro`, `gerador_blaze`, `gerador_monstros`), `minerio_cobalto` (Nether; o cobalto bruto sai da peneira), a árvore de Icor (o mod também não gera) e `cilindro_sodio` (não sai de nada e não serve para nada).
- **Missões sem relação com a anterior** (sem `requer`, a missão espera a de cima na lista): 36 pares, como Forno depois de Picareta. Não travam nada; ficam como estão.
- **Testes novos (6):** `peneira_malhas`, `natural`, `relevo_plano`, `mesa_fundicao`, `moinho` e, da fase 2, `missoes`. Todos passam na 26.30.5 e na 26.71.1.

## Fase 4: sobrevivência e missões

Lido inteiro: `scripts/jogador/`, `scripts/blocos/`, `scripts/mundo/` (menos a Lua e as aeronaves, que são da fase 6) e `scripts/missoes/`.

- **Itens guardados voltam iguais** (parte 1): Túmulo, mochilas, baús grandes, corpo reserva, Cesto e móveis devolvem bolsa, shulker, poção e item encantado como entraram (`util/cofre.ts`, `util/itens.ts`).
- **Sobrevivência** (parte 2): água, sede, barril, condensadores, ovos, poções.
- **Mundo** (parte 2): avião, decolagem, cápsula, meteoro, tempestade e a regra de "de dia não há monstros".
- **Missões** (parte 2): as 230 ações pedidas são contadas em algum lugar do código, nenhum texto pede quantidade diferente do objetivo e o prêmio não se repete (conferência única por script).
- **Conferido e certo:** o Saco de Dormir leva ao dia seguinte sem voltar o calendário (teste `saco_dormir`); hordas e tempestades continuam de onde pararam ao reabrir o mundo (leitura).
- **O espião dos testes** (`tools/teste/espiao.js`): os testes agora leem os dados salvos e chamam as funções do add-on. Só existe no mundo de testes, não vai no `.mcaddon`.
- Testes novos: `guardar_igual`, `guardar_grande`, `guardar_corpo`, `sobrevivencia`, `saco_dormir`, `slime_dia`, `capsula`, `decolagem`, `aviao_retomado`, `entrega_dupla` (118 ao todo). Todos passam na 26.30.5 e na 26.71.1.

## Fase 5: máquinas, energia e armazenamento (em andamento)

**A lista completa (PF-058 a PF-160) está em `RELATORIO_BUGS.md`**: 103 erros corrigidos na parte 1 (energia, armazenamento, Mekanism, QIO, reatores e o que os testes novos acharam).

Já no código, com teste: quebra de bloco que solta tudo de qualquer jeito, rede de energia, Powah!, Ender IO, Thermal, química e estruturas do Mekanism, QIO, Robit, Meka-Tool, Caixa de Papelão,
condutos, Terminal, fabricação automática, gavetas, baús e barris, plantações do HarvestCraft, dano a mais no golpe, pistão. Tinkers também, menos `fundicao.ts` (entra na lista na parte 2).

- Testes novos: `quebra_guarda`, `quebra_jeitos`, `energia_regras`, `bau_duplo`, `autofab`, `mb_regras`, `quimica_regras`, `qio_pilhas`, `robit_regras`, `caixa_papelao`, `meka_modulos`, `mergulho`,
  `tc_area`, `tc_durabilidade`, `porco`, `colheita_hc` (134 ao todo). Passam na 26.30.5 e na 26.71.1, com os 45 antigos que estas mudanças tocam.
- Conferências novas no build: `tools/contexto-restrito.mjs` (nada muda o mundo dentro de evento "antes"), `tools/gerar-pistao.mjs`, bloco que guarda algo ou é peça de estrutura tem componente e não anda com pistão, plantação sem código.

**Falta corrigir** (confirmado por leitura):

| Onde | O que é | Ideia da correção |
|---|---|---|
| `tinkers/fundicao.ts:440-454` | **crítico**: 51 combinações de molde e metal gastam o metal, travam a mesa e dobram o molde | `"nao_serve"` quando `DADOS_F15.pecaMats[peça]` não tem o material; soltar `pronto` que não existe |
| `tinkers/fundicao.ts:678-706` | **crítico**: quebrar Fusor, Ligador, Aquecedor, Tanque ou Controlador perde itens e metal, e o próximo bloco herda | soltar a `entrada` e os lingotes inteiros; `limparAoQuebrar` no Aquecedor |
| `tinkers/fundicao.ts:558-621` | Bloco de Slime trava o Fusor para sempre | recusar o que passa de `CAP_FUSOR` e soltar o preso |
| `tinkers/fundicao.ts:515-532, 257-285, 67, 458` | Ligador não solta o bronze pronto; fundição sem lava ou cheia para sem aviso; nome cru; molde de material com "_"; não devolve balde | ver `RELATORIO` da parte 2 |
| `maquinas/pneumatic.ts:281-293, 106-137, 157` | **crítico**: a Interface da Câmara perde ingredientes; tubo tirado não tira ar; toque de mão vazia abre os espaços | guardar a posição antes do `remove()`; fora da tela de espaços |
| `maquinas/create.ts:239, 147-151, 198-204, 53-90` | **crítico**: o Ventilador corta o resultado em 64; nada acelera acima de 32/64 RPM; lã branca dá missão sem fim; eixo continua girando | `emPilhas`; conferir no código do mod |
| `maquinas/farmers.ts`, `farmers_novo.ts` | **crítico**: a Panela aceita qualquer item e guarda só o nome; Panela, Tábua, Fogão e Cesto perdem o que têm ao quebrar; balde a mais; cesto não junta pilhas; ração de cachorro | só ingrediente de receita; soltar ao quebrar |
| `maquinas/mfr.ts:218-258` | Fertilizador cobra por bloco testado; Moedor pode contar quem não morreu | cobrar só o que adubou |
| `maquinas/decoracao.ts:92, 241, 321` | Cinzel com 1 uso converte 128 blocos; nome da área do Carregador sem a dimensão | gastar por bloco |
| receitas `c_bau_*`, `c_mkc_*_tank_*` e outras 30 | **crítico**: usar baú grande, gaveta, barril ou tanque CHEIO na bancada apaga o conteúdo | copiar o código do conteúdo para o item novo (só o jogo confirma) |
| 28 receitas com balde ou garrafa | o recipiente não volta (o jogo não aceita 2 resultados em receita sem forma) | as de 1 ingrediente viram receita com forma; as outras são limite do jogo |
| vários | dado por posição que ninguém apaga quando o bloco some (`fogao`, `panela`, `tabua`, `gas`, `rpm`, `trabalho`, `som`, `comb`, `o2`, `raio`, `queima`, `ch_alvo`) | `limparAoQuebrar`, e uma regra no validador |

**Fase 6, já lido e confirmado** (Lua, foguete e aeronaves):

| Onde | O que é |
|---|---|
| `BP/blocks/bau_tesouro.json`, `galacticraft/base.ts:356-380` | **crítico**: o Baú do Tesouro pode ser quebrado e não solta nada: sem o Núcleo de Salto não dá para zerar |
| `missoes/lista.ts:873-892` | **alto**: as missões de "como chegar à Lua" só abrem depois de trazer coisas da Lua |
| `galacticraft/foguete.ts:93-191, 269-275` | **alto**: fechar o jogo na viagem duplica o foguete; dois jogadores no mesmo foguete viram dois |
| `mundo/reparo.ts:29-134` | conserto da nave feito fora de ordem não conta; "Voltar" esconde o botão DECOLAR; diz "pronta" sem o Núcleo |
| `galacticraft/base.ts:313-494` | achar a base conta uma vez só; o chefe de outra masmorra vale como o da história; a chave pode sumir; base não aparece em quem sai nos 10 s |
| `utilidades/jetpacks.ts:24-91` | trocar jetpacks iguais no ar apaga ou dobra a carga |
| `galacticraft/lua.ts:209-353`, `vila.ts:177-297` | meteoro abre cratera na base; vila cortada ou pela metade; vila conta uma vez só |
| `galacticraft/foguete.ts:71-270`, `oxigenio.ts:135` | cair na contagem e voltar rápido: sem foguete e sem gastar oxigênio; destino que não carrega prende o jogador; foguete na mão impede abrir baú |
| `galacticraft/maquinas.ts:245`, `missoes/lista.ts:881` | o Abastecedor olha um foguete só; a missão do traje ignora o que está vestido |
| `mundo/aeronaves.ts:57-81, 148, 308-328` | balde de lava ganho ou perdido; consumo 20 vezes menor do que o dito |
| `mundo/relevo.ts` `registrarRelevo` | com dois jogadores longe, só o primeiro ganha a decoração do deserto |

- Fase 7: PF-010, a segunda cópia do pack (PF-002) e a leitura de `utilidades/` (quark, robô, waystones, artefatos, Extra Utilities).

## Achados

Estado: `aberto`, `corrigido` (com o commit da fase) ou `descartado`.

| ID | Gravidade | O que é | Estado |
|---|---|---|---|
| PF-001 | alta | `enderman_bebe` e `esqueleto_errante_bebe` usam `format_version` 1.26.50: na 26.30.5 o motor recusa os dois ("no parser available for version 1.26.50") e 1 em 3 adultos sumia ao nascer | corrigido (fase 1) |
| PF-002 | alta | Segunda cópia do pack no mundo avisa, mas os sistemas continuam rodando em dobro (`scripts/main.ts`) | aberto |
| PF-003 | média | `/cl:diagnostico` não media 28 tipos de bloco com tick | corrigido (fase 5) em `util/componentes.ts`: todo componente é medido pelo nome; teste `perfil` |
| PF-004 | baixa | 17 nomes de dados salvos fora da seção 9 da passagem; nenhum teste protegia os nomes | corrigido (fase 2): seção 9 completa e guarda automática `tools/nomes-salvos.mjs` |
| PF-005 | baixa | Passagem diz sede mínima 0,03; o jogo usa 0,05 | aberto |
| PF-006 | baixa | Passagem e CLAUDE.md não dizem que as 525 receitas `hc_*` são refeitas pelo build | aberto |
| PF-007 | média | Filhotes derivados de arquivos da Mojang sem crédito no `CREDITOS.md` | aberto |
| PF-008 | baixa | `README.md`, `docs/pendencias.md` e `package.json` com texto velho | aberto |
| PF-009 | média | O filhote perdia a marca `cl:do_addon` do adulto: os que saíam do Gerador de Monstros sumiam de dia | corrigido (fase 1) |
| PF-010 | baixa | Erros de script com entidade ou jogador que já saiu, vistos nos registros dos testes: `tinkers/armas.ts` (`isSneaking`), `utilidades/artefatos.ts` (`dimension`), `mundo/decolagem.ts` (`camera`) | aberto (fase 7) |
| PF-011 | **crítica** | `scripts/missoes/lista.ts`: `requer` de 37 capítulos citava outro capítulo, mas `progresso.ts:55` só procura missões. Os capítulos nunca abriam (321 de 432 missões inalcançáveis) | corrigido (fase 2), teste `missoes` |
| PF-012 | baixa | 3 sons que não existem: `bucket.fill` (`armazenamento/ae.ts`, 2×) e `item.armor.equip_leather` (`maquinas/immersive.ts`). Nada tocava | corrigido (fase 2) |
| PF-013 | baixa | `maquinas/farmers_novo.ts`: o Creme de Baga Brilhante pedia o efeito `glowing`, que o Bedrock não tem (erro engolido) | corrigido (fase 2): linha tirada e limitação escrita |
| PF-014 | baixa | Ícone do corante verde não existia no Catálogo (quadrado roxo e preto) | corrigido (fase 2) |
| PF-015 | baixa | `cl:estacao_modificacao` rodava um tick que não faz nada, para sempre | corrigido (fase 2) |
| PF-016 | baixa | 28 receitas de armadura (Mekanism e Aço Sombrio) com uma letra sem uso (`T`): aviso do motor a cada abertura do mundo | corrigido (fase 2) no gerador |
| PF-017 | baixa | O Minerador Digital oferecia o bloco de luz invisível como minério (`mekanism_utilidades.ts`) | corrigido (fase 2) |
| PF-018 | média | Ao montar numa aeronave ou no banquinho aparecia a chave crua `action.hint.exit.cl:biplano`; 9 entidades sem nome (a morte por elas mostrava o id) | corrigido (fase 2) |
| PF-019 | baixa | 3 missões da Lua diziam "Derrotar monstros" quando só os evoluídos contam (`missoes/diario.ts`) | corrigido (fase 2) |
| PF-020 | média | Nada no build conferia referências entre arquivos: foi o que deixou o PF-011 passar por 40 versões | corrigido (fase 2): `tools/validar.mjs` no build |
| PF-021 | **crítica** | No mapa pronto não existia nada do que o mundo infinito põe por features: corindo, jaspe, xisto, ilhas e geodos de slime, hortas, plantas selvagens. Uns 720 itens e 11 missões sem caminho | corrigido (fase 3): `scripts/mundo/natural.ts`, peneira e masmorra funda; testes `natural` e `relevo_plano` |
| PF-022 | alta | `mundo/masmorra_yung.ts`: a Masmorra dos Esqueletos não aparecia no mapa pronto, e a missão dela era impossível | corrigido (fase 3), teste `relevo_plano` |
| PF-023 | alta | Peneira com malha: a terra não dava mais pedrinha (a única fonte de pedregulho no começo), e o importador deixou de fora lama, Cascalho do Nether e Pedra do End | corrigido (fase 3): `tools/importar-ens.py` |
| PF-024 | alta | Quebrar a peneira apagava a malha; a próxima peneira posta ali já vinha com ela | corrigido (fase 3), teste `peneira_malhas` |
| PF-025 | baixa | A Peneira Automática gastava 1 E por ciclo com um baú que só tinha outra coisa | corrigido (fase 3), teste `peneira_malhas` |
| PF-026 | média | O Catálogo mostrava só a tabela sem malha, e a dica do Cascalho do Nether levava a uma peneira que não o aceitava | corrigido (fase 3) |
| PF-027 | média | Os baús que o script põe no mapa pronto não faziam os sorteios a mais do mundo infinito: artefatos, semente do Lírio Ender e o armamento da pirâmide nunca saíam | corrigido (fase 3): `sortearBau` em `util/aleatorio.ts` |
| PF-028 | média | 4 pares de receitas com a mesma entrada: uma das duas nunca saía | corrigido (fase 3): uma mudou, três ganharam prioridade; o validador passou a acusar |
| PF-029 | alta | O Gerador de Monstros Energizado (Ender IO) nunca teve receita, desde a 1.20.0; a missão `eio_gerador` não tinha como ser feita | corrigido (fase 3) no importador |
| PF-030 | média | Osso Venenoso e Osso de Blaze sem receita: na Mesa de Fundição faltava a parte de mergulhar ossos | corrigido (fase 3), teste `mesa_fundicao` |
| PF-031 | alta | A Mesa de Fundição aceitava qualquer item e guardava só o nome: uma ferramenta gasta voltava nova, e uma encantada voltava sem encantos | corrigido (fase 3), teste `mesa_fundicao` |
| PF-032 | média | Bolas de slime de quatro cores sem fonte no mapa pronto; cobalto só no Nether; zinco quebrado sem uso na Roda de Trituração | corrigido (fase 3) |
| PF-033 | alta | Moinho SAG: carvão, quartzo e pó de blaze moídos e refeitos rendiam até 2 vezes por volta, sem fim (e com sobra de energia) | corrigido (fase 3), teste `moinho` |
| PF-034 | média | Moinho SAG: a esfera multiplicava a saída também nas receitas em que o mod só melhora a chance do extra (pedra luminosa, quartzo, arenito, lã...) | corrigido (fase 3), teste `moinho` |
| PF-035 | baixa | Quatro máquinas do Mekanism fora do Catálogo (Centrífuga, Ativador Solar, Nucleossintetizador, Liquidificador) | corrigido (fase 3) |
| PF-036 | média | Pele e carne de coelho sem fonte (nenhum animal nasce no deserto) | corrigido (fase 3): coelho nas cápsulas |
| PF-037 | **crítica** | Itens com algo que a API não descreve voltavam vazios ou comuns: bolsa, shulker, poção, flecha com efeito, estandarte, cama, livro escrito, armadura enfeitada (Túmulo, corpo reserva, mochilas, baús grandes, Cesto, móveis, baús do Tinkers) | corrigido (fase 4): `scripts/util/cofre.ts` guarda a cópia exata; testes `guardar_igual`, `guardar_grande`, `guardar_corpo` |
| PF-038 | **crítica** | Túmulo, corpo, mochila ou baú grande cheios de ferramentas passavam do limite de texto do jogo (32.767 letras): dava erro depois de tirar os itens, e tudo sumia | corrigido (fase 4): texto em pedaços (`lerJson`/`gravarJson`) e a ordem agora é guardar, gravar e só então tirar; teste `guardar_grande` |
| PF-039 | **crítica** | A ferramenta Vinculada à Alma ficava só na memória: sair do jogo na tela de morte a perdia para sempre | corrigido (fase 4): `cl:almas:<jogador>`; teste `guardar_corpo` |
| PF-040 | **crítica** | Quebrar o Cesto apagava tudo o que ele tinha juntado | corrigido (fase 4), teste `guardar_igual` |
| PF-041 | **crítica** | Coleta, Ímã, Fundição Automática, Reposição e Reabastecer da mochila trocavam item encantado, gasto ou com coisa dentro por um novo e vazio | corrigido (fase 4): só item comum entra por elas |
| PF-042 | alta | Ao acordar num corpo reserva com o inventário ocupado, os itens do corpo saíam em dobro | corrigido (fase 4) em `util/itens.ts` |
| PF-043 | alta | Garrafas de vidro no Condensador sumiam ou viravam água salgada (a garrafa do jogo não empilha) | corrigido (fase 4): saem com a água do condensador, `blocos/condensador.ts`, teste `sobrevivencia` |
| PF-044 | alta | Raio Trator a Laser e suprimentos de fornecimento entregavam o item em dobro | corrigido (fase 4) em `mekanism_nuclear.ts` e `mundo/nave.ts` |
| PF-045 | alta | Fechar o mundo durante a decolagem perdia para sempre a missão e a Sacola Lendária, e deixava a tela travada na câmera | corrigido (fase 4) em `mundo/decolagem.ts`: conta por jogador, teste `decolagem` |
| PF-046 | alta | Fechar o mundo nos primeiros segundos deixava o mapa sem o avião | corrigido (fase 4) em `mundo/nave.ts`, teste `aviao_retomado` |
| PF-047 | alta | A cápsula caía em cima de baú, máquina ou parede e apagava o que estava lá; os meteoros também | corrigido (fase 4) em `mundo/capsulas.ts` e `mundo/extras.ts`, teste `capsula` |
| PF-048 | média | Fechar o mundo durante a queda perdia a cápsula por 10 dias; e só o primeiro jogador a chegar ganhava a missão | corrigido (fase 4), teste `capsula` |
| PF-049 | média | A névoa da tempestade ficava para sempre em quem saía no meio dela ou ia para a Lua | corrigido (fase 4) em `mundo/tempestade.ts` |
| PF-050 | média | Barril de madeira parava em 100% sem virar terra (restos de 0,1) | corrigido (fase 4) em `blocos/barril.ts`, teste `sobrevivencia` |
| PF-051 | média | Poção com efeito tirava sede como água salgada, e máquinas a gastavam como garrafa de água | corrigido (fase 4): `idParaReceita`, teste `sobrevivencia` |
| PF-052 | média | Monstro solto por item ou máquina (frasco de alma, laço, balde, spawner elétrico) e os filhotes do slime sumiam de dia | corrigido (fase 4), teste `slime_dia` |
| PF-053 | média | Parte dos ovos sumia quando a pilha era solta ou o mundo reabria | corrigido (fase 4) em `jogador/fome.ts`, teste `sobrevivencia` |
| PF-054 | média | O Diário cobrava os itens de novo se a Caixa de Entrega já tivesse entregado com a tela aberta | corrigido (fase 4) em `missoes/progresso.ts`, teste `entrega_dupla` |
| PF-055 | média | Prêmio que não empilha saía pela metade (missão do foguete: 2 baldes, vinha 1), e prêmio com a mochila cheia acima do teto do mundo dava erro e se repetia | corrigido (fase 4): `emPilhas` e salvar antes de dar, teste `entrega_dupla` |
| PF-056 | baixa | Tigela do Camel Pack sumia com a mochila cheia; Condensador Avançado gastava energia sem ter onde pôr o 2º balde; o Organizador tirava itens da fornalha | corrigido (fase 4), teste `sobrevivencia` |
| PF-057 | baixa | A história dizia que o Condensador vinha no baú do avião; o Catálogo em inglês mostrava "água"; comentários citavam o escorpião | corrigido (fase 4) |
