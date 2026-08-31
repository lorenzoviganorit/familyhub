# 🏡 FamilyHub

App web per la gestione familiare condivisa. Responsive, mobile-first, con notifiche Telegram.

## Tech Stack

- **Next.js 16** + TypeScript + Tailwind CSS
- **Supabase** (PostgreSQL + Auth + Realtime)
- **Telegram Bot API** per notifiche
- **Vercel** per deploy + cron jobs
- **PWA** installabile da home screen

## Funzionalità

- 📅 **Calendario condiviso** — appuntamenti, ricorrenze, promemoria
- 🛒 **Lista della spesa** — categorie con colori/icone, ordinamento per supermercato
- ✅ **Cose da fare** — categorie, scadenze, archivio completati
- 🍽️ **Ristoranti** — nome, link Maps, note, visitato/da visitare
- ✈️ **Viaggi** — posti da visitare con link Maps
- 👨‍🍳 **Ricette** — link a Instagram / Giallo Zafferano
- 🤖 **Notifiche Telegram** — promemoria automatici

## Setup

### 1. Supabase (schema dedicato su progetto esistente)

> ⚠️ Questo progetto usa lo schema `familyhub` (non `public`) per coesistere con altri progetti sullo stesso database Supabase.

1. Apri il tuo progetto Supabase esistente
2. Vai su **SQL Editor** ed esegui il file `supabase/migrations/001_initial_schema.sql`
   - Crea lo schema `familyhub` con tutte le tabelle, RLS e dati iniziali
3. **Esponi lo schema custom via API** — vai su **Settings > API > Exposed schemas** e aggiungi `familyhub` alla lista (accanto a `public`)
4. In **Settings > API**, copia:
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY`
5. In **Authentication > URL Configuration**, aggiungi il redirect URL:
   - `https://tuodominio.vercel.app/auth/callback`
   - `http://localhost:3000/auth/callback` (per dev)

### 2. Telegram Bot

1. Parla con [@BotFather](https://t.me/BotFather) su Telegram
2. Invia `/newbot` e segui le istruzioni
3. Copia il token → `TELEGRAM_BOT_TOKEN`
4. Dopo il deploy, configura il webhook:
   ```
   https://api.telegram.org/bot<TOKEN>/setWebhook?url=https://tuodominio.vercel.app/api/telegram/webhook
   ```

### 3. Variabili di ambiente

Copia `.env.local.example` in `.env.local` e compila:

```bash
cp .env.local.example .env.local
```

### 4. Sviluppo locale

```bash
npm install
npm run dev
```

### 5. Deploy su Vercel

```bash
npx vercel
```

Aggiungi le variabili di ambiente nel dashboard Vercel, inclusa `CRON_SECRET` (genera una stringa random).

### 6. Collegamento Telegram

1. Cerca il bot su Telegram
2. Invia `/start`
3. Invia `/email tuaemail@esempio.com`
4. Riceverai conferma del collegamento

## Struttura

```
src/
├── app/           # Pages (App Router)
├── components/    # Componenti React
├── lib/           # Supabase client, Telegram, types
└── hooks/         # Custom React hooks
```
