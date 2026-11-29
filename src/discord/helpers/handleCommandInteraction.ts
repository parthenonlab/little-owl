import {
  ChatInputCommandInteraction,
  CommandInteractionOptionResolver,
} from 'discord.js';

import { CONFIG, EMOJIS } from '@/constants';
import { findOrCreateDiscordUser } from '@/services/user';

import * as dc from '../commands';

import { checkFeatureEnabled } from './checkFeatureEnabled';
import { reply } from './reply';

const COMMANDS = Object.values(dc);

/**
 * Route a slash command interaction to the appropriate command handler.
 * Checks the command's feature first, so a disabled command never looks up or creates users.
 *
 * @param interaction - The slash command interaction to handle.
 */
export const handleCommandInteraction = async (
  interaction: ChatInputCommandInteraction,
) => {
  if (interaction.user.bot) return;

  const command = COMMANDS.find(
    cmd => cmd.getName() === interaction.commandName,
  );

  if (command && 'feature' in command) {
    if (!(await checkFeatureEnabled(command.feature, interaction))) return;
  }

  const replyNoBot = () => {
    reply({
      content: `I'm only accepting human members for this command. ${EMOJIS.CUSTOM.BOT}`,
      ephemeral: true,
      interaction: interaction,
    });
  };

  if (interaction.commandName === dc.AccountLink.getName()) {
    const user = await findOrCreateDiscordUser(interaction.user);
    if (!user) return;

    return dc.AccountLink.execute(interaction, user);
  }

  if (interaction.commandName === dc.Help.getName()) {
    return dc.Help.execute(interaction);
  }

  if (interaction.commandName === dc.Sleep.getName()) {
    return dc.Sleep.execute(interaction);
  }

  if (interaction.commandName === dc.Settings.getName()) {
    return dc.Settings.execute(interaction);
  }

  if (interaction.commandName === dc.Star.getName()) {
    const options = interaction.options as CommandInteractionOptionResolver;
    const recipient = options.getUser('user');

    if (!recipient) return;
    if (recipient.bot) return replyNoBot();

    // The recipient may have no record yet, and the star would be lost
    if (!(await findOrCreateDiscordUser(recipient))) return;

    return dc.Star.execute(interaction, recipient);
  }

  const isInCasinoChannel =
    interaction.channelId === CONFIG.CHANNELS.MAIN.CASINO ||
    interaction.channelId === CONFIG.CHANNELS.MAIN.STAGE;

  const isInBotChannel =
    interaction.channelId === CONFIG.CHANNELS.MAIN.CASINO ||
    interaction.channelId === CONFIG.CHANNELS.MAIN.OWL ||
    interaction.channelId === CONFIG.CHANNELS.MAIN.STAGE;

  if (!isInBotChannel) {
    reply({
      content: 'Please use this command in one of the bot channels.',
      ephemeral: true,
      interaction: interaction,
    });
    return;
  }

  if (interaction.commandName === dc.Claim.getName()) {
    const member = await interaction.guild?.members.fetch(interaction.user.id);
    if (!member) return;

    return dc.Claim.execute(interaction, member);
  }

  if (interaction.commandName === dc.Points.getName()) {
    const user = await findOrCreateDiscordUser(interaction.user);
    if (!user) return;

    return dc.Points.execute(interaction, user);
  }

  if (interaction.commandName === dc.Explore.getName()) {
    return dc.Explore.execute(interaction);
  }

  if (interaction.commandName === dc.Gamble.getName()) {
    if (!isInCasinoChannel) {
      reply({
        content: 'Please use the #casino channel to gamble your points.',
        ephemeral: true,
        interaction: interaction,
      });
      return;
    }

    const user = await findOrCreateDiscordUser(interaction.user);
    if (!user) return;

    return dc.Gamble.execute(interaction, user);
  }

  if (interaction.commandName === dc.Inventory.getName()) {
    const user = await findOrCreateDiscordUser(interaction.user);
    if (!user) return;

    return dc.Inventory.execute(interaction, user);
  }

  if (interaction.commandName === dc.Shop.getName()) {
    const user = await findOrCreateDiscordUser(interaction.user);
    if (!user) return;

    return dc.Shop.execute(interaction, user);
  }

  if (interaction.commandName === dc.Pokedex.getName()) {
    return dc.Pokedex.execute(interaction);
  }

  if (interaction.commandName === dc.Profile.getName()) {
    const user = await findOrCreateDiscordUser(interaction.user);
    if (!user) return;

    return dc.Profile.execute(interaction, user);
  }

  if (interaction.commandName === dc.Leaderboard.getName()) {
    return dc.Leaderboard.execute(interaction);
  }

  if (interaction.commandName === dc.Give.getName()) {
    const options = interaction.options as CommandInteractionOptionResolver;
    const mentioned = options.getUser('user');

    if (!mentioned) return;
    if (mentioned.bot) return replyNoBot();

    const user = await findOrCreateDiscordUser(interaction.user);
    const recipient = await findOrCreateDiscordUser(mentioned);

    if (!user || !recipient) return;
    return dc.Give.execute(interaction, user, mentioned);
  }

  if (interaction.commandName === dc.Bonus.getName()) {
    const options = interaction.options as CommandInteractionOptionResolver;
    const mentioned = options.getUser('user');

    if (!mentioned) return;
    if (mentioned.bot) return replyNoBot();

    const recipient = await findOrCreateDiscordUser(mentioned);

    if (!recipient) return;
    return dc.Bonus.execute(interaction, mentioned);
  }

  if (interaction.commandName === dc.CoinFlip.getName()) {
    return dc.CoinFlip.execute(interaction);
  }

  if (interaction.commandName === dc.EightBall.getName()) {
    return dc.EightBall.execute(interaction);
  }
};
