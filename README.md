# Blocks Bot

Discord bot for the **Blocks Warzone** server: welcome messages, a few auto-replies, and member utilities.

## What it does

- **Welcome on join** — posts an embed in `WELCOME_CHANNEL_ID`, or a channel named `welcome` / `ترحيب`, or the server's system channel.
- **Auto-replies** — one reply per keyword per channel every 30 seconds: `السلام عليكم`, `صباح الخير`, `مساء الخير`, `قوانين` / `rules`, `مساعدة` / `help`.
- **Slash commands** — `/help`, `/serverinfo`, `/members`, `/userinfo`, `/roles` (self-assign menu), `/role`, `/ping`.

All user-facing text lives in `texts.py`. Change a line there and redeploy; nothing else needs touching.

## Files

| File | Purpose |
| --- | --- |
| `bot.py` | The bot: events, commands, health endpoint. Main entry. |
| `texts.py` | Every user-facing line, Arabic and English. |
| `discloud.config` | Discloud app definition: bot, `bot.py`, 100 MB RAM. |
| `requirements.txt` | `discord.py` only. |

## Configuration

Set these as environment variables on the host (never in the repo):

- `DISCORD_TOKEN` — required.
- `GUILD_ID` — the server id; makes slash commands appear immediately.
- `WELCOME_CHANNEL_ID` — where welcomes are posted.
- `SELF_ROLES` — `roleId:label` pairs; only these can be taken with `/roles` or `/role`, so nobody can grant themselves an admin role.

## Running locally

```bash
pip install -r requirements.txt
DISCORD_TOKEN=... python3 bot.py
```

## Deployment

Runs on Discloud as a bot application, deployed from this repository through Discloud's GitHub integration. Discloud reads `discloud.config` at the repo root, installs `requirements.txt`, and starts `bot.py`. Memory use measured at about 42 MB against the free plan's 100 MB.

The bot needs these server permissions: View Channels, Send Messages, Embed Links, Read Message History, Add Reactions, Use Application Commands, and Manage Roles only if self-assignable roles are used (its own role must sit above the roles it hands out).
