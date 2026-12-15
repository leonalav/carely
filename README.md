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
  data/                 Mock data (elders, caregivers, jobs, AI replies)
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
- Replace `src/data/ai.ts` with a real model call for Carely AI.
- Use `expo-camera` for the medicine scanner and `expo-speech` / speech-to-text for the voice assistant.
