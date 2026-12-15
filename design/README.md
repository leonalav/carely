# Carely — design source (Stitch)

Pulled from the Stitch project **"Elderly Care Platform"** (`projects/7010744411135267331`) on 2026-12-15.
All 25 screens are mobile, 390 px wide, written in HTML and Tailwind. Open any file in `stitch/` in a browser to preview it.

`images/` holds the 6 unique photos that were embedded in the screens as base64. Many screens reuse the same photos.

## Screens by role

Onboarding
- `choose-your-role-carely.html`: pick Elderly, Family or Caregiver; sign up with a +84 phone number

Elderly (large text, bottom tabs: Home / Family / Listen)
- `elderly-companion-home-carely.html`: **Home**
- `family-album-messages-carely.html`: **Family** tab
- `elderly-voice-assistant-carely.html`: **Listen** tab (voice assistant, radio)
- `brain-games-exercise-carely.html`

Family (bottom tabs: Home / Book / Health / Family / Settings)
- `family-app-home-carely.html`: **Home**
- `caregiver-booking-matching-carely.html`: **Book**
- `family-health-hub-carely.html`: **Health**
- `family-hub-roles-carely.html`: **Family**
- `family-settings-carely.html`: **Settings**
- `live-visit-summary-report-carely.html`
- `document-vault-care-plan-carely.html`
- `medication-schedule-adherence-carely.html`
- `wallet-split-pay-carely.html`
- `caregiver-profile-carely.html`
- `doctor-nurse-physio-carely.html`
- `carely-ai-home.html`: Carely AI home (the healthcare agent)
- `carely-ai-active-chat.html`
- `carely-ai-medication-look-up.html`: pill scanner

Caregiver (bottom tabs: Home / Jobs / Earnings / Growth)
- `caregiver-home-carely.html`: **Home**
- `caregiver-jobs-carely.html`: **Jobs**
- `caregiver-earnings-carely.html`: **Earnings**
- `caregiver-growth-certifications-carely.html`: **Growth**
- `active-shift-checklist-carely.html`
- `shift-history-ratings-carely.html`

## Design tokens (shared by every screen)
- Font: DM Sans (DM Mono for numbers). Icons: Material Symbols Outlined.
- Primary `#005F39`, primary container `#157A4C`, secondary container `#C1E6CB`, tertiary `#8B383E`
- Surface `#F6FBF4`, card `#FFFFFF`, outline variant `#BEC9BF`, on-surface `#181D19`, on-surface variant `#3F4941`
- Warning `#B45309` / `#FEF3C7`, success container `#C1FFD5`, error `#BA1A1A`
- Radius: 6 / 10 / 12 / 16 / 24. Spacing: 4 / 8 / 16 / 24 / 32, page margin 20.
- Touch targets: at least 48 px; at least 56 to 64 px on the Elderly screens.

The full Tailwind config, with dark-mode colors and type scale, is inline at the top of every HTML file.
