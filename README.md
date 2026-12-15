# Carely

A hackathon app for elder care in Vietnam, built with Expo so it runs on a phone through **Expo Go**.
It is built from the 25 screens of the Stitch project "Elderly Care Platform" and has three roles:

- **Elderly**: large text, big buttons, SOS, voice assistant, family album, brain games.
- **Family**: book caregivers, track live visits, health and medications, document vault, split-pay wallet, doctors, Carely AI.
- **Caregiver**: job feed, active shift checklist, earnings and payouts, training, shift history.

All data is mock data in `src/data/`. Buttons, sheets and flows work, but nothing is sent to a server.

## Launch intro

`src/components/intro.tsx` plays an animated brand intro on launch, made with GSAP (`gsap/gsap-core`).
The logo is split into layers in `assets/images/brand/` (crescent, arc, two leaves, dot, and one image per letter of "Carely").
GSAP tweens plain numbers and copies them into `Animated.Value`s, so it runs in Expo Go with no DOM.
A slim bar fills until the fonts are loaded, then the intro fades into the app. With Reduce Motion on, it skips to the end.

Use `<Logo />` or `<Wordmark />` from `src/components/logo.tsx`, or `<Icon name="carely" />` in any icon slot.

## Camera scanning and voice (AI endpoint)

Camera text reading, speech-to-text and Carely AI answers use any **OpenAI-compatible API**.
Copy `.env.example` to `.env.local` and fill it in, or set it on the phone in **Family → Settings → AI connection**
(saved in secure storage on that phone). Without an endpoint, everything still opens and runs in demo mode.

- **Scanning** (`src/components/lens-scanner.tsx`): the real camera opens and the phone asks for camera access. While live,
  frames are sent to the vision model about once every 1–3 seconds, depending on the model, and boxes are drawn around each line of text.
  When it finds what it's looking for (a medicine name and strength, a 12-digit CCCD number, a document title)
  it freezes on that frame and auto-selects the text, Google Lens style. Tap boxes to change the selection, then Copy or Use it.
  Used by Carely AI → Scan medicine, Settings → CCCD, and Document vault → Upload.
- **Voice** (`src/lib/use-voice-input.ts`, `src/components/voice.tsx`): the phone asks for microphone access, records with a live
  waveform, stops by itself when you pause, and transcribes with the transcription model (Vietnamese on the elderly screens).
  Replies are read aloud with the phone's own voice (`expo-speech`). Used by the elderly voice assistant, the Carely AI
  voice agent and composer mic, the family voice reply, and the caregiver VN Note.

Box positions come from the vision model, so they are approximate and lag the camera by one request; true per-frame
on-device text boxes need a development build with ML Kit, which Expo Go can't load.
The API key is bundled into the app if you put it in `.env.local`: use a key with a spending limit, or point the base URL at
your own proxy and leave the key empty.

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
  lib/                  AI client (chat, vision, transcription), voice input, speech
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

- Connect a real backend for auth (phone OTP), bookings and payments.
- Move the API key behind a small server proxy before sharing the app widely.
