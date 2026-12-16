'use strict';

function list(value) {
  return (value || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function selfRoles(value) {
  return list(value).map((entry) => {
    const [id, ...rest] = entry.split(':');
    return { id: id.trim(), label: rest.join(':').trim() || id.trim() };
  });
}

module.exports = {
  token: process.env.DISCORD_TOKEN || '',
  guildId: (process.env.GUILD_ID || '').trim(),
  welcomeChannelId: (process.env.WELCOME_CHANNEL_ID || '').trim(),
  selfRoles: selfRoles(process.env.SELF_ROLES),
  port: Number(process.env.PORT || 0),
};
