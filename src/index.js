'use strict';

const http = require('node:http');
const {
  Client,
  GatewayIntentBits,
  Partials,
  EmbedBuilder,
  SlashCommandBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  MessageFlags,
  ChannelType,
} = require('discord.js');

const config = require('./config');
const copy = require('./copy');

if (!config.token) {
  console.error('DISCORD_TOKEN is missing. Set it in the environment before starting the bot.');
  process.exit(1);
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
  partials: [Partials.Channel],
});

const GREEN = 0x3ddc84;
const replyCooldownMs = 30 * 1000;
const lastReply = new Map();

function fill(template, values) {
  return template.replace(/\{(\w+)\}/g, (_, key) => (values[key] ?? ''));
}

function isSelfRole(id) {
  return config.selfRoles.some((role) => role.id === id);
}

function assignableRoles(guild) {
  return config.selfRoles
    .map((entry) => ({ ...entry, role: guild.roles.cache.get(entry.id) }))
    .filter((entry) => entry.role && !entry.role.managed && entry.role.id !== guild.id);
}

function welcomeChannel(guild) {
  if (config.welcomeChannelId) {
    const channel = guild.channels.cache.get(config.welcomeChannelId);
    if (channel && channel.isTextBased()) return channel;
  }
  const named = guild.channels.cache.find(
    (channel) =>
      channel.isTextBased() &&
      channel.type === ChannelType.GuildText &&
      /welcome|ترحيب|الترحيب/i.test(channel.name),
  );
  if (named) return named;
  return guild.systemChannel && guild.systemChannel.isTextBased() ? guild.systemChannel : null;
}

async function sendWelcome(member) {
  const channel = welcomeChannel(member.guild);
  if (!channel) {
    console.warn('No welcome channel found; skipped welcome for', member.user.tag);
    return;
  }
  const count = member.guild.memberCount;
  const embed = new EmbedBuilder()
    .setColor(GREEN)
    .setTitle(fill(copy.welcome.title, { server: member.guild.name }))
    .setDescription(
      [
        fill(copy.welcome.body, { user: `${member}`, count: `${count}` }),
        fill(copy.welcome.hint, {}),
      ].join('\n'),
    )
    .setThumbnail(member.user.displayAvatarURL({ size: 256 }))
    .setTimestamp();
  try {
    await channel.send({ content: `${member}`, embeds: [embed] });
  } catch (error) {
    console.error('Failed to send welcome message:', error.message);
  }
}

function autoReply(message) {
  if (!message.guild || message.author.bot) return null;
  if (message.content.startsWith('/')) return null;
  const text = message.content.toLowerCase();
  for (const rule of copy.autoReplies) {
    if (!rule.keys.some((key) => text.includes(key.toLowerCase()))) continue;
    const key = `${message.channelId}:${rule.keys[0]}`;
    const now = Date.now();
    if (now - (lastReply.get(key) || 0) < replyCooldownMs) return null;
    lastReply.set(key, now);
    return rule.reply;
  }
  return null;
}

const commands = [
  new SlashCommandBuilder().setName('help').setDescription('قائمة أوامر البوت'),
  new SlashCommandBuilder().setName('serverinfo').setDescription('معلومات السيرفر'),
  new SlashCommandBuilder().setName('members').setDescription('عدد الأعضاء في السيرفر'),
  new SlashCommandBuilder()
    .setName('userinfo')
    .setDescription('معلومات عضو')
    .addUserOption((option) =>
      option.setName('member').setDescription('العضو المطلوب (افتراضيًا أنت)').setRequired(false),
    ),
  new SlashCommandBuilder().setName('roles').setDescription('الرتب المتاحة للأخذ الذاتي'),
  new SlashCommandBuilder().setName('ping').setDescription('سرعة استجابة البوت'),
];

if (config.selfRoles.length) {
  commands.push(
    new SlashCommandBuilder()
      .setName('role')
      .setDescription('خذ رتبة أو أزلها من نفسك')
      .addStringOption((option) => {
        option.setName('role').setDescription('الرتبة').setRequired(true);
        option.addChoices(
          ...config.selfRoles.slice(0, 25).map((entry) => ({ name: entry.label, value: entry.id })),
        );
        return option;
      }),
  );
}

