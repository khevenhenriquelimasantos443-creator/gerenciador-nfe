# Esboço — App de Nutrição com IA (tipo Foodvisor)

Nov 27, 2026 · @Keven

## Visão geral

App mobile de nutrição com IA: o usuário tira foto do prato e recebe calorias, macros e uma nota de qualidade em segundos. Nome provisório: **NutriLens** (trocar à vontade).

- **Público:** brasileiros de 18–45 anos que querem emagrecer, ganhar massa ou comer melhor, sem paciência pra digitar tudo.
- **Plataformas:** iOS e Android (um único código), com versão web leve para nutricionistas.
- **Diferenciais vs Foodvisor:**
  - Base de alimentos brasileira (TACO/TBCA) e pratos típicos (PF, feijoada, açaí, coxinha, marmita).
  - Registro por foto, voz, texto livre e código de barras, todos com IA.
  - Preço em real e plano gratuito que já inclui algumas fotos por dia.
  - Assistente de IA em chat que conhece o histórico do usuário.
  - Painel para nutricionistas acompanharem pacientes (B2B).

## Funcionalidades com paridade Foodvisor

Tudo que o Foodvisor oferece hoje entra no app, com as mesmas regras de negócio básicas.

| Funcionalidade | O que faz | Plano |
| --- | --- | --- |
| Reconhecimento por foto | Foto do prato → lista de alimentos, porção estimada (g), kcal e macros; usuário confirma ou corrige | Free (limite/dia) + Premium |
| Diário alimentar | Café, almoço, lanche, jantar e extras; total do dia vs meta | Free |
| Busca manual | Busca na base de alimentos, favoritos, recentes, porções caseiras (colher, concha, fatia) | Free |
| Leitor de código de barras | Escaneia embalagem e puxa tabela nutricional | Free |
| Metas personalizadas | Onboarding (peso, altura, idade, sexo, atividade, objetivo) → meta de kcal e macros via Mifflin-St Jeor | Free |
| Nota nutricional | Cada refeição/alimento recebe nota A–E e dica de melhoria | Free |
| Micronutrientes | Fibras, açúcar, sódio, vitaminas e minerais por dia | Premium |
| Peso e medidas | Registro de peso, cintura, % gordura; gráfico de evolução | Free |
| Água | Contador de copos com meta diária | Free |
| Atividade física | Sincroniza Apple Health / Health Connect; soma kcal gastas | Free |
| Receitas | Biblioteca de receitas com macros, filtro por objetivo | Premium |
| Planos alimentares | Cardápio semanal gerado conforme meta e restrições | Premium |
| Jejum intermitente | Timer com protocolos 12:12, 16:8, 18:6 | Premium |
| Lições diárias | Conteúdos curtos sobre hábitos e nutrição | Premium |
| Coach / nutricionista | Chat com profissional humano | Premium+ |
| Amigos | Adicionar amigos e acompanhar metas juntos | Free |
| Lembretes | Notificações de refeição, água e pesagem | Free |

## Funcionalidades extras

O que o Foodvisor não tem e vira diferencial. As 4 primeiras entram já no MVP.

1. **Registro por voz e texto livre:** "comi 2 ovos mexidos e um pão francês" → IA separa os itens e calcula.
2. **Base brasileira:** TACO + TBCA + Open Food Facts BR, com pratos típicos e porções de restaurante/marmita.
3. **Assistente de IA (chat):** responde "o que posso jantar com 600 kcal?", analisa a semana e sugere ajustes.
4. **Foto antes/depois do prato:** desconta o que sobrou e registra só o que foi comido.
5. **Cardápio de restaurante:** foto do cardápio → ranking das opções que cabem na meta.
6. **Lista de compras:** gerada a partir do plano alimentar, com estimativa de custo em R$.
7. **Despensa/geladeira:** foto dos ingredientes → receitas possíveis com o que tem em casa.
8. **Gamificação:** sequência de dias (streak), conquistas, desafios semanais com amigos.
9. **Relatório em PDF:** semanal/mensal, pronto pra enviar ao nutricionista ou médico.
10. **Painel do nutricionista (web):** acompanha pacientes, ajusta metas, envia plano e mensagens.
11. **Restrições e alergias:** alerta quando o alimento escaneado tem glúten, lactose, amendoim etc.
12. **Modo treino:** metas diferentes em dia de treino e de descanso; integração com Strava.
13. **Widgets e Apple Watch / Wear OS:** kcal restantes e água na tela inicial.
14. **Modo offline:** diário e busca funcionam sem internet; sincroniza depois.

## Telas e navegação

