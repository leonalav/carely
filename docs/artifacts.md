# Carely AI artifacts

Artifacts are the cards Carely AI puts in a chat under its reply. They are built from the shared database by
[`server/core/artifacts.js`](../server/core/artifacts.js), the same code on the server and in the app's offline mode, so the numbers are always real.
The app renders them in [`src/components/artifacts/`](../src/components/artifacts). Open **Carely AI → See every card** to see all of them with live data.

Every artifact has this shape:

```ts
{ id, type, title, subtitle?, data, actions?: [{ id, label, intent, style?, payload }] }
```

The agent never books, pays or orders on its own: it shows a card, and the person confirms with the card's button (`POST /api/actions`).

## Catalog

| Type | Answers | Params | Shows | Buttons |
| --- | --- | --- | --- | --- |
| `vitals_chart` | “How was her blood pressure this week?” | `metric` bp, sugar, spo2, pulse, weight; `days` 1–90 | Average, trend, line chart with target band(s), lowest / highest / flagged, worst reading | – |
| `vitals_snapshot` | “How is she today?” | – | Latest BP, sugar, SpO₂, pulse with status, time and who measured | – |
| `stats` | Open questions (“hi”, “how’s mom?”) | – | Weekly KPIs: BP average, adherence, visits, spending | – |
| `alert` | “Any alerts?”, SOS | – | Severity, message, who handled it | Acknowledge, Call 115 |
| `medication_schedule` | “Did she take her medicines?” | `day` (0 today, -1 yesterday) | Timeline of doses: taken (by whom, when), due, late, missed; weekly adherence | Send voice reminder |
| `adherence` | “Has she missed any doses?” | `days` | Overall %, daily bars, per-medicine progress and missed dates | – |
| `refill_order` | “Refill her Amlodipine” | `medication_id` or `name`, `qty` | Stock and days left gauge, quantity, pharmacy, delivery, total | Order (pays from wallet) |
| `medication_info` | A medicine **camera attachment** | `name` | Matched to her prescription or not, purpose, times, stock, cautions | Order refill (if low) |
| `caregiver_options` | “Who’s free tomorrow at 2pm?” | `day`, `time`, `hours`, `skill` | Caregivers ranked by availability, regular caregivers and rating; price for the slot | Select → `booking` |
| `booking` | “Book Minh Anh tomorrow 9–1” | `caregiver_id` or `caregiver`, `day`, `time`, `hours`, `service` | Caregiver, date tile, time, price, family split bar | Confirm & pay, See other caregivers |
| `calendar` | “What’s on this week?” | `days`, `from` | Day strip with dots (tap a day) and the day's visits, appointments, bookings and medicine times | – |
| `live_visit` | “Where’s Minh Anh?” | – | On-site status, check-in time, task progress, last and next task | Call |
| `visit_report` | “How was yesterday’s visit?” | `visit_id` or `day` | Check-in/out, task checklist, vitals during the visit, mood, notes, rating, tip | Rate |
| `appointment` | “When is her next doctor visit?” | `id` or `specialty` | Date tile, place, escort, what to bring | Book an escort |
| `care_plan` | “What’s her care plan?” | – | Conditions, BP/sugar targets, diet, daily routine, care needs | – |
| `spending` | “How much did we spend?” (family only) | `days` | Total, category bar and legend, who paid their share, wallet balance, recent payments | Top up (when low) |
| `documents` | “Find her prescription” | `query` | Matching vault files | – |
| `table` | Anything else with numbers | – | A read-only SQL result from the agent's `query_database` tool | – |
| `receipt` | After any action | – | What was done, amounts, reference; already synced to the other apps | – |

## Camera attachments

In Carely AI the camera is an attachment, not a separate screen. The scanner has three modes, chosen with tabs like Google Lens:

- **Medicine**: auto-selects the name and strength; the agent answers with `medication_info`.
- **Document**: auto-selects the title; the agent summarises it or finds related `documents`.
- **Any text**: auto-selects the key line; ask anything about it.

Tapping **Attach** puts the photo and selected text in the composer. The next message sends both: the text as
`[Attachment: medicine scan] … Selected text: "…"`, and the photo as an `image_url` part for vision models.
