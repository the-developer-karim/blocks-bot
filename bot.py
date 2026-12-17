# -*- coding: utf-8 -*-
"""Blocks Bot - Discord bot for the Blocks Warzone server."""

import asyncio
import logging
import os
import time

import discord
from discord import app_commands
from aiohttp import web

import texts

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
log = logging.getLogger("blocks-bot")

# Defaults are the Blocks Warzone server. An environment variable overrides them.
DEFAULT_GUILD_ID = "1581516245419819138"
DEFAULT_WELCOME_CHANNEL_ID = "1581521299274997900"
DEFAULT_SELF_ROLES = "1581520820486938737:Player,1581520791588053012:Tester"

TOKEN = os.environ.get("DISCORD_TOKEN", "").strip()
GUILD_ID = (os.environ.get("GUILD_ID") or DEFAULT_GUILD_ID).strip()
WELCOME_CHANNEL_ID = (os.environ.get("WELCOME_CHANNEL_ID") or DEFAULT_WELCOME_CHANNEL_ID).strip()
SELF_ROLES = [
    part.split(":", 1)
    for part in (os.environ.get("SELF_ROLES") or DEFAULT_SELF_ROLES).split(",")
    if ":" in part
]
SELF_ROLES = [(rid.strip(), label.strip()) for rid, label in SELF_ROLES]
PORT = int(os.environ.get("PORT") or 0)

GREEN = 0x3DDC84
REPLY_COOLDOWN = 30
_last_reply = {}

intents = discord.Intents.default()
intents.members = True
intents.message_content = True

client = discord.Client(intents=intents)
tree = app_commands.CommandTree(client)


def welcome_channel(guild: discord.Guild):
    if WELCOME_CHANNEL_ID:
        channel = guild.get_channel(int(WELCOME_CHANNEL_ID))
        if isinstance(channel, discord.TextChannel):
            return channel
    for channel in guild.text_channels:
        if any(word in channel.name.lower() for word in ("welcome", "ترحيب", "الترحيب")):
            return channel
    return guild.system_channel


def welcome_embed(member: discord.Member) -> discord.Embed:
    embed = discord.Embed(
        colour=discord.Colour(GREEN),
        title=texts.WELCOME["title"].format(server=member.guild.name),
        description="\n".join(
            [
                texts.WELCOME["body"].format(user=member.mention, count=member.guild.member_count),
                texts.WELCOME["hint"],
            ]
        ),
        timestamp=discord.utils.utcnow(),
    )
    embed.set_thumbnail(url=member.display_avatar.url)
    return embed


@client.event
async def on_ready():
    log.info("Logged in as %s (%s)", client.user, client.user.id)
    try:
        if GUILD_ID:
            guild = discord.Object(id=int(GUILD_ID))
            tree.copy_global_to(guild=guild)
            synced = await tree.sync(guild=guild)
        else:
            synced = await tree.sync()
        log.info("Registered %d commands.", len(synced))
    except Exception as error:  # noqa: BLE001
        log.error("Command registration failed: %s", error)


@client.event
async def on_member_join(member: discord.Member):
    channel = welcome_channel(member.guild)
    if channel is None:
        log.warning("No welcome channel found; skipped welcome for %s", member)
        return
    try:
        await channel.send(content=member.mention, embed=welcome_embed(member))
    except Exception as error:  # noqa: BLE001
        log.error("Failed to send welcome: %s", error)


@client.event
async def on_message(message: discord.Message):
    if message.author.bot or message.guild is None:
        return
    if message.content.startswith("/"):
        return
    lowered = message.content.lower()
    for rule in texts.AUTO_REPLIES:
        if not any(key.lower() in lowered for key in rule["keys"]):
            continue
        key = (message.channel.id, rule["keys"][0])
        now = time.monotonic()
        if now - _last_reply.get(key, 0) < REPLY_COOLDOWN:
            return
        _last_reply[key] = now
        try:
            await message.reply(rule["reply"], mention_author=False)
        except Exception as error:  # noqa: BLE001
            log.error("Auto-reply failed: %s", error)
        return