Navegação por barra inferior com 5 abas; o botão central abre a câmera direto.

| Aba | Telas principais |
| --- | --- |
| Hoje | Anel de kcal restantes, barras de macros, refeições do dia, água, passos |
| Diário | Calendário, histórico por dia, editar/duplicar refeição |
| + (Câmera) | Foto → resultado da IA → ajuste de porção → salvar; atalhos para voz, texto, código de barras e busca |
| Planos | Plano alimentar, receitas, jejum, lista de compras, lições |
| Perfil | Metas, peso/medidas, gráficos, conquistas, amigos, assinatura, configurações, exportar PDF |

Telas fora das abas:

- Onboarding (8–10 passos: objetivo, dados, atividade, restrições, meta calculada, paywall)
- Login/cadastro (e-mail, Google, Apple)
- Chat com assistente de IA (ícone flutuante na aba Hoje)
- Detalhe do alimento (nota A–E, macros, micros, alternativas melhores)
- Paywall / planos

## Stack e arquitetura

Recomendação: Expo (React Native) + Supabase + API de visão, porque dá iOS e Android com um código só e quase nada de servidor pra manter.

| Camada | Escolha | Função |
| --- | --- | --- |
| App mobile | Expo + React Native + TypeScript, Expo Router | Telas, câmera, notificações |
| Estado/dados no app | TanStack Query + Zustand; SQLite local (offline) | Cache e modo offline |
| UI | NativeWind (Tailwind) + gráficos com Victory Native | Visual e gráficos |
| Backend | Supabase (Postgres, Auth, Storage, Edge Functions) | Usuários, diário, fotos, regras |
| IA de visão | Modelo multimodal (Claude ou Gemini) via Edge Function | Foto → alimentos + porções |
| IA de texto/voz | Speech-to-text (Whisper ou nativo) + LLM | Voz/texto → itens; chat assistente |
| Base de alimentos | TACO + TBCA + Open Food Facts importadas no Postgres, busca com pg\_trgm | Valores nutricionais |
| Assinaturas | RevenueCat (App Store + Google Play) | Paywall e planos |
| Saúde | Apple HealthKit + Android Health Connect | Passos, treinos, peso |
| Painel nutricionista | Next.js na Vercel, mesmo Supabase | Web B2B |
| Observabilidade | Sentry + PostHog | Erros e métricas de uso |

Regra de ouro: a chave da API de IA nunca fica no app; o app chama a Edge Function, que valida o usuário, o limite do plano e só então chama o modelo.

## Modelo de dados

Tabelas principais no Postgres (Supabase), todas com Row Level Security por `user_id`.

| Tabela | Campos principais |
| --- | --- |
| profiles | id, nome, sexo, nascimento, altura\_cm, nivel\_atividade, objetivo, restricoes\[\], plano (free/premium) |
| goals | user\_id, kcal, proteina\_g, carbo\_g, gordura\_g, agua\_ml, peso\_meta\_kg, vigente\_desde |
| foods | id, nome, marca, fonte (TACO/TBCA/OFF/usuario), codigo\_barras, kcal\_100g, prot, carb, gord, fibra, acucar, sodio, micros (jsonb), nota (A–E) |
| food\_portions | food\_id, descricao ("1 concha"), gramas |
| meals | id, user\_id, data, tipo (cafe/almoco/lanche/jantar/extra), foto\_url, origem (foto/voz/texto/barcode/manual) |
| meal\_items | meal\_id, food\_id, gramas, kcal, prot, carb, gord, confianca\_ia |
| weight\_logs | user\_id, data, peso\_kg, cintura\_cm, gordura\_pct |
| water\_logs | user\_id, data, ml |
| activities | user\_id, data, tipo, kcal, fonte (health/strava/manual) |
| recipes | id, titulo, ingredientes (jsonb), modo\_preparo, macros, tags |
| meal\_plans | user\_id, semana, itens (jsonb) |
| fasting\_sessions | user\_id, inicio, fim, protocolo |
| ai\_usage | user\_id, data, tipo, qtd (controle de limite do plano free) |
| friendships / achievements | relações sociais e conquistas |
| nutritionist\_patients | nutri\_id, paciente\_id, status |

## Pipeline de IA de reconhecimento

A IA identifica os alimentos e estima gramas; os números nutricionais vêm sempre da base de dados, nunca inventados pelo modelo.

