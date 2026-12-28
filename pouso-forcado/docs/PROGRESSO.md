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
| 3. Receitas e progressão | em andamento |
| 4. Sobrevivência e missões | falta |
| 5. Máquinas, energia e armazenamento | falta |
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

## Achados

Estado: `aberto`, `corrigido` (com o commit da fase) ou `descartado`.

| ID | Gravidade | O que é | Estado |
|---|---|---|---|
| PF-001 | alta | `enderman_bebe` e `esqueleto_errante_bebe` usam `format_version` 1.26.50: na 26.30.5 o motor recusa os dois ("no parser available for version 1.26.50") e 1 em 3 adultos sumia ao nascer | corrigido (fase 1) |
| PF-002 | alta | Segunda cópia do pack no mundo avisa, mas os sistemas continuam rodando em dobro (`scripts/main.ts`) | aberto |
| PF-003 | média | `/cl:diagnostico` não mede 28 tipos de bloco com tick | aberto |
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
