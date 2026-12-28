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
| 1. Estrutura | em andamento (varredura feita, falta corrigir os filhotes) |
| 2. Referências cruzadas (validador em `tools/`) | falta |
| 3. Receitas e progressão | falta |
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

## Achados

Estado: `aberto`, `corrigido` (com o commit da fase) ou `descartado`.

| ID | Gravidade | O que é | Estado |
|---|---|---|---|
| PF-001 | alta | `enderman_bebe` e `esqueleto_errante_bebe` usam `format_version` 1.26.50: na 26.30.5 o motor recusa os dois ("no parser available for version 1.26.50") | aberto |
| PF-002 | alta | Segunda cópia do pack no mundo avisa, mas os sistemas continuam rodando em dobro (`scripts/main.ts`) | aberto |
| PF-003 | média | `/cl:diagnostico` não mede 28 tipos de bloco com tick | aberto |
| PF-004 | baixa | 17 nomes de dados salvos fora da seção 9 da passagem | aberto |
| PF-005 | baixa | Passagem diz sede mínima 0,03; o jogo usa 0,05 | aberto |
| PF-006 | baixa | Passagem e CLAUDE.md não dizem que as 525 receitas `hc_*` são refeitas pelo build | aberto |
| PF-007 | média | Filhotes derivados de arquivos da Mojang sem crédito no `CREDITOS.md` | aberto |
| PF-008 | baixa | `README.md`, `docs/pendencias.md` e `package.json` com texto velho | aberto |
