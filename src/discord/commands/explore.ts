import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonInteraction,
  ButtonStyle,
  ChatInputCommandInteraction,
  ColorResolvable,
  EmbedBuilder,
  MessageFlags,
  SlashCommandBuilder,
} from 'discord.js';

import { COLORS, COPY, EMOJIS } from '@/constants';

import {
  EXPLORE,
  FLEE_PROMPTS,
  POKEMON_IMAGE_URLS,
  POKEMON_LIST,
  POKEMON_RARITY_WEIGHTS,
  POKEMON_SHINY_WEIGHTS,
  POKEMON_TYPE_EMOJIS,
  RUN_PROMPTS,
} from '@/constants/pokemon';

import { URLS } from '@/constants/urls';

import {
  PokeballObject,
  PokemonExplorePayload,
  PokemonRarity,
} from '@/interfaces/pokemon';

import { logger } from '@/lib/logger';
import { capitalize, weightedRandom } from '@/lib/utils';
import { getPCBoxCount, createCatch } from '@/services/catch';
import { incInventoryBalls } from '@/services/inventory';
import { findOrCreateDiscordUser } from '@/services/user';

import {
  deleteEncounter,
  endThrow,
  getEncounter,
  hasEncounter,
  isThrowing,
  setEncounter,
  startThrow,
} from '@/state/encounters';

import {
  getActiveSpawn,
  getExploreActions,
  getPCBoxCapacity,
  reply,
} from '../helpers';

const TEXT = {
  NAME: 'explore',
  DESCRIPTION: 'Explore the wild and find some Pokemon!',
};

const renderEmbedHeader = (
  title: string,
  authorIcon: string,
  pokemonIcon: string,
) => {
  return new EmbedBuilder()
    .setColor(COLORS.POKEMON.RED as ColorResolvable)
    .setAuthor({
      name: 'Exploring...',
      iconURL: authorIcon,
    })
    .setTitle(title)
    .setThumbnail(pokemonIcon);
};

/**
 * Throw a ball at the user's active encounter: catch it, or use up an attempt and let it flee at 0.
 *
 * @param interaction - The ball button click.
 * @param pokeball - The ball being thrown.
 * @param payload - The active encounter.
 */