1. App comprime a foto (máx. 1024 px, JPEG \~80%) e envia para o Storage.
2. Edge Function `analyze-meal` confere login e limite diário em `ai_usage`.
3. Chama o modelo multimodal com prompt fixo pedindo JSON: `[{nome, gramas_estimadas, confianca}]`, contexto "culinária brasileira".
4. Para cada item, busca o alimento mais parecido em `foods` (pg\_trgm + sinônimos); se não achar, marca como "revisar".
5. Calcula kcal e macros = valores por 100 g × gramas.
6. Calcula a nota A–E da refeição (fibra, proteína, açúcar, sódio, gordura saturada, ultraprocessado).
7. Devolve ao app; usuário ajusta porções com slider e confirma.
8. Correções do usuário são salvas para melhorar prompts e sinônimos no futuro.

Metas de qualidade: resposta em menos de 5 s e acerto do alimento principal acima de 85% em pratos comuns. Voz e texto usam o mesmo fluxo a partir do passo 3, trocando a imagem por texto.

## Monetização

Modelo freemium com assinatura; os preços abaixo são sugestão inicial para testar.

| Plano | Preço sugerido | Inclui |
| --- | --- | --- |
| Grátis | R$ 0 | Diário, busca, código de barras, 3 fotos/dia, água, peso |
| Premium | R$ 19,90/mês ou R$ 119,90/ano | Fotos e voz ilimitadas, micros, assistente IA, receitas, planos, jejum, PDF |
| Premium + Nutri | R$ 79,90/mês | Premium + chat com nutricionista parceiro |
| Painel Nutri (B2B) | R$ 49,90/mês por profissional | Até 30 pacientes no painel web |

Teste grátis de 7 dias no Premium, oferecido no fim do onboarding. Referência: no Foodvisor o plano grátis só tem registro manual (sem foto por IA) e o Premium mensal custa US$ 14,99 ([fonte](https://nutriscan.app/blog/posts/foodvisor-pricing-2026-free-vs-premium-coaching-a7ea4512a0)), então liberar algumas fotos no grátis já é diferencial.

## Roadmap por fases

Começar pequeno: o MVP precisa provar que a foto funciona bem com comida brasileira.

1. **Fase 1 — MVP (6–8 semanas):** onboarding + metas, login, diário, busca na base TACO/TBCA, código de barras, foto com IA, água, peso, paywall RevenueCat.
2. **Fase 2 — Engajamento (4–6 semanas):** voz/texto livre, assistente de IA, nota A–E, lembretes, streak e conquistas, integração Health.
3. **Fase 3 — Premium completo (6 semanas):** receitas, planos alimentares, lista de compras, jejum, micronutrientes, relatório PDF, modo offline.
4. **Fase 4 — Escala e B2B:** painel do nutricionista, chat com nutri, cardápio de restaurante, despensa, widgets e relógio, amigos e desafios.

Pontos de atenção: LGPD (dados de saúde são sensíveis: consentimento explícito, opção de apagar conta), aviso de que o app não substitui profissional de saúde, e custo da IA por foto (controlar pelo limite do plano grátis).

## Prompt pronto para o Claude Code

Exporte este doc em Markdown, salve como `SPEC.md` na raiz do projeto e cole o prompt abaixo.

```markdown
Leia o arquivo SPEC.md inteiro. Ele descreve o app NutriLens, um app de nutrição com IA parecido com o Foodvisor, focado no Brasil.

Quero que você construa a FASE 1 (MVP) do roadmap, seguindo a stack da seção "Stack e arquitetura":
- Expo + React Native + TypeScript + Expo Router + NativeWind
- Supabase (Auth, Postgres com RLS, Storage, Edge Functions)
- RevenueCat para assinatura

Passo a passo:
1. Crie o projeto Expo e a estrutura de pastas (app/, components/, lib/, supabase/).
2. Crie as migrations SQL das tabelas da seção "Modelo de dados" com RLS por user_id.
3. Crie um script para importar a tabela TACO (CSV) para a tabela foods.
4. Implemente onboarding com cálculo de meta (Mifflin-St Jeor + fator de atividade + objetivo).
5. Implemente as 5 abas da seção "Telas e navegação" (Hoje, Diário, Câmera, Planos como placeholder, Perfil).
6. Implemente a Edge Function analyze-meal seguindo o "Pipeline de IA" (a chave da IA fica só no servidor; limite de 3 fotos/dia no plano grátis).
7. Implemente busca manual, código de barras (expo-camera + Open Food Facts), água e peso.
8. Adicione o paywall com RevenueCat.

Regras:
- Textos da interface em português do Brasil.
- Valores nutricionais sempre vêm da tabela foods, nunca do modelo de IA.
- Antes de começar, me mostre o plano de arquivos e as variáveis de ambiente que vou precisar criar.
- Ao final de cada passo, rode o lint e me diga como testar no celular com o Expo Go.
```
