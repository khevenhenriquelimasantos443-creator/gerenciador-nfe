# Artes aprovadas (ícones, comidas, Galacticraft e os 555 ícones novos)

Os scripts desta pasta gravam PNG 16×16 em `RP/textures/items/cl/` e `RP/textures/blocks/cl/`:

- `gerar-artes.mjs`: mochilas, melhorias das mochilas, lingotes, blocos de liga, pedregulho comprimido e algumas ferramentas;
- `gerar-comidas.mjs`: águas e comidas;
- `gerar-galacticraft.mjs`: placas, tanques de oxigênio, foguete, minérios e blocos lunares;
- `gerar-rodada2-blocos-lote2.mjs` (1.60.5): ícones dos blocos 26 a 50, menos dínamo, espremedor e folha infestada;
- `gerar-rodada2-blocos-lote1.mjs` (1.60.4): ícones dos blocos 1 a 25 (AI Studio, em `RP/textures/items/cl/arte/blocos/`);
- `gerar-rodada2-parte1.mjs` (1.60.2): motor da nave e 10 sementes (pedido em `docs/icones-refazer-2`);
- `gerar-artes-chatgpt-95.mjs` (1.60.1): 95 ícones que ainda eram do ChatGPT, trocados pela versão do AI Studio ou do
  Antigravity;
- `gerar-mobs.mjs` (1.60.0): as texturas dos 10 mobs do pack (`RP/textures/entity/cl/`). Rode de novo depois de
  `tools/gerar-vila-lunar.py`, que também grava a textura do Aldeão Lunar;
- `gerar-artes-555.mjs` (1.55.1): os 555 ícones da lista `docs/icones-refazer` (gerados por fórmula, HarvestCraft 2 e os desenhados por script).

Os caminhos foram ajustados de `cl/c/` para `cl/arte/`: o `gerar-conteudo.mjs` reescreve `cl/c/` (ícones gerados) em todo build, e `cl/arte/` é a camada de arte desenhada, que o `aplicar-icones.mjs` liga sozinho aos itens e blocos.

Foram rodados uma vez (`node tools/artes/<script>.mjs`, na pasta `pouso-forcado`) e os PNG foram para o repositório.
**Não** fazem parte do `npm run build`, para o build não apagar um ícone que você trocar depois.
As animações (flipbooks) e as texturas das máquinas vêm de `tools/gerar-artes-aprovadas.mjs`, que roda no build.

## Photoshop (1.62.0)
- `photoshop/RP/...`: os 1.028 ícones desenhados no Photoshop e aplicados (pedido em `docs/prompt-photoshop/`). Não há
  script: são os PNGs prontos, no mesmo caminho do pacote. `photoshop/MANTIDOS.txt` lista os 25 que ficaram com o
  desenho antigo. Se rodar de novo um script antigo desta pasta que grave nos mesmos caminhos, copie estes de volta.
- `photoshop/RP/textures/entity/cl/` (1.62.1): texturas de 8 mobs pintadas no Photoshop (múmia, faraó, aldeão lunar,
  escorpião, robô minerador e os 3 slimes, translúcidos). Elas valem mais que as do `gerar-mobs.mjs`: se rodar esse
  script de novo, copie estas de volta. O golem de areia e o Robit continuam com as do `gerar-mobs.mjs`.