const throwBall = async (
  interaction: ButtonInteraction,
  pokeball: PokeballObject,
  payload: PokemonExplorePayload,
) => {
  const inventory = await incInventoryBalls(
    interaction.user.id,
    pokeball.type,
    -1,
  );

  if (!inventory) {
    await interaction.reply({
      content: `You don't have any ${pokeball.label} left.`,
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const caught =
    pokeball.multiplier === Infinity ||
    Math.random() < (payload.catchRate / 255) * pokeball.multiplier;

  const rarityLabel = capitalize(payload.rarity);
  const variantLabel = capitalize(payload.variant);

  const genderLabel = payload.gender ? capitalize(payload.gender) : 'N/A';

  const pokemonTypes = payload.types
    .map(type => POKEMON_TYPE_EMOJIS[type])
    .join(' ');

  if (caught) {
    const title = `You caught ${payload.shiny ? 'Shiny ' : ''}${payload.name}!`;
    const description = `Pokédex ID: \`${payload.id}\` | Ball Used: ${pokeball.emoji}`;
    const details = `Rarity - \`${rarityLabel}\`\nGender - \`${genderLabel}\`\nVariant - \`${variantLabel}\``;

    const embed = renderEmbedHeader(
      title,
      payload.authorIcon,
      payload.pokemonIcon,
    );

    embed
      .setDescription(`${description}\n\n${details}\n\nType - ${pokemonTypes}`)
      .setImage(payload.pokemonImage)
      .setFooter({ text: `Caught: ${new Date()}` });

    const savedCatch = await createCatch({
      discord_id: interaction.user.id,
      original_trainer: interaction.user.id,
      pokemon_id: payload.id,
      gender: payload.gender,
      variant: 'normal',
      shiny: payload.shiny,
      ball_used: pokeball.type,
    });

    if (!savedCatch) {
      // Refund the ball and keep the encounter so the user can try again
      await incInventoryBalls(interaction.user.id, pokeball.type, 1);

      await interaction.reply({
        content: COPY.ERROR.GENERIC,
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    deleteEncounter(interaction.user.id);

    await interaction.deferUpdate();
    await interaction.editReply({ embeds: [embed], components: [] });

    return;
  }

  payload.attempts -= 1;

  const title = `A wild ${payload.shiny ? 'Shiny ' : ''}${payload.name} appeared!`;
  const titleLost = `${payload.shiny ? 'Shiny ' : ''}${payload.name} ran away!`;

  const description =
    payload.attempts < 2
      ? 'That was so close! Should we try again?'
      : 'The Pokémon broke free! Try again?';

  const embed = renderEmbedHeader(
    title,
    payload.authorIcon,
    payload.pokemonIcon,
  );

  if (payload.attempts === 0) {
    deleteEncounter(interaction.user.id);

    embed
      .setTitle(titleLost)
      .setDescription(FLEE_PROMPTS[payload.rarity])
      .setFooter({ text: `Seen: ${new Date()}` });

    await interaction.deferUpdate();
    await interaction.editReply({ embeds: [embed], components: [] });
    return;
  }

  embed
    .setDescription(description)
    .setImage(payload.pokemonImage)
    .setFooter({
      text: `Rarity: ${rarityLabel}  |  Gender: ${genderLabel}  |  Variant: ${variantLabel}`,
    });

  const row = await getExploreActions(interaction.user.id);

  await interaction.deferUpdate();
  await interaction.editReply({ embeds: [embed], components: [row] });
};

export const Explore = {
  data: new SlashCommandBuilder()
    .setName(TEXT.NAME)
    .setDescription(TEXT.DESCRIPTION),
  feature: 'explore' as const,
  execute: async (interaction: ChatInputCommandInteraction) => {
    if (hasEncounter(interaction.user.id)) {
      reply({
        content: COPY.ENCOUNTER_ACTIVE,
        ephemeral: true,
        interaction: interaction,
      });
      return;
    }

    const user = await findOrCreateDiscordUser(interaction.user);
    const boxFull = user
      ? (await getPCBoxCount(interaction.user.id)) >= getPCBoxCapacity(user)
      : false;

    const activeSpawn = getActiveSpawn();
    const rarity = weightedRandom(POKEMON_RARITY_WEIGHTS) as PokemonRarity;

    const pokemonPool = POKEMON_LIST.filter(pokemon => {
      return (
        pokemon.rarity === rarity &&
        (pokemon.activeSpawn === 'both' || pokemon.activeSpawn === activeSpawn)
      );
    });

    const selectedPokemon =
      pokemonPool[Math.floor(Math.random() * pokemonPool.length)];

    const gender = selectedPokemon.genderRatio
      ? weightedRandom(selectedPokemon.genderRatio)
      : null;

    const variant = weightedRandom(POKEMON_SHINY_WEIGHTS);
    const isShiny = variant === 'shiny';

    let imageName = variant;
    let iconName = selectedPokemon.slug;

    if (gender === 'female' && selectedPokemon.hasFemaleImage) {
      imageName = isShiny ? `${gender}-shiny` : gender;
      iconName = `${selectedPokemon.slug}-f`;
    }

    const pokemonImage = `${POKEMON_IMAGE_URLS.base}/pokemon/${selectedPokemon.id}/${imageName}.gif`;
    const pokemonIcon = `${POKEMON_IMAGE_URLS.pokemondb}/${variant}/${iconName}.png`;

    const rarityLabel = capitalize(rarity);
    const genderLabel = gender ? capitalize(gender) : 'N/A';
    const variantLabel = capitalize(variant);

    const payload: PokemonExplorePayload = {
      id: selectedPokemon.id,
      name: selectedPokemon.name,
      rarity,
      catchRate: selectedPokemon.catchRate,
      attempts: EXPLORE.ATTEMPTS,
      types: selectedPokemon.types,
      gender,
      variant,
      shiny: isShiny,
      pokemonImage,
      pokemonIcon,
      authorIcon: interaction.user.displayAvatarURL(),
    };

    if (!boxFull) {
      setEncounter(interaction.user.id, payload);
    }

    try {
      const title = `A wild ${isShiny ? 'Shiny ' : ''}${selectedPokemon.name} appeared!`;

      const embed = renderEmbedHeader(
        title,
        payload.authorIcon,
        payload.pokemonIcon,
      );

      embed
        .setDescription(
          boxFull
            ? 'Your PC Box is full! Release some Pokémon to catch more.'
            : 'Catch it or run away with the buttons below!',
        )
        .setImage(pokemonImage)
        .setFooter({
          text: `Rarity: ${rarityLabel}  |  Gender: ${genderLabel}  |  Variant: ${variantLabel}`,
        });

      if (boxFull) {
        const pcBoxButton = new ButtonBuilder()
          .setEmoji(EMOJIS.POKEMON.POKEBALL)
          .setLabel('PC Box')
          .setURL(URLS.PCBOX)
          .setStyle(ButtonStyle.Link);

        const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
          pcBoxButton,
        );

        await interaction.reply({ embeds: [embed], components: [row] });
      } else {
        const row = await getExploreActions(interaction.user.id);
        await interaction.reply({ embeds: [embed], components: [row] });
      }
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
  getName: (): string => {
    return TEXT.NAME;
  },
  onUseClick: async (
    interaction: ButtonInteraction,
    pokeball: PokeballObject,
  ) => {
    const payload = getEncounter(interaction.user.id);

    // The encounter was cancelled, fled, or lost to a restart: clear its leftover buttons
    if (!payload) {
      await interaction.update({ components: [] });
      return;
    }

    // A double-click sends two throws at once; ignore the second until the first finishes
    if (!startThrow(interaction.user.id)) {
      await interaction.deferUpdate();
      return;
    }

    try {
      await throwBall(interaction, pokeball, payload);
    } finally {
      endThrow(interaction.user.id);
    }
  },
  onRunClick: async (interaction: ButtonInteraction) => {
    const payload = getEncounter(interaction.user.id);

    // The encounter was cancelled, fled, or lost to a restart: clear its leftover buttons
    if (!payload) {
      await interaction.update({ components: [] });
      return;
    }

    // Let a throw in progress finish first; it may catch the Pokémon
    if (isThrowing(interaction.user.id)) {
      await interaction.deferUpdate();
      return;
    }

    deleteEncounter(interaction.user.id);

    const title = `You encountered a wild ${payload.shiny ? 'Shiny ' : ''}${payload.name}!`;

    const embed = renderEmbedHeader(
      title,
      payload.authorIcon,
      payload.pokemonIcon,
    );

    embed.setDescription(RUN_PROMPTS[payload.rarity]).setFooter({
      text: `Seen: ${new Date()}`,
    });

    await interaction.deferUpdate();
    await interaction.editReply({
      embeds: [embed],
      components: [],
    });
  },
};