def help_embed() -> discord.Embed:
    embed = discord.Embed(
        colour=discord.Colour(GREEN),
        title=texts.HELP_TITLE,
        description=texts.HELP_DESCRIPTION,
    )
    for name, value in texts.HELP_FIELDS:
        embed.add_field(name=name, value=value, inline=False)
    return embed


def serverinfo_embed(guild: discord.Guild) -> discord.Embed:
    embed = discord.Embed(colour=discord.Colour(GREEN), title=texts.SERVERINFO_TITLE)
    if guild.icon:
        embed.set_thumbnail(url=guild.icon.url)
    embed.add_field(name="الاسم", value=guild.name, inline=True)
    embed.add_field(name="المعرّف", value=str(guild.id), inline=True)
    embed.add_field(name="المالك", value=f"<@{guild.owner_id}>", inline=True)
    embed.add_field(name="الأعضاء", value=str(guild.member_count), inline=True)
    embed.add_field(name="القنوات", value=str(len(guild.channels)), inline=True)
    embed.add_field(name="الرتب", value=str(len(guild.roles)), inline=True)
    embed.add_field(
        name="تاريخ الإنشاء",
        value=discord.utils.format_dt(guild.created_at, style="F"),
        inline=False,
    )
    return embed


def members_embed(guild: discord.Guild) -> discord.Embed:
    bots = sum(1 for member in guild.members if member.bot)
    online = sum(
        1
        for member in guild.members
        if member.status is not discord.Status.offline
    )
    total = guild.member_count
    embed = discord.Embed(colour=discord.Colour(GREEN), title=texts.MEMBERS_TITLE)
    embed.add_field(name=texts.MEMBERS_LABELS["total"], value=str(total), inline=True)
    embed.add_field(name=texts.MEMBERS_LABELS["humans"], value=str(max(total - bots, 0)), inline=True)
    embed.add_field(name=texts.MEMBERS_LABELS["bots"], value=str(bots), inline=True)
    embed.add_field(name=texts.MEMBERS_LABELS["online"], value=str(online), inline=True)
    return embed


def userinfo_embed(member: discord.Member) -> discord.Embed:
    embed = discord.Embed(colour=discord.Colour(GREEN), title=texts.USERINFO_TITLE)
    embed.set_thumbnail(url=member.display_avatar.url)
    embed.add_field(name="الاسم", value=member.mention, inline=True)
    embed.add_field(name="المعرّف", value=str(member.id), inline=True)
    embed.add_field(name="بوت", value="نعم" if member.bot else "لا", inline=True)
    embed.add_field(
        name="انضم للسيرفر",
        value=discord.utils.format_dt(member.joined_at, style="F") if member.joined_at else "غير معروف",
        inline=False,
    )
    embed.add_field(
        name="أنشأ الحساب",
        value=discord.utils.format_dt(member.created_at, style="F"),
        inline=False,
    )
    roles = [role.mention for role in member.roles if role != member.guild.default_role]
    embed.add_field(name="الرتب", value=" ".join(roles[:15]) or "لا يوجد", inline=False)
    return embed


async def toggle_role(member: discord.Member, role_id: str):
    allowed = {rid for rid, _ in SELF_ROLES}
    if role_id not in allowed:
        return None, texts.ROLES_TEXT["not_allowed"]
    role = member.guild.get_role(int(role_id))
    if role is None:
        return None, texts.ROLES_TEXT["not_allowed"]
    me = member.guild.me
    if me is None or role >= me.top_role:
        return None, texts.ROLES_TEXT["hierarchy"]
    if role in member.roles:
        await member.remove_roles(role, reason="Self-assigned role removed by member")
        return "removed", role.name
    await member.add_roles(role, reason="Self-assigned role added by member")
    return "added", role.name


def role_options(guild: discord.Guild):
    options = []
    for role_id, label in SELF_ROLES[:25]:
        role = guild.get_role(int(role_id))
        if role is None or role.managed:
            continue
        options.append(discord.SelectOption(label=label[:100], value=str(role.id)))
    return options


