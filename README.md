# Carely

A hackathon app for elder care in Vietnam, built with Expo so it runs on a phone through **Expo Go**.
It is built from the 25 screens of the Stitch project "Elderly Care Platform" and has three roles:

- **Elderly**: large text, big buttons, SOS, voice assistant, family album, brain games.
- **Family**: book caregivers, track live visits, health and medications, document vault, split-pay wallet, doctors, Carely AI.
- **Caregiver**: job feed, active shift checklist, earnings and payouts, training, shift history.

Data lives in a shared database on the Carely server (`server/`), so the three apps stay in sync. Without the server the app runs on the same demo data locally. Payments and pharmacy orders are simulated.

## Launch intro

`src/components/intro.tsx` plays an animated brand intro on launch, made with GSAP (`gsap/gsap-core`).
The logo is split into layers in `assets/images/brand/` (crescent, arc, two leaves, dot, and one image per letter of "Carely").
GSAP tweens plain numbers and copies them into `Animated.Value`s, so it runs in Expo Go with no DOM.
A slim bar fills until the fonts are loaded, then the intro fades into the app. With Reduce Motion on, it skips to the end.

Use `<Logo />` or `<Wordmark />` from `src/components/logo.tsx`, or `<Icon name="carely" />` in any icon slot.

## Carely server: shared data + AI agent

`server/` is a small Node server with no extra dependencies (Node 22.13+). It holds the **shared database** that links the
patient, the family and the caregivers, keeps their apps in sync, and serves the **Carely agent** as an
OpenAI-compatible endpoint that queries that database and answers with cards (charts, bookings, calendars…).

```bash
cp server/.env.example server/.env
```

Put your OpenAI key in `server/.env` (`OPENAI_API_KEY=…`), then:

```bash
npm run server
```

It prints a URL like `http://192.168.1.20:8787/v1`. In the app, open **Family → Settings → AI connection**, set that as
the Base URL, leave the API key empty, and tap Test. The phone must be on the same Wi-Fi as the computer.

- Without a key the server still works: the agent picks cards with a keyword router, so the demo runs offline.
- Without the server, the app uses the same seed data on the phone ("Demo data on this phone").
- To try the sync, open the app on two or three phones (or browser tabs) as Elderly, Family and Caregiver.
  "I took it", SOS, caregiver check-in and tasks, and bookings made in Carely AI show up on the others within a few seconds.
- `POST http://localhost:8787/api/reset` restores the demo data.

Docs: [database and sync](docs/database.md) • [agent endpoint](docs/agent-api.md) • [Carely AI cards](docs/artifacts.md).

## Camera scanning and voice

- **Scanning** (`src/components/lens-scanner.tsx`): the real camera opens and the phone asks for camera access. Frames go to
  the vision model every 1–3 seconds and boxes are drawn around each line of text. When it finds what it's looking for
  it freezes on that frame and auto-selects the text, like Google Lens. Tap boxes to change the selection.
  In **Carely AI** the camera has three modes (Medicine, Document, Any text) and the result is **attached to the chat**;
  the agent receives the photo and the selected text. Settings → CCCD and Document vault → Upload use it to fill forms.
- **Voice** (`src/lib/use-voice-input.ts`): asks for microphone access, records with a live waveform, stops when you pause,
  and transcribes (Vietnamese on the elderly screens). Replies are read aloud with the phone's own voice (`expo-speech`).

Both go through the AI connection: the Carely server (recommended, the key stays on the server) or any OpenAI-compatible
API set directly in the app (`.env.example` or Settings). Box positions come from the vision model, so they are
approximate and lag the camera by one request. True per-frame on-device boxes need a development build with ML Kit,
which Expo Go can't load.

## Run it on your phone

You need Node.js 22.13 or newer, and the **Expo Go** app on your phone (App Store or Google Play).

```bash
npm install
```

```bash
npx expo start
```

Then scan the QR code in the terminal: with the Camera app on iPhone, or from inside Expo Go on Android.
Your phone and computer must be on the same Wi-Fi. If they can't see each other (for example on venue Wi-Fi), use a tunnel:

```bash
npx expo start --tunnel
```

To open it in a browser instead, press `w` in the terminal.

## Demo path

1. **Choose your role** screen → pick **Family** → Continue.
2. Family Home → **Book caregiver** → Find caregivers → Select Minh Anh → pay → **Track live visit**.
3. Back on Home → **Carely AI** → ask a question, or **Scan medicine**.
4. Settings → **Sign out**, then try **Elderly** (tap SOS, Tap to speak, Brain games) and **Caregiver** (Tasks, Earnings → Withdraw, Growth → Resume Module 3).

## Project structure

```
src/
  app/                  Screens (Expo Router: one file per route)
    index.tsx           Choose your role
    family/(tabs)/      Home, Book, Health, Family, Settings tabs
    family/             Visit, vault, medications, wallet, caregiver profile, clinicians
    family/ai/          Carely AI: home, chat, medicine scan
    elderly/(tabs)/     Home, Family album, Listen tabs
    elderly/games.tsx   Brain games
    caregiver/(tabs)/   Home, Jobs, Earnings, Growth tabs
    caregiver/          Active shift, shift history
  components/           UI kit (buttons, cards, sheets, tabs, chart, icons, logo, intro)
  data/                 Mock data (elders, caregivers, jobs, demo AI replies)
  lib/                  AI client, agent client, sync store, voice input, speech
  components/artifacts/ Carely AI cards (charts, booking, calendar…)
server/                 Carely server: SQLite schema, sync API, agent endpoint
  core/                 Seed, artifact builders, actions, router (shared with the app)
docs/                   Database, agent API and artifact catalog
  theme/tokens.ts       Colors, type scale, spacing from the Stitch design
design/                 The original Stitch screens (HTML) and photos
```

## Checks

```bash
npm run typecheck
```

```bash
npx expo lint
```

## Next steps

- Replace the provisional X-Carely-User header with real sign-in (phone OTP), and connect real payments.
- Move the server's SQLite to a hosted database and add push notifications for SOS.
