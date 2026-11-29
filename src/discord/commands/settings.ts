import { ChatInputCommandInteraction, SlashCommandBuilder } from 'discord.js';

import { COPY, FEATURES } from '@/constants';
import { Feature } from '@/interfaces/settings';
import { getENV } from '@/lib/config';
import { getFeatures, setFeatureEnabled } from '@/state/settings';

import { log, reply } from '../helpers';

const isFeature = (value: string): value is Feature =>
  (FEATURES as readonly string[]).includes(value);

const label = (enabled: boolean) => (enabled ? 'on' : 'off');

const viewSettings = (interaction: ChatInputCommandInteraction) => {
  const features = getFeatures();

  const lines = FEATURES.map(
    feature => `\`${feature}\`: ${label(features[feature])}`,
  );

  return reply({
    content: `**Features**\n\n${lines.join('\n')}`,
    ephemeral: true,
    interaction,
  });
};

const toggleSetting = async (interaction: ChatInputCommandInteraction) => {
  const value = interaction.options.getString(COPY.SETTINGS.OPTION1_NAME, true);
  const enabled = interaction.options.getBoolean(
    COPY.SETTINGS.OPTION2_NAME,
    true,
  );

  if (!isFeature(value)) {
    return reply({ content: COPY.ERROR.GENERIC, ephemeral: true, interaction });
  }

  if (getFeatures()[value] === enabled) {
    return reply({
      content: `\`${value}\` is already ${label(enabled)}.`,
      ephemeral: true,
      interaction,
    });
  }

  const saved = await setFeatureEnabled(value, enabled);

  if (!saved) {
    return reply({ content: COPY.ERROR.GENERIC, ephemeral: true, interaction });
  }

  await reply({
    content: `\`${value}\` is now ${label(enabled)}.`,
    interaction,
  });

  await log({
    type: 'settings',
    description: `${interaction.user.username} turned \`${value}\` ${label(enabled)}.`,
  });
};

export const Settings = {
  data: new SlashCommandBuilder()
    .setName(COPY.SETTINGS.NAME)
    .setDescription(COPY.SETTINGS.DESCRIPTION)
    .addSubcommand(subcommand =>
      subcommand
        .setName(COPY.SETTINGS.VIEW_NAME)
        .setDescription(COPY.SETTINGS.VIEW_DESCRIPTION),
    )
    .addSubcommand(subcommand =>
      subcommand
        .setName(COPY.SETTINGS.TOGGLE_NAME)
        .setDescription(COPY.SETTINGS.TOGGLE_DESCRIPTION)
        .addStringOption(option =>
          option
            .setName(COPY.SETTINGS.OPTION1_NAME)
            .setDescription(COPY.SETTINGS.OPTION1_DESCRIPTION)
            .setRequired(true)
            // Discord allows at most 25 choices
            .addChoices(
              ...FEATURES.map(feature => ({ name: feature, value: feature })),
            ),
        )
        .addBooleanOption(option =>
          option
            .setName(COPY.SETTINGS.OPTION2_NAME)
            .setDescription(COPY.SETTINGS.OPTION2_DESCRIPTION)
            .setRequired(true),
        ),
    ),
  execute: async (interaction: ChatInputCommandInteraction) => {
    const { ADMIN_SERVER_ID } = getENV();

    if (interaction.guildId !== ADMIN_SERVER_ID) {
      return reply({
        content: COPY.SETTINGS.ADMIN_ONLY,
        ephemeral: true,
        interaction,
      });
    }

    if (interaction.options.getSubcommand() === COPY.SETTINGS.VIEW_NAME) {
      return viewSettings(interaction);
    }

    return toggleSetting(interaction);
  },
  getName: (): string => {
    return COPY.SETTINGS.NAME;
  },
};