class RoleSelect(discord.ui.Select):
    def __init__(self, guild: discord.Guild, options):
        super().__init__(placeholder=texts.ROLES_TEXT["description"], options=options)

    async def callback(self, interaction: discord.Interaction):
        action, value = await toggle_role(interaction.user, self.values[0])
        if action is None:
            await interaction.response.send_message(value, ephemeral=True)
            return
        text = texts.ROLES_TEXT["added" if action == "added" else "removed"].format(role=value)
        await interaction.response.send_message(text, ephemeral=True)


@tree.command(name="help", description="قائمة أوامر البوت")
async def help_command(interaction: discord.Interaction):
    await interaction.response.send_message(embed=help_embed(), ephemeral=True)


@tree.command(name="serverinfo", description="معلومات السيرفر")
async def serverinfo_command(interaction: discord.Interaction):
    if interaction.guild is None:
        await interaction.response.send_message(texts.ERROR_GUILD_ONLY, ephemeral=True)
        return
    await interaction.response.send_message(embed=serverinfo_embed(interaction.guild))


@tree.command(name="members", description="عدد الأعضاء في السيرفر")
async def members_command(interaction: discord.Interaction):
    if interaction.guild is None:
        await interaction.response.send_message(texts.ERROR_GUILD_ONLY, ephemeral=True)
        return
    await interaction.response.send_message(embed=members_embed(interaction.guild))


@tree.command(name="userinfo", description="معلومات عضو")
@app_commands.describe(member="العضو المطلوب (افتراضيًا أنت)")
async def userinfo_command(interaction: discord.Interaction, member: discord.Member | None = None):
    if interaction.guild is None:
        await interaction.response.send_message(texts.ERROR_GUILD_ONLY, ephemeral=True)
        return
    await interaction.response.send_message(embed=userinfo_embed(member or interaction.user))


@tree.command(name="roles", description="الرتب المتاحة للأخذ الذاتي")
async def roles_command(interaction: discord.Interaction):
    if interaction.guild is None:
        await interaction.response.send_message(texts.ERROR_GUILD_ONLY, ephemeral=True)
        return
    options = role_options(interaction.guild)
    if not options:
        await interaction.response.send_message(texts.ROLES_TEXT["empty"], ephemeral=True)
        return
    view = discord.ui.View()
    view.add_item(RoleSelect(interaction.guild, options))
    await interaction.response.send_message(
        texts.ROLES_TEXT["description"], view=view, ephemeral=True
    )


if SELF_ROLES:
    @tree.command(name="role", description="خذ رتبة أو أزلها من نفسك")
    @app_commands.describe(role="الرتبة")
    @app_commands.choices(
        role=[
            app_commands.Choice(name=label, value=role_id)
            for role_id, label in SELF_ROLES[:25]
        ]
    )
    async def role_command(interaction: discord.Interaction, role: app_commands.Choice[str]):
        if interaction.guild is None:
            await interaction.response.send_message(texts.ERROR_GUILD_ONLY, ephemeral=True)
            return
        action, value = await toggle_role(interaction.user, role.value)
        if action is None:
            await interaction.response.send_message(value, ephemeral=True)
            return
        text = texts.ROLES_TEXT["added" if action == "added" else "removed"].format(role=value)
        await interaction.response.send_message(text, ephemeral=True)


@tree.command(name="ping", description="سرعة استجابة البوت")
async def ping_command(interaction: discord.Interaction):
    await interaction.response.send_message(
        f"pong 🏓 {round(client.latency * 1000)}ms", ephemeral=True
    )


async def start_health_server():
    async def health(request):
        return web.Response(text=f"Blocks Bot is running. {client.user or 'connecting'}")

    app = web.Application()
    app.router.add_get("/", health)
    runner = web.AppRunner(app)
    await runner.setup()
    site = web.TCPSite(runner, "0.0.0.0", PORT)
    await site.start()
    log.info("Health endpoint listening on %s", PORT)


async def main():
    if not TOKEN:
        raise SystemExit("DISCORD_TOKEN is missing.")
    if PORT:
        await start_health_server()
    async with client:
        await client.start(TOKEN)


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        pass
