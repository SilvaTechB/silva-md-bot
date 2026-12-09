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

- Status viewing/liking bug history:
  - First fix: moved status handling to an early, batch-safe handler (processes every status in batch, runs before other handlers, correct sender/recipient identifiers, per-status logging, viewing/liking independent).
  - Still failed in production: bot connects but receives **no status events at all**. Root cause hypothesis: some Baileys versions filter out `status@broadcast` before `messages.upsert`.
  - Fix applied: socket option to disable Baileys's broadcast/status filtering; existing viewing/liking logic kept intact.
- **Diagnostic mode added (unverified):** opt-in `DEBUG_EVENTS` env var (default off) that taps the central event processor and logs every raw WhatsApp event with tag `[WA-EVENT]` (chat, sender, message type); status broadcasts get marker `<<< STATUS BROADCAST ARRIVED`. Credentials redacted, media shown as size only, long payloads truncated. Documented in readme and Heroku settings with "enable only while troubleshooting" note.
- Auto-like default: deployment template says on, runtime default was off; aligned runtime default to on for fresh installs. Existing DBs may still have it saved off — user told to run `.autolikestatus on` once and restart.
- Storage uses multiple databases/stores; a schema "auto-upgrade" step breaks the local SQLite file and crashes startup. Partial fix: skip auto-upgrade for the status-settings store (online DB only); ~24 other stores still need the same change.
- Diagnosed but unfixed issues:
  - No global error handling; a stray error can kill the whole bot.
  - Reconnects leak old socket connections, degrading performance over time.
  - Transient WhatsApp server errors treated as auth failure: bot deletes login and shuts down, forcing QR re-scan.
  - View-once media extraction gives up after first failed download method instead of trying alternatives; doesn't recognize view-once voice notes.
- Local sandbox can't run the bot (image-editing dependency install fails); production log analysis is the primary debugging method.

## Open questions & assumptions

- **Unresolved: status viewing still not working.** Two unverified fixes pending: (1) disable Baileys status filtering, (2) `DEBUG_EVENTS` diagnostic mode. Verification plan: deploy with `DEBUG_EVENTS=true`, post a fresh status, check logs — marker present → events arrive, focus on viewing/liking actions; `[WA-EVENT]` lines but no marker → WhatsApp isn't delivering statuses to the linked device; no `[WA-EVENT]` lines at all → connection/session problem. Turn `DEBUG_EVENTS` off after capture.
- Assumed remaining stores should skip auto-upgrade like the status-settings store (verify per-store).
- Whether reconnect handling should reuse a single socket or cleanly dispose of old ones.
- Whether transient disconnects vs. real logouts can be reliably distinguished to avoid deleting valid logins.
- View-once voice notes still unsupported/unknown.