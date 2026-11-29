import {
  ColorResolvable,
  ChatInputCommandInteraction,
  EmbedBuilder,
  MessageFlags,
  SlashCommandBuilder,
} from 'discord.js';

import { COLORS, COPY } from '@/constants';
import { logger } from '@/lib/logger';
import { getDiscordLeaderboard } from '@/services/user';

const TEXT = {
  NAME: 'leaderboard',
  DESCRIPTION: `Display a leaderboard based on amount of ${COPY.CURRENCY.PLURAL}`,
};

export const Leaderboard = {
  data: new SlashCommandBuilder()
    .setName(TEXT.NAME)
    .setDescription(TEXT.DESCRIPTION),
  feature: 'leaderboard' as const,
  execute: async (interaction: ChatInputCommandInteraction) => {
    try {
      const leaderboardUsers = await getDiscordLeaderboard('cash', 5);

      if (!leaderboardUsers.length) {
        await interaction.reply({
          content: `Awkward.. it looks like nobody has any ${COPY.CURRENCY.SINGLE} right now.`,
          flags: MessageFlags.Ephemeral,
        });
        return;
      }

      const medals = ['🥇', '🥈', '🥉'];
      const NAME_WIDTH = 20;

      const formattedCash = leaderboardUsers.map(u => u.cash.toLocaleString());
      const cashWidth = Math.max(...formattedCash.map(c => c.length));

      const rows = leaderboardUsers.map((user, i) => {
        const name = (user.discord_name || user.discord_username || '')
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

      await interaction.reply({ embeds: [embed] });
    } catch (error) {
      logger.error(
        {
          err: error,
          command: TEXT.NAME,
          discordId: interaction.user.id,
        },
        'Failed to reply to command',
      );
    }
  },
  getName: () => TEXT.NAME,
};
