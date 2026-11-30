import {
  ColorResolvable,
  ChatInputCommandInteraction,
  EmbedBuilder,
  SlashCommandBuilder,
  User,
} from 'discord.js';

import { getActivity, incStars, startCooldown } from '@parthenonlab/services';

import { COLORS, COPY, EMOJIS } from '@/constants';

import { replyEphemeral, sendReply } from '../helpers';

/** How long a user waits between stars. */
const COOLDOWN_MS = 24 * 60 * 60 * 1000;

const TEXT = {
  NAME: 'star',
  DESCRIPTION: 'Give a star as a form of endorsement',
  OPTIONS: { USER: { NAME: 'user', DESCRIPTION: 'Enter recipient username' } },
  SELF: `You can't give yourself a star. ${EMOJIS.STAR.INVALID}`,
  ON_COOLDOWN: (next: Date) =>
    `You already gave a star today. Next star available <t:${Math.floor(next.getTime() / 1000)}:R>. ${EMOJIS.STAR.INVALID}`,
};

/** `/star`: give another member a star, once per cooldown. */
export const Star = {
  data: new SlashCommandBuilder()
    .setName(TEXT.NAME)
    .setDescription(TEXT.DESCRIPTION)
    .addUserOption(option =>
      option
        .setName(TEXT.OPTIONS.USER.NAME)
        .setDescription(TEXT.OPTIONS.USER.DESCRIPTION)
        .setRequired(true),
    ),
  feature: 'star' as const,
  execute: async (
    interaction: ChatInputCommandInteraction,
    recipient: User,
  ) => {
    if (interaction.user.id === recipient.id) {
      await replyEphemeral(interaction, TEXT.SELF);
      return;
    }

    const now = new Date();

    // Checks and starts the cooldown in one update, so two stars at once can't both pass
    const started = await startCooldown(
      interaction.user.id,
      'star',
      COOLDOWN_MS,
      now,
      { 'star.total_given': 1 },
    );

    if (!started) {
      const lastUsed = (await getActivity(interaction.user.id, 'star'))
        ?.last_used;

      if (lastUsed && now.getTime() - lastUsed.getTime() < COOLDOWN_MS) {
        const nextStar = new Date(lastUsed.getTime() + COOLDOWN_MS);
        await replyEphemeral(interaction, TEXT.ON_COOLDOWN(nextStar));
        return;
      }

      await replyEphemeral(interaction, COPY.ERROR.GENERIC);
      return;
    }

    await incStars({ discord_id: recipient.id }, 1);

    const botEmbed = new EmbedBuilder()
      .setColor(COLORS.YELLOW as ColorResolvable)
      .setTitle(
        `${recipient.displayName} got a star from ${interaction.user.displayName}!`,
      )
      .setDescription(
        `Endorse a community member by giving them a star! ${EMOJIS.STAR.EMBED}`,
      );

    await sendReply(interaction, { embeds: [botEmbed] });
  },
  getName: (): string => TEXT.NAME,
};
