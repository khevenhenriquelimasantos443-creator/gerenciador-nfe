# Amazônia: Lendas e Sobrevivência — plano do add-on

Add-on de sobrevivência para Minecraft Bedrock (26.30+), ideia nossa, separado do Pouso Forçado.
Prefixo dos IDs: `am:` (nunca mudar depois que sair a primeira versão).

## A ideia em uma frase

Você chega de barco no meio da floresta amazônica com quase nada. Para sobreviver, precisa aprender com a
floresta e com os ribeirinhos. Quem desmata sem limite desperta a ira do Curupira.

## Pilares

1. **A floresta é viva**: muita coisa para coletar (açaí, castanha, cupuaçu, guaraná, mandioca, látex), bichos
   brasileiros e um clima úmido que pesa na sobrevivência.
2. **Equilíbrio da floresta**: cada árvore derrubada sem replantar soma "ira" no Curupira. Replantar, plantar
   mudas nativas e não caçar filhotes diminui. Com ira alta, a mata reage: trilhas que enganam, bichos bravos e,
   no fim, o próprio Curupira aparece.
3. **Lendas como chefes e eventos**: Iara no rio, Boto nas noites de festa, Saci que rouba itens, Mapinguari como
   chefe final. São todas do folclore brasileiro, de domínio público.
4. **Progressão por expedição**: da beira do rio até as cabeceiras. Cada etapa libera ferramentas, comidas e
   receitas novas pelo **Diário da Expedição** (missões, como no Pouso Forçado).
5. **Celular primeiro**: nada de varrer a área toda a cada tick. Os efeitos rodam por jogador, a cada poucos
   segundos, e os sistemas ficam de fora do que estiver longe.

## Começo do jogo

- O mundo é normal (infinito), em sobrevivência. Ao entrar pela primeira vez, a tela escurece com o texto
  "Subindo o rio..." e o script procura uma selva perto (testa o bioma em pontos cada vez mais longe). O jogador
  desce na margem, com uma canoa, um remo, um facão, um pouco de farinha e o Diário da Expedição.
- Se não achar uma selva em ~3.000 blocos, o jogador fica onde está e o Diário avisa (a floresta pode vir do
  próprio add-on mais para a frente, se for preciso).

## Sobrevivência

- **Umidade e calor**: na selva, de dia e sem sombra, você cansa mais rápido (fome cai um pouco mais). Rede de
  dormir e abrigo de palha protegem. Chuva constante na estação chuvosa.
- **Mosquitos**: à noite perto de água parada, picadas dão fraqueza leve. Repelente de andiroba e mosquiteiro
  resolvem.
- **Comida da floresta**: farinha de mandioca, tucupi, tacacá, açaí com farinha, peixe assado na folha
  (pirarucu, tambaqui), castanha, cupuaçu. Cada uma com um efeito pequeno.
- **Água**: beber do rio direto dá chance de mal-estar; ferver em panela de barro resolve.

## Conteúdo por fase

| Fase | O que entra |
| --- | --- |
| **1. A margem** | Diário da Expedição e missões; chegada de barco; facão; açaí, castanha, cupuaçu, guaraná e mandioca (plantas e itens); farinha; rede de dormir; abrigo de palha. |
| **2. Bichos** | Arara, capivara, onça-pintada, preguiça, macaco-prego, boto, piranha, pirarucu, sucuri, poraquê. Pesca com arpão e matapi. |
| **3. Equilíbrio e Curupira** | Medidor de ira da floresta, mudas nativas, reações da mata, o Curupira (evento e chefe). |
| **4. Ribeirinhos** | Comunidade na beira do rio (estrutura), trocas, canoa a motor, farinheira (máquina de farinha), casa de farinha. |
| **5. Lendas** | Iara, Boto (noites de festa junina), Saci, Cobra Grande. |
| **6. Cabeceiras** | Bioma de tepui/serra, cachoeiras, Mapinguari (chefe final), troféus. |

