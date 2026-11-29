import { ChatInputCommandInteraction, SlashCommandBuilder } from 'discord.js';

import { COPY, FEATURES } from '@/constants';
import { Feature } from '@/interfaces/settings';
import { getENV } from '@/lib/config';
import { clearEncounters } from '@/state/encounters';
import { getFeatures, setFeatureEnabled } from '@/state/settings';

import { log, reply } from '../helpers';

const TEXT = {
  NAME: 'settings',
  DESCRIPTION: '[Admin] View or toggle bot features',
  ADMIN_ONLY: 'This command is only available in the admin server.',
  SUBCOMMANDS: {
    VIEW: {
      NAME: 'view',
      DESCRIPTION: 'List every feature and whether it is on',
    },
    TOGGLE: { NAME: 'toggle', DESCRIPTION: 'Turn a feature on or off' },
  },
  OPTIONS: {
    FEATURE: { NAME: 'feature', DESCRIPTION: 'Feature to change' },
    ENABLED: {
      NAME: 'enabled',
      DESCRIPTION: 'Whether the feature should be on',
    },
  },
};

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
  const value = interaction.options.getString(TEXT.OPTIONS.FEATURE.NAME, true);
  const enabled = interaction.options.getBoolean(
    TEXT.OPTIONS.ENABLED.NAME,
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

  let content = `\`${value}\` is now ${label(enabled)}.`;

  // Encounters can't be finished while explore is off, so end them instead of leaving them stuck
  if (value === 'explore' && !enabled) {
    const cleared = clearEncounters();
    if (cleared > 0) content += ` Cancelled ${cleared} active encounter(s).`;
  }

  await reply({ content, interaction });

  await log({
    type: 'settings',
    description: `${interaction.user.username} turned \`${value}\` ${label(enabled)}.`,
  });
};

export const Settings = {
  data: new SlashCommandBuilder()
    .setName(TEXT.NAME)
    .setDescription(TEXT.DESCRIPTION)
    .addSubcommand(subcommand =>
      subcommand
        .setName(TEXT.SUBCOMMANDS.VIEW.NAME)
        .setDescription(TEXT.SUBCOMMANDS.VIEW.DESCRIPTION),
    )
    .addSubcommand(subcommand =>
      subcommand
        .setName(TEXT.SUBCOMMANDS.TOGGLE.NAME)
        .setDescription(TEXT.SUBCOMMANDS.TOGGLE.DESCRIPTION)
        .addStringOption(option =>
          option
            .setName(TEXT.OPTIONS.FEATURE.NAME)
            .setDescription(TEXT.OPTIONS.FEATURE.DESCRIPTION)
            .setRequired(true)
            // Discord allows at most 25 choices
            .addChoices(
              ...FEATURES.map(feature => ({ name: feature, value: feature })),
            ),
        )
        .addBooleanOption(option =>
          option
            .setName(TEXT.OPTIONS.ENABLED.NAME)
            .setDescription(TEXT.OPTIONS.ENABLED.DESCRIPTION)
            .setRequired(true),
        ),
    ),
  execute: async (interaction: ChatInputCommandInteraction) => {
    const { ADMIN_SERVER_ID } = getENV();

    if (interaction.guildId !== ADMIN_SERVER_ID) {
      return reply({
        content: TEXT.ADMIN_ONLY,
        ephemeral: true,
        interaction,
      });
    }

    if (interaction.options.getSubcommand() === TEXT.SUBCOMMANDS.VIEW.NAME) {
      return viewSettings(interaction);
    }

    return toggleSetting(interaction);
  },
  getName: (): string => {
    return TEXT.NAME;
  },
};
