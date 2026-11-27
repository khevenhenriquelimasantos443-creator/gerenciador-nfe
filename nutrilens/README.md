# NutriLens — Fase 1 (MVP)

App de nutrição com IA focado no Brasil: tire foto do prato e veja calorias, macros e nota A–E.
Especificação completa em [SPEC.md](./SPEC.md).

**Stack:** Expo SDK 58 + React Native + TypeScript + Expo Router + NativeWind · Supabase (Auth, Postgres com RLS, Storage, Edge Functions) · RevenueCat (desligado por enquanto) · Claude (visão) via Edge Function.

## Onde está publicado

- **App web:** https://nutrilens-br.vercel.app (Vercel, projeto `nutrilens`, build a partir de `nutrilens/` com `vercel.json`)
- **Backend:** projeto Supabase `nutrilens` (`sgduvvjkwviqumgnhgxq`, São Paulo), com as migrations 1–6, a amostra de alimentos e as funções `analyze-meal`, `lookup-barcode` e `delete-account`

## O que tem nesta fase

| Passo | Onde |
| --- | --- |
| 1. Projeto Expo e estrutura | `app/`, `components/`, `lib/`, `supabase/`, `scripts/` |
| 2. Migrations com RLS | `supabase/migrations/` |
| 3. Importação da TACO | `scripts/import-taco.ts`, amostra em `scripts/data/` |
| 4. Onboarding + meta (Mifflin-St Jeor) | `app/(onboarding)/`, `lib/nutrition.ts` |
| 5. Abas Hoje, Diário, Câmera, Planos, Perfil | `app/(tabs)/` |
| 6. Edge Function `analyze-meal` | `supabase/functions/analyze-meal/` |
| 7. Busca, código de barras, água, peso | `app/busca.tsx`, `app/barcode.tsx`, `components/WaterCounter.tsx`, `app/peso.tsx` |
| 8. Paywall RevenueCat | `app/paywall.tsx`, `lib/purchases.ts`, `supabase/functions/revenuecat-webhook/` |

### Regras que o código garante

- **Números nutricionais vêm só de `foods`.** A IA devolve apenas `{nome, gramas_estimadas, confianca}`. Um trigger em `meal_items` recalcula kcal/macros a partir de `foods × gramas` e ignora qualquer valor enviado pelo app. O código de barras também passa por `foods`: o produto do Open Food Facts é gravado lá antes de o app usá-lo.
- **A chave da IA fica só no servidor** (segredo da Edge Function).
- **Limite de 3 fotos/dia no plano grátis**, contado de forma atômica no banco (`consumir_cota_ia`). Se a análise falhar, a foto volta para o saldo do dia.
- **`profiles.plano` não pode ser alterado pelo app** (permissão por coluna). Só o webhook do RevenueCat ou o service role mudam o plano.
- **RLS em todas as tabelas.** Cada usuário só vê os próprios dados; fotos ficam em bucket privado `meal-photos/{user_id}/`.
- **LGPD:** consentimento explícito no onboarding e "Apagar conta e dados" no Perfil (função `delete-account`).

## Variáveis de ambiente

**App — `nutrilens/.env`** (copie de `.env.example`; tudo aqui é público)

