# Carely agent endpoint (OpenAI-compatible)

The Carely server (`npm run server`, port 8787) exposes an OpenAI-compatible API at `/v1`, so the app, or any
OpenAI client, can use it by changing only the base URL.

| Request | What happens |
| --- | --- |
| `POST /v1/chat/completions` with `model: "carely-agent"` | The Carely agent answers using the shared database and returns artifacts |
| `POST /v1/chat/completions` with any other model | Passed through to the upstream API (the app's camera text reading uses this) |
| `POST /v1/audio/transcriptions` | Passed through to the upstream API (voice) |
| `GET /v1/models` | `carely-agent` plus the upstream model |

So the OpenAI key lives only in `server/.env`, never in the app.

## Request

Standard Chat Completions. Two extra headers say who is asking:

```http
POST /v1/chat/completions
X-Carely-User: minh          # lan | minh | trang | mai | minh-anh | huong | tuan
X-Carely-Patient: lan        # optional; defaults to the user's first patient

{ "model": "carely-agent", "messages": [
  { "role": "user", "content": [
    { "type": "text", "text": "[Attachment: medicine scan] Photo from the camera.\nSelected text: \"Amlodipine 5mg\"\nCan she take this tonight?" },
    { "type": "image_url", "image_url": { "url": "data:image/jpeg;base64,…" } } ] } ] }
```

## Response

A normal `chat.completion`. The reply text is in `choices[0].message.content`; artifacts are in an extra
`artifacts` field on the message (clients that don't know it ignore it), and again in `carely`:

```json
{
  "object": "chat.completion",
  "model": "carely-agent",
  "choices": [{ "index": 0, "finish_reason": "stop", "message": {
    "role": "assistant",
    "content": "Amlodipine 5mg is on her prescription for blood pressure, taken at 19:00; 3 tablets left.",
    "artifacts": [{ "id": "medinfo-…", "type": "medication_info", "title": "Amlodipine 5mg", "data": { … }, "actions": [ … ] }]
  } }],
  "carely": { "artifacts": [ … ], "mode": "model", "cursor": 42, "patient": "lan" }
}
```

`stream: true` is accepted and returns one SSE chunk followed by `[DONE]`.

## How the agent works

With `OPENAI_API_KEY` (or `UPSTREAM_API_KEY` + `UPSTREAM_BASE_URL` for any compatible provider) set in
`server/.env`, it runs a tool-calling loop (up to 6 steps) on `AGENT_MODEL` (default `gpt-4o-mini`) with two tools:

- `show_artifact { type, params }`: builds an artifact from the database (see [artifacts.md](artifacts.md)) and returns its
  key numbers to the model, so the model quotes real values.
- `query_database { sql, title? }`: one read-only `SELECT`, run on an in-memory copy holding only the rows this user may
  see. With `title` the result is also shown as a `table` artifact.

The system prompt gives the user, the patient, the time in Vietnam, the schema and the rules: numbers only from tools,
1–3 artifacts, short replies in the user's language, never act without the user's tap, information not diagnosis.

Without a key, or if the upstream fails, a keyword router (`server/core/router.js`) picks the artifacts and the reply
is written from their summaries. `carely.mode` is then `"offline"`. The app runs this same router on its local data when
no server is reachable.

## Other routes

`GET /api/health`, `GET /api/snapshot`, `GET /api/changes?since=`, `POST /api/mutate`, `POST /api/actions`,
`GET /api/artifacts?types=a,b&params={…}`, `POST /api/reset` (re-seed the demo). See [database.md](database.md).
