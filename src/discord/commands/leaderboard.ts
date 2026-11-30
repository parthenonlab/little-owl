import {
  ColorResolvable,
  ChatInputCommandInteraction,
  EmbedBuilder,
  SlashCommandBuilder,
} from 'discord.js';

import { formatNumberToString } from '@parthenonlab/core';
import { getLeaderboard } from '@parthenonlab/services';

import { COLORS, COPY } from '@/constants';

import { replyEphemeral, sendReply } from '../helpers';

const TEXT = {
  NAME: 'leaderboard',
  DESCRIPTION: `Display a leaderboard based on amount of ${COPY.CURRENCY.PLURAL}`,
  EMPTY: `Awkward.. it looks like nobody has any ${COPY.CURRENCY.SINGLE} right now.`,
};

/** `/leaderboard`: show the top 5 users by silver. */
export const Leaderboard = {
  data: new SlashCommandBuilder()
    .setName(TEXT.NAME)
    .setDescription(TEXT.DESCRIPTION),
  feature: 'leaderboard' as const,
  execute: async (interaction: ChatInputCommandInteraction) => {
    const leaderboardUsers = await getLeaderboard('cash', 5);

    if (!leaderboardUsers.length) {
      await replyEphemeral(interaction, TEXT.EMPTY);
      return;
    }

    const medals = ['🥇', '🥈', '🥉'];
    const NAME_WIDTH = 20;

    const formattedCash = leaderboardUsers.map(u =>
      formatNumberToString(u.cash),
    );
    const cashWidth = Math.max(...formattedCash.map(c => c.length));

    const rows = leaderboardUsers.map((user, i) => {
      const name = (user.discord?.name || user.discord?.username || '')
        .slice(0, NAME_WIDTH)
        .padEnd(NAME_WIDTH);
      const cash = formattedCash[i].padStart(cashWidth);
      const medal = medals[i] ?? '';
      return `${i + 1}. ${name}  ${cash}  ${medal}`;
    });

    const description = `Here are the users with the highest ${COPY.CURRENCY.PLURAL}!`;
    const content = `\`\`\`\n${rows.join('\n')}\n\`\`\``;

    const embed = new EmbedBuilder()
      .setTitle('Leaderboard')
      .setColor(COLORS.BLUE as ColorResolvable)
      .addFields({ name: description, value: content });

    await sendReply(interaction, { embeds: [embed] });
  },
  getName: (): string => TEXT.NAME,
};
