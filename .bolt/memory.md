# Project memory

## Product intent & audience

- WhatsApp bot (Node.js, Baileys-based) branded **Silva MD**, with features including viewing statuses (marking them as seen) and retrieving view-once media (photos/videos, presumably voice notes).
- User is non-technical; expects the bot to run persistently without re-scanning QR codes.
- User wants the bot to feel like a full-featured "Silva MD" assistant — homepage should communicate real purpose (media tools, group management, automation, setup flow, command discovery), not just a placeholder animation.

## Brand personality & voice

- Silva MD presented as a capable, real WhatsApp assistant; landing page should be meaningful and feature-oriented rather than decorative.

## Visual design & UX direction

- `public/index.html` is the bot's homepage, served by `index.js`.
- Original homepage was just a graph/animation; replaced with a responsive Silva MD landing page covering purpose, media tools, group management, automation features, setup flow, and command discovery.
- Landing page must stay responsive for phones and desktops.

## Decisions, constraints & rationale

- Storage uses multiple databases/stores; a schema "auto-upgrade" step breaks on the local database file and leaves half-finished copies that crash startup.
  - Partial fix applied: skip auto-upgrade for the status-settings store (online DB only, where it works safely). ~24 other stores still need the same change.
- Diagnosed but unfixed issues:
  - No global error handling; a stray error can kill the whole bot.
  - Reconnects leak old socket connections, degrading performance over time.
  - Transient WhatsApp server errors are treated as auth failure: bot deletes its login and shuts down, forcing QR re-scan.
  - Status "seen" marking uses the poster's phone number instead of the actual sender ID, so WhatsApp ignores it.
  - View-once media extraction gives up after the first failed download method instead of trying alternatives; doesn't recognize view-once voice notes.
- Local sandbox setup fails installing an image-editing dependency, so the bot couldn't be started/tested in-session; fixes are unverified.

## Open questions & assumptions

- Assumed remaining stores should skip auto-upgrade the same way as the status-settings store (verify per-store behavior).
- Whether reconnect handling should reuse a single socket or cleanly dispose of old ones.
- Whether transient disconnects vs. real logouts can be reliably distinguished to avoid deleting valid logins.