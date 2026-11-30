import {
  ChatInputCommandInteraction,
  ColorResolvable,
  EmbedBuilder,
  GuildMember,
  SlashCommandBuilder,
} from 'discord.js';

import { getActivity, incCash, startCooldown } from '@parthenonlab/services';

import { COLORS, CONFIG, COPY, ECONOMY, EMOJIS } from '@/constants';

import { replyEphemeral, sendReply } from '../helpers';

const TEXT = {
  NAME: 'claim',
  DESCRIPTION: `Claim your daily ${COPY.CURRENCY.PLURAL}`,
  ON_COOLDOWN: (next: Date) =>
    `You already claimed today. Next claim available <t:${Math.floor(next.getTime() / 1000)}:R>.`,
};

const getTwitchTierBonus = (member: GuildMember): number => {
  const roles = CONFIG.ROLES.SUBSCRIBER;
  if (member.roles.cache.has(roles.TWITCH_TIER3))
    return ECONOMY.CLAIM.BONUS.TWITCH_TIER3;
  if (member.roles.cache.has(roles.TWITCH_TIER2))
    return ECONOMY.CLAIM.BONUS.TWITCH_TIER2;
  if (member.roles.cache.has(roles.TWITCH_TIER1))
    return ECONOMY.CLAIM.BONUS.TWITCH_TIER1;
  return 0;
};

/** `/claim`: pay the daily silver reward, with subscriber and booster bonuses, once per cooldown. */
export const Claim = {
  data: new SlashCommandBuilder()
    .setName(TEXT.NAME)
    .setDescription(TEXT.DESCRIPTION),
  feature: 'claim' as const,
  execute: async (
    interaction: ChatInputCommandInteraction,
    member: GuildMember,
  ) => {
    const now = new Date();

    // Checks and starts the cooldown in one update, so two claims at once can't both pass
    const started = await startCooldown(
      interaction.user.id,
      'claim',
      ECONOMY.CLAIM.COOLDOWN_MS,
      now,
    );

    if (!started) {
      const lastUsed = (await getActivity(interaction.user.id, 'claim'))
        ?.last_used;

      if (
        lastUsed &&
        now.getTime() - lastUsed.getTime() < ECONOMY.CLAIM.COOLDOWN_MS
      ) {
        const nextClaim = new Date(
          lastUsed.getTime() + ECONOMY.CLAIM.COOLDOWN_MS,
        );
        await replyEphemeral(interaction, TEXT.ON_COOLDOWN(nextClaim));
        return;
      }

      await replyEphemeral(interaction, COPY.ERROR.GENERIC);
      return;
    }

    const twitchBonus = getTwitchTierBonus(member);
    const discordSubBonus = member.roles.cache.has(
      CONFIG.ROLES.SUBSCRIBER.DISCORD,
    )
      ? ECONOMY.CLAIM.BONUS.DISCORD_SUB
      : 0;
    const nitroBonus = member.premiumSince
      ? ECONOMY.CLAIM.BONUS.NITRO_BOOSTER
      : 0;
    const total =
      ECONOMY.CLAIM.BASE + twitchBonus + discordSubBonus + nitroBonus;

    await incCash({ discord_id: interaction.user.id }, total);

    const lines: string[] = [
      `Base Reward: \`${ECONOMY.CLAIM.BASE}\` ${EMOJIS.CURRENCY}`,
    ];
    if (twitchBonus)
      lines.push(
        `Twitch Subscriber Bonus: \`${twitchBonus}\` ${EMOJIS.CURRENCY}`,
      );
    if (discordSubBonus)
      lines.push(
        `Discord Subscriber Bonus: \`${discordSubBonus}\` ${EMOJIS.CURRENCY}`,
      );
    if (nitroBonus)
      lines.push(`Nitro Booster Bonus: \`${nitroBonus}\` ${EMOJIS.CURRENCY}`);
    lines.push(`\n**TOTAL:** \`${total}\` ${EMOJIS.CURRENCY}`);

    const embed = new EmbedBuilder()
      .setColor(COLORS.BLUE as ColorResolvable)
      .setTitle(`${interaction.user.displayName} claimed their daily reward!`)
      .setDescription(lines.join('\n'));

    await sendReply(interaction, { embeds: [embed] });
  },
  getName: (): string => TEXT.NAME,
};
