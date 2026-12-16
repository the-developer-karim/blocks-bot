# Blocks Bot

Discord bot for the Blocks Warzone server: welcome messages, a few auto-replies, and member utilities.

## What it does

- **Welcome on join** — posts an embed in the welcome channel (`WELCOME_CHANNEL_ID`, or a channel named `welcome` / `ترحيب` / `الترحيب`, or the server's system channel).
- **Auto-replies** — one reply per keyword per channel every 30 seconds: `السلام عليكم`, `صباح الخير`, `مساء الخير`, `قوانين` / `rules`, `مساعدة` / `help`.
- **Slash commands** — `/help`, `/serverinfo`, `/members`, `/userinfo`, `/roles` (self-assign menu), `/role`, `/ping`.

All Arabic text lives in `src/copy.js`. Change a line there and redeploy; no other file needs touching.

## Setup

1. Copy `.env.example` to `.env` (or set the same variables in your host's dashboard).
2. `DISCORD_TOKEN` is required. `GUILD_ID` makes slash commands appear instantly on that server.
3. `SELF_ROLES` is a comma-separated list of `roleId:label` pairs, e.g. `123456789012345678:Player,234567890123456789:Builder`. Only these roles can be taken with `/roles` or `/role`, so nobody can hand themselves an admin role.
4. `PORT` is optional; when set, the bot answers `200` on `/` so a web host keeps it alive.

```bash
npm install
npm start
```

## Permissions the bot needs

View Channels, Send Messages, Embed Links, Read Message History, Add Reactions, Use Application Commands, and Manage Roles only if you use self-assignable roles (the bot's own role must sit above the roles it hands out).

## Hosting note

On a host that spins down idle web services (Render's free plan, for example), keep the service awake with a scheduled ping such as `.github/workflows/keepalive.yml`.