const commandData = commands.map((command) => command.toJSON());

async function registerCommands() {
  if (config.guildId) {
    const guild = await client.guilds.fetch(config.guildId);
    await guild.commands.set(commandData);
    console.log(`Registered ${commandData.length} commands on guild ${guild.name}.`);
    return;
  }
  await client.application.commands.set(commandData);
  console.log(`Registered ${commandData.length} global commands (may take up to an hour to appear).`);
}

function helpEmbed() {
  return new EmbedBuilder()
    .setColor(GREEN)
    .setTitle(copy.commands.help.title)
    .setDescription(copy.commands.help.description)
    .addFields(copy.commands.help.fields);
}

function serverInfoEmbed(guild) {
  const embed = new EmbedBuilder()
    .setColor(GREEN)
    .setTitle(copy.commands.serverinfo.title)
    .setThumbnail(guild.iconURL({ size: 256 }) || null)
    .addFields(
      { name: 'الاسم', value: guild.name, inline: true },
      { name: 'المعرّف', value: guild.id, inline: true },
      { name: 'المالك', value: `<@${guild.ownerId}>`, inline: true },
      { name: 'الأعضاء', value: `${guild.memberCount}`, inline: true },
      { name: 'القنوات', value: `${guild.channels.cache.size}`, inline: true },
      { name: 'الرتب', value: `${guild.roles.cache.size}`, inline: true },
      {
        name: 'تاريخ الإنشاء',
        value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:F>`,
        inline: false,
      },
    )
    .setTimestamp();
  return embed;
}

function membersEmbed(guild) {
  const bots = guild.members.cache.filter((member) => member.user.bot).size;
  const total = guild.memberCount;
  const online = guild.members.cache.filter(
    (member) => member.presence && member.presence.status !== 'offline',
  ).length;
  return new EmbedBuilder()
    .setColor(GREEN)
    .setTitle(copy.commands.members.title)
    .addFields(
      { name: copy.commands.members.total, value: `${total}`, inline: true },
      { name: copy.commands.members.humans, value: `${Math.max(total - bots, 0)}`, inline: true },
      { name: copy.commands.members.bots, value: `${bots}`, inline: true },
      { name: copy.commands.members.online, value: `${online}`, inline: true },
    )
    .setTimestamp();
}

function userInfoEmbed(member) {
  return new EmbedBuilder()
    .setColor(GREEN)
    .setTitle(copy.commands.userinfo.title)
    .setThumbnail(member.user.displayAvatarURL({ size: 256 }))
    .addFields(
      { name: 'الاسم', value: `${member}`, inline: true },
      { name: 'المعرّف', value: member.id, inline: true },
      { name: 'بوت', value: member.user.bot ? 'نعم' : 'لا', inline: true },
      {
        name: 'انضم للسيرفر',
        value: member.joinedTimestamp ? `<t:${Math.floor(member.joinedTimestamp / 1000)}:F>` : 'غير معروف',
        inline: false,
      },
      {
        name: 'أنشأ الحساب',
        value: `<t:${Math.floor(member.user.createdTimestamp / 1000)}:F>`,
        inline: false,
      },
      {
        name: 'الرتب',
        value:
          member.roles.cache
            .filter((role) => role.id !== member.guild.id)
            .map((role) => `${role}`)
            .slice(0, 15)
            .join(' ') || 'لا يوجد',
        inline: false,
      },
    )
    .setTimestamp();
}

async function toggleRole(member, roleId) {
  if (!isSelfRole(roleId)) return { error: copy.commands.roles.notAllowed };
  const role = member.guild.roles.cache.get(roleId);
  if (!role) return { error: copy.commands.roles.notAllowed };
  const me = member.guild.members.me;
  if (!me || role.position >= me.roles.highest.position) {
    return { error: copy.commands.roles.hierarchy };
  }
  if (member.roles.cache.has(roleId)) {
    await member.roles.remove(roleId, 'Self-assigned role removed by member');
    return { removed: role.name };
  }
  await member.roles.add(roleId, 'Self-assigned role added by member');
  return { added: role.name };
}

client.once('clientReady', async () => {
  console.log(`Logged in as ${client.user.tag} (${client.user.id}).`);
  try {
    await registerCommands();
  } catch (error) {
    console.error('Command registration failed:', error.message);
  }
});

client.on('guildMemberAdd', (member) => {
  sendWelcome(member).catch((error) => console.error('welcome error:', error.message));
});

client.on('messageCreate', async (message) => {
  const reply = autoReply(message);
  if (!reply) return;
  try {
    await message.reply({ content: reply, allowedMentions: { repliedUser: false } });
  } catch (error) {
    console.error('auto-reply failed:', error.message);
  }
});

client.on('interactionCreate', async (interaction) => {
  try {
    if (interaction.isStringSelectMenu() && interaction.customId === 'self-roles') {
      const member = interaction.member;
      const roleId = interaction.values[0];
      const result = await toggleRole(member, roleId);
      if (result.error) {
        await interaction.reply({ content: result.error, flags: MessageFlags.Ephemeral });
        return;
      }
      const text = result.added
        ? fill(copy.commands.roles.added, { role: result.added })
        : fill(copy.commands.roles.removed, { role: result.removed });
      await interaction.reply({ content: text, flags: MessageFlags.Ephemeral });
      return;
    }

    if (!interaction.isChatInputCommand()) return;
    const guild = interaction.guild;
    if (!guild) {
      await interaction.reply({ content: copy.commands.errors.guildOnly, flags: MessageFlags.Ephemeral });
      return;
    }

    switch (interaction.commandName) {
      case 'help':
        await interaction.reply({ embeds: [helpEmbed()], flags: MessageFlags.Ephemeral });
        break;
      case 'serverinfo':
        await interaction.reply({ embeds: [serverInfoEmbed(guild)] });
        break;
      case 'members':
        await interaction.reply({ embeds: [membersEmbed(guild)] });
        break;
      case 'userinfo': {
        const target = interaction.options.getMember('member') || interaction.member;
        await interaction.reply({ embeds: [userInfoEmbed(target)] });
        break;
      }
      case 'roles': {
        const roles = assignableRoles(guild);
        if (!roles.length) {
          await interaction.reply({
            content: copy.commands.roles.empty,
            flags: MessageFlags.Ephemeral,
          });
          break;
        }
        const menu = new StringSelectMenuBuilder()
          .setCustomId('self-roles')
          .setPlaceholder(copy.commands.roles.description)
          .addOptions(
            roles.slice(0, 25).map((entry) => ({
              label: entry.label.slice(0, 100),
              value: entry.id,
            })),
          );
        await interaction.reply({
          content: copy.commands.roles.description,
          components: [new ActionRowBuilder().addComponents(menu)],
          flags: MessageFlags.Ephemeral,
        });
        break;
      }
      case 'role': {
        const roleId = interaction.options.getString('role', true);
        const result = await toggleRole(interaction.member, roleId);
        if (result.error) {
          await interaction.reply({ content: result.error, flags: MessageFlags.Ephemeral });
          break;
        }
        const text = result.added
          ? fill(copy.commands.roles.added, { role: result.added })
          : fill(copy.commands.roles.removed, { role: result.removed });
        await interaction.reply({ content: text, flags: MessageFlags.Ephemeral });
        break;
      }
      case 'ping':
        await interaction.reply({
          content: `pong 🏓 ${Math.round(client.ws.ping)}ms`,
          flags: MessageFlags.Ephemeral,
        });
        break;
      default:
        break;
    }
  } catch (error) {
    console.error('interaction error:', error);
    if (interaction.isRepliable() && !interaction.replied && !interaction.deferred) {
      interaction
        .reply({ content: copy.commands.errors.generic, flags: MessageFlags.Ephemeral })
        .catch(() => {});
    }
  }
});

client.on('error', (error) => console.error('client error:', error.message));
process.on('unhandledRejection', (error) => console.error('unhandled rejection:', error));

client.login(config.token).catch((error) => {
  console.error('Login failed:', error.message);
  process.exit(1);
});

if (config.port) {
  http
    .createServer((request, response) => {
      response.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' });
      response.end(`Blocks Bot is running. ${client.user ? client.user.tag : 'connecting'}`);
    })
    .listen(config.port, () => console.log(`Health endpoint listening on ${config.port}.`));
}