| Variável | Onde pegar |
| --- | --- |
| `EXPO_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | mesma tela (anon ou publishable key) |
| `EXPO_PUBLIC_PAYWALL_ENABLED` | `false` enquanto o app for gratuito |
| `EXPO_PUBLIC_REVENUECAT_IOS_KEY` / `_ANDROID_KEY` | RevenueCat → API keys (só quando ligar o paywall) |

**Segredos das Edge Functions** (Supabase → Edge Functions → Secrets, ou `npx supabase secrets set`)

| Segredo | Para quê |
| --- | --- |
| `ANTHROPIC_API_KEY` | obrigatório para a análise de fotos |
| `AI_MODEL` | opcional; padrão `claude-sonnet-5-5` |
| `AI_DAILY_LIMIT_FREE` | opcional; padrão `3` fotos/dia no plano grátis |
| `REVENUECAT_WEBHOOK_SECRET` | só quando ligar o paywall |

`SUPABASE_URL`, `SUPABASE_ANON_KEY` e `SUPABASE_SERVICE_ROLE_KEY` são injetadas automaticamente nas funções.

**Script de importação — `nutrilens/scripts/.env`** (só na sua máquina, nunca no git)

```
SUPABASE_URL=https://SEU-PROJETO.supabase.co
SUPABASE_SERVICE_ROLE_KEY=...
```

## Configurar o Supabase

```bash
cd nutrilens
npm install
npx supabase login
npx supabase link --project-ref SEU-PROJECT-REF
npx supabase db push                       # aplica as migrations
npx supabase functions deploy analyze-meal lookup-barcode delete-account
npx supabase functions deploy revenuecat-webhook --no-verify-jwt
npx supabase secrets set ANTHROPIC_API_KEY=...
```

Dados de exemplo (52 alimentos com porções caseiras): rode o conteúdo de `supabase/seed.sql` no SQL Editor.

No painel: **Authentication → URL Configuration** → adicione em *Redirect URLs* `exp://**`, `nutrilens://**` e a URL do app web. Para entrar com Google, ative o provedor em **Authentication → Providers → Google**. Para testar sem esperar e-mail, desligue *Confirm email* em **Authentication → Providers → Email**.

## Importar a TACO completa

1. Baixe a TACO 4ª edição (NEPA/Unicamp) e salve a planilha de composição como CSV (separador `;` ou `,`).
2. Rode:

```bash
npm run import:taco -- scripts/data/taco.csv
```

Opções: `--fonte TBCA`, `--porcoes arquivo.csv` (colunas `nome;descricao;gramas`), `--dry-run` (só valida) e `--sql` (gera SQL em vez de gravar). Reimportar é seguro: o upsert usa `(fonte, slug do nome)`, então a TACO oficial substitui os valores da amostra.

> A amostra em `scripts/data/taco-amostra.csv` traz valores aproximados da TACO, só para desenvolvimento. Para uso real, importe a planilha oficial.

## Testar no celular com o Expo Go

```bash
cd nutrilens
cp .env.example .env     # preencha URL e chave do Supabase
npm install
npx expo start
```

Instale o **Expo Go** (App Store / Play Store), leia o QR code do terminal com a câmera (iPhone) ou com o próprio Expo Go (Android). O celular e o computador precisam estar na mesma rede Wi-Fi; se não estiverem, use `npx expo start --tunnel`.

Roteiro de teste:

1. Crie uma conta e faça o onboarding. A meta calculada aparece no último passo.
2. Na aba **Hoje**, toque em **+** em uma refeição, busque "arroz" e adicione uma porção.
3. Toque no botão central da câmera, fotografe um prato e confira o resultado: ajuste as gramas, troque um alimento e salve.
4. Na câmera, toque em **Código** e leia a embalagem de um produto.
5. Registre água (copos) e peso (Perfil → Peso e medidas).
6. No **Diário**, abra um dia anterior, edite ou duplique uma refeição.

**Limitações do Expo Go:** o RevenueCat roda em modo de prévia (ofertas simuladas). Compra real exige um development build (`npx eas-cli build --profile development`). Login com Apple no Expo Go usa o bundle `host.exp.Exponent`.

## Versão web

```bash
npm run build:web        # gera dist/ (SPA estática)
```

Publique a pasta `dist/` em qualquer hospedagem estática, com fallback de rotas para `index.html`. No navegador do celular a câmera funciona em HTTPS. Se a leitura de código de barras não funcionar, dá para digitar o número.

## Comandos

```bash
npm run lint        # ESLint (expo lint)
npm run typecheck   # TypeScript
npm test            # testes do cálculo de metas e do importador TACO
npm run seed:sql    # regera supabase/seed.sql a partir da amostra
```
