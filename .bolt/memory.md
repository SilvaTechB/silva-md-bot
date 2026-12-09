# Project memory

## Product intent & audience

- WhatsApp bot (Node.js, Baileys-based) branded **Silva MD**; features include viewing/liking statuses and retrieving view-once media (photos/videos, possibly voice notes).
- User is non-technical; expects the bot to run persistently without re-scanning QR codes. Deployed on Heroku (logs show `app[web.1]`/`app[api]`, session logging tied to a user account `ceomax@ceo.silvatech.co.ke`).
- Bot should feel like a full-featured "Silva MD" assistant — homepage communicates real purpose (media tools, group management, automation, setup flow, command discovery).

## Brand personality & voice

- Capable, real WhatsApp assistant; landing page is meaningful and feature-oriented rather than decorative.

## Visual design & UX direction

- `public/index.html` is the bot's homepage, served by `index.js`; replaced an original graph-only animation with a responsive Silva MD landing page (purpose, media tools, group management, automation, setup flow, command discovery).
- Landing page must stay responsive on phones and desktops.

## Decisions, constraints & rationale

- Status viewing/liking bug root cause: status handling ran late in the general message pipeline and only processed `messages[0]`. Fixed by moving to an early, batch-safe handler that:
  - Processes every status in a batch.
  - Runs before other handlers so unrelated errors can't block it.
  - Uses exact sender identifier for viewing; correct recipient identifier for liking.
  - Logs success/failure per status action; viewing and liking are independent (one failure doesn't stop the other).
- Auto-like default: deployment template says on, runtime default was off; aligned runtime default to on for fresh installs. Existing DBs may still have it saved off — user told to run `.autolikestatus on` once and restart.
- Storage uses multiple databases/stores; a schema "auto-upgrade" step breaks the local SQLite file and leaves half-finished copies that crash startup.
  - Partial fix: skip auto-upgrade for the status-settings store (online DB only). ~24 other stores still need the same change.
- Diagnosed but unfixed issues:
  - No global error handling; a stray error can kill the whole bot.
  - Reconnects leak old socket connections, degrading performance over time.
  - Transient WhatsApp server errors treated as auth failure: bot deletes login and shuts down, forcing QR re-scan.
  - View-once media extraction gives up after first failed download method instead of trying alternatives; doesn't recognize view-once voice notes.
- Local sandbox setup fails installing an image-editing dependency; bot can't be started/tested in-session, so fixes are unverified.

## Open questions & assumptions

- Assumed remaining stores should skip auto-upgrade like the status-settings store (verify per-store).
- Whether reconnect handling should reuse a single socket or cleanly dispose of old ones.
- Whether transient disconnects vs. real logouts can be reliably distinguished to avoid deleting valid logins.
- Verify status viewing/liking works in production after the early-handler fix (untested locally due to sandbox dependency failure).