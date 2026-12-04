# KISAAN SHIELD — Version 2.0

> **Your simple agricultural companion.**
> Connecting Farmers. Empowering Agriculture.

An exhibition-ready, farmer-friendly multilingual agricultural utility platform built with React, TypeScript, Vite, Tailwind CSS, Supabase, Google Gemini RAG AI, Open-Meteo live weather, AGMARKNET (`data.gov.in`) market prices, and Progressive Web App (PWA) support.

---

## Core Sections

1. **Home** — Calm, large-tile entry screen (`Farming Help`, `Mandi Connect`, `Crop Knowledge`, `Farm2Fork`, `Field Monitor`, `Government Services`) + voice shortcut.
2. **Farming Help (Kisaan AI)** — Multilingual (Punjabi Gurmukhi, Hindi Devanagari, English) RAG assistant retrieving live weather, mandi data, and verified government portals with clickable source citations.
3. **Mandi Connect** — Four clean tabs (`Community`, `Chat`, `My Crops`, `Crop Trends`), bounded scrollable real-time chat with scroll-to-latest control, 30-day crop survey with regional Bigha conversion, and live AGMARKNET mandi price lookup.
4. **Crop Knowledge** — Simple crop search/season/state browsing, 5-part readable crop sheets, voice read-aloud, and expandable visual analytics charts (Water, NPK, MSP, Season Calendar, Crop Comparison).
5. **Farm2Fork** — Simple `Buy Crops` / `Sell Crops` entry screen with buyer cart, farmer listing desk, and clearly labelled Demonstration Orders (no real payments).
6. **Field Monitor** — Live Open-Meteo local weather & 5-day forecast + clearly labelled hardware sensor telemetry demonstration (`Demo Mode — No hardware connected`) for ESP32/Arduino integration.
7. **Government Services & Authoritative Search** — Verified `.gov.in` portals (`PM-KISAN`, `e-NAM`, `PMFBY`, `Soil Health Card`, `mKisan`, `AGMARKNET`, `SMAM`) + institutional search (`ICAR`, `KVK`, `IMD`).
8. **Settings** — Language selection (`ਪੰਜਾਬੀ`, `हिन्दी`, `English`), Light/Dark/System theme, and Exhibition Demo controls.

---

## Local Setup & Commands (Windows PowerShell)

```powershell
# 1. Install dependencies
npm install

# 2. Optional: copy environment template for local Supabase
Copy-Item .env.example .env.local

# 3. Run development server
npm run dev

# 4. Run TypeScript validation & production build
npm run typecheck
npm run build
```

*(Note: To test Vercel serverless routes `/api/*` locally on Windows, install Vercel CLI `npm i -g vercel` and run `vercel dev` with `.env`.)*

---

## External API Keys & Where to Obtain Them

| Variable | Where to Get It | Purpose | Scope |
|---|---|---|---|
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | [supabase.com](https://supabase.com) → Project Settings → API | Auth, profiles, Realtime chat, posts, surveys, listings | Public browser (`VITE_*`) |
| `GEMINI_API_KEY` | [aistudio.google.com/apikey](https://aistudio.google.com/apikey) | Kisaan AI responses | Server-side only |
| `DATA_GOV_IN_API_KEY` | [data.gov.in](https://data.gov.in/) → My Account → API Key | Official AGMARKNET live mandi prices | Server-side only |
| `TAVILY_API_KEY` (or `GOOGLE_SEARCH_API_KEY` + `GOOGLE_CSE_ID`) | [tavily.com](https://tavily.com/) or Google Cloud Programmable Search | Authoritative ICAR/KVK/Govt web search | Server-side only |
| *(No key needed)* | [open-meteo.com](https://open-meteo.com/) | Real-time Indian district weather & 5-day forecast | Built-in |

---

## Supabase Database Setup

In Supabase Dashboard → **SQL Editor**, run:
1. `supabase/migrations/001_initial_schema.sql`
2. `supabase/seed.sql`

Create a public storage bucket named `produce-images` in **Storage**.

---

## GitHub & Vercel Deployment

```powershell
git init
git add .
git commit -m "KISAAN SHIELD v2.0"
git branch -M main
git remote add origin https://github.com/<your-username>/kisaan-shield.git
git push -u origin main
```

Import the repository in [vercel.com](https://vercel.com), set Framework Preset to **Vite**, add your environment variables in Vercel Project Settings, and deploy.


---

## Exhibition Access & QR Codes

**Open the professional Exhibition Access Hub:** https://kisaan-shield.vercel.app/exhibition

The hub provides QR cards for:
- KISAAN SHIELD main platform
- KISAAN BAZAAR marketplace
- System Architecture
- GitHub source repository

It also includes a suggested live demonstration sequence and a print-friendly QR access sheet. Open the hub and use **Print QR access sheet** to print it for the exhibition.

See [EXHIBITION-KIT.md](./EXHIBITION-KIT.md) for the full visitor workflow, setup checklist, hardware-demo guidance and honest packaging status.

> Note: the QR hub is a web feature. It does not mean a standalone Android APK or Windows EXE has been packaged.