## Regras do projeto

- Toda mecânica nova ganha missões no Diário.
- Artes: pedidas ao AI Studio "uma por uma, sem código que desenha", em lotes de 8 a 10, e aplicadas só depois
  de você aprovar (como no Pouso Forçado). Enquanto a arte não chega, o item usa a textura parecida do jogo.
- Créditos em `CREDITOS.md`.
- Cada versão: `VERSAO` em `scripts/config.ts`, versão nos três manifests (`tools/versao.py`), "Novidades" no README, `npm run build`.

## Estado (1.7.0)

Prontos: chegada, Diário (116 missões), bichos, Curupira e ira, ribeirinhos, lendas, Cabeceiras e Mapinguari, artes próprias,
o pacote 1 (plantas, água e sede, mosquitos, estações, rede, tapiri, festa junina, sons próprios),
o pacote 2 (Matinta Pereira, panema e banho de cheiro, Boitatá, Anhangá, vitória-régia, café, Histórias da Mata)
o pacote 3 (geoglifos, urnas e muiraquitã, terra preta, aldeia da copa, kits de ponte e de casa na árvore),
o pacote 4 (tucano, tamanduá, ariranha, jacaré-açu, sapo e zarabatana, vaga-lumes, tambaqui, cupinzeiro e Caderno de Campo)
o pacote 5 (Serra, gruta e cachoeiras, galo-da-serra, gavião-real, Capelobo, Manto do Gavião, bromélia e máscaras de parede)
o pacote 6 (Cobra Norato, Encante, Ipupiara, tarrafa, peixe-boi, tartaruga, arraia e Cuia Encantada)
e o pacote 7 (seringal, látex e defumador, botas, poronga, bola, cutia, anta, surucucu, uirapuru, Mãe da Seringueira e Onça-boi).

**Sem monstros do Minecraft no mundo normal** (pedido do dono, 1.5.0): `tools/gerar-sem-monstros.py` troca as regras de nascimento.
Por isso a linha vem da palha.

**Testado no servidor oficial 1.26.71** com jogador simulado (`tools/teste/rodar.py`): bichos do pacote 4, zarabatana, ceva, chegada, vila, geoglifo, urnas, aldeia da
copa, kits, a busca do chão, Cabeceiras (cachoeiras e gruta), Capelobo, manto, máscaras, a noite sem monstros, tarrafa,
bichos do rio, Norato, Encante, Ipupiara, seringal, látex, defumador, botas, poronga, bola, bichos do pacote 7 e Onça-boi. **Ainda sem teste de verdade:** as outras lendas, Mapinguari, festa, telas do Diário e tudo o que é
visual (só dá para ver no celular). Antes de cada versão: `python3 tools/conferir.py`.

**Prometido neste plano e ainda NÃO feito:**
- Nada pendente dos pacotes 1 a 7.

**O terreno do mapa:** o pack `TERRENO` (gerado por `tools/gerar-terreno.py`) troca os biomas do mundo normal por selva e serra
(`minecraft:replace_biomes`). Ele vai só dentro do `.mcworld`, nunca separado, para não mudar o terreno dos mundos dos jogadores.
Até a 1.4.1 o mapa usava o campo `BiomeOverride` do level.dat, que não aceita `replace_biomes` nem tem rio. A semente é fixa e escolhida
(`SEMENTE` em `tools/gerar-mundo.mjs`); se mudar, medir de novo `CABECEIRAS.mapa` em `scripts/config.ts`.

## Decisões

- Nome na loja: **Amazônia: Lendas e Sobrevivência**.
- Chefes e lendas **podem matar** (Curupira, Mapinguari, Cobra Grande...).
- Multijogador fica para depois: por enquanto tudo é pensado para um jogador.
- Bichos que o Curupira protege (onça, preguiça, macaco, boto, sucuri, poraquê) não soltam nada ao morrer; na fase 3,
  matar um deles soma ira.
