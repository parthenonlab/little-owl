import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonInteraction,
  ButtonStyle,
  ChatInputCommandInteraction,
  ColorResolvable,
  EmbedBuilder,
  SlashCommandBuilder,
} from 'discord.js';

import {
  getPCBoxCapacity,
  getPokemonIcon,
  getPokemonImage,
  POKEMON_LIST,
} from '@parthenonlab/core';

import {
  catchPokemon,
  countCatches,
  findOrCreateInventory,
  spendBall,
} from '@parthenonlab/services';

import { COLORS, COPY, EMOJIS } from '@/constants';

import {
  EXPLORE,
  FLEE_PROMPTS,
  POKEMON_RARITY_WEIGHTS,
  POKEMON_SHINY_WEIGHTS,
  POKEMON_TYPE_EMOJIS,
  RUN_PROMPTS,
} from '@/constants/pokemon';

import { URLS } from '@/constants/urls';
import { PokeballObject, PokemonExplorePayload } from '@/interfaces/pokemon';
import { logger } from '@/lib/logger';
import { capitalize, weightedRandom } from '@/lib/utils';

import {
  deleteEncounter,
  endThrow,
  getEncounter,
  hasEncounter,
  isThrowing,
  setEncounter,
  setEncounterMessage,
  startThrow,
} from '@/state/encounters';

import {
  findOrCreateMemberUser,
  getExploreActions,
  getSpawnTime,
  replyEphemeral,
  textEmbed,
} from '../helpers';

const TEXT = {
  NAME: 'explore',
  DESCRIPTION: 'Explore the wild and find some Pokemon!',
  PC_BOX_FULL: 'Your PC Box is full! Release some Pokémon to catch more.',
  NO_BALL: (label: string) => `You don't have any ${label} left.`,
  INVALID: 'This encounter is no longer valid.',
  SHINY: 'Shiny',
  /** Display names of form variants, by variant ID (e.g. add `'mega-x': 'Mega X'`). */
  VARIANTS: { normal: 'Normal' } as Record<string, string>,
};

/**
 * Get the active encounter a button belongs to. A leftover button from an older encounter
 * doesn't belong to the user's current one.
 *
 * @param interaction - The catch or run button click.
 * @returns The encounter, or `undefined` if the button's encounter is gone.
 */
const getClickedEncounter = (interaction: ButtonInteraction) => {
  const payload = getEncounter(interaction.user.id);

  if (payload?.messageId && payload.messageId !== interaction.message.id) {
    return undefined;
  }

  return payload;
};

/**
 * Replace a leftover encounter message with a note that it's no longer valid.
 *
 * @param interaction - The button click on that message.
 */
const markEncounterInvalid = (interaction: ButtonInteraction) =>
  interaction.update({ embeds: [textEmbed(TEXT.INVALID)], components: [] });

/**
 * Build the label shown for an encounter's form and shiny status, e.g. "Shiny Mega X".
 *
 * @param variant - The form's variant ID; `'normal'` for the base form.
 * @param shiny - Whether the encounter is shiny.
 * @returns The label, or the normal form's name for a non-shiny base form.
 */
const getVariantLabel = (variant: string, shiny: boolean): string => {
  const form =
    variant === 'normal'
      ? null
      : (TEXT.VARIANTS[variant] ?? capitalize(variant));

  return (
    [shiny && TEXT.SHINY, form].filter(Boolean).join(' ') ||
    TEXT.VARIANTS.normal
  );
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
  const caught =
    pokeball.multiplier === Infinity ||
    Math.random() < (payload.catchRate / 255) * pokeball.multiplier;

  const rarityLabel = capitalize(payload.rarity);
  const variantLabel = getVariantLabel(payload.variant, payload.shiny);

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

    // Uses up the ball and saves the catch in one transaction, so a failure loses neither
    const result = await catchPokemon({
      discord_id: interaction.user.id,
      original_trainer: interaction.user.id,
      pokemon_id: payload.id,
      gender: payload.gender,
      variant: payload.variant,
      shiny: payload.shiny,
      ball_used: pokeball.type,
    });

    if (result.status === 'no_ball') {
      await replyEphemeral(interaction, TEXT.NO_BALL(pokeball.label));
      return;
    }

    // Other catches filled the PC Box since the encounter started
    if (result.status === 'box_full') {
      await replyEphemeral(interaction, TEXT.PC_BOX_FULL);
      return;
    }

    if (result.status === 'not_found') {
      await replyEphemeral(interaction, COPY.ERROR.GENERIC);
      return;
    }

    deleteEncounter(interaction.user.id);

    await interaction.deferUpdate();
    await interaction.editReply({ embeds: [embed], components: [] });

    return;
  }

  const inventory = await spendBall(interaction.user.id, pokeball.type);

  if (!inventory) {
    await replyEphemeral(interaction, TEXT.NO_BALL(pokeball.label));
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

  const row = getExploreActions(interaction.user.id, inventory.balls);

  await interaction.deferUpdate();
  await interaction.editReply({ embeds: [embed], components: [row] });
};

/** `/explore`: encounter a wild Pokémon, then catch it with a ball or run with the buttons. */
export const Explore = {
  data: new SlashCommandBuilder()
    .setName(TEXT.NAME)
    .setDescription(TEXT.DESCRIPTION),
  feature: 'explore' as const,
  execute: async (interaction: ChatInputCommandInteraction) => {
    if (hasEncounter(interaction.user.id)) {
      await replyEphemeral(interaction, COPY.ENCOUNTER_ACTIVE);
      return;
    }

    // Fresh `subscriber`, since the PC Box capacity depends on it
    const user = await findOrCreateMemberUser(
      interaction.user,
      interaction.member,
    );
    const boxFull =
      (await countCatches(interaction.user.id)) >= getPCBoxCapacity(user);

    const spawnTime = getSpawnTime();
    const rarity = weightedRandom(POKEMON_RARITY_WEIGHTS);

    const pokemonPool = POKEMON_LIST.filter(pokemon => {
      return (
        pokemon.rarity === rarity &&
        (pokemon.activeSpawn === 'both' || pokemon.activeSpawn === spawnTime)
      );
    });

    const selectedPokemon =
      pokemonPool[Math.floor(Math.random() * pokemonPool.length)];

    const gender = selectedPokemon.genderRatio
      ? weightedRandom(selectedPokemon.genderRatio)
      : null;

    // Forms aren't rolled yet, so every encounter is the base form
    const variant = 'normal';
    const isShiny = weightedRandom(POKEMON_SHINY_WEIGHTS) === 'shiny';

    const imageOptions = { gender, shiny: isShiny };
    const pokemonImage = getPokemonImage(selectedPokemon, imageOptions);
    const pokemonIcon = getPokemonIcon(selectedPokemon, imageOptions);

    const rarityLabel = capitalize(rarity);
    const genderLabel = gender ? capitalize(gender) : 'N/A';
    const variantLabel = getVariantLabel(variant, isShiny);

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

    const title = `A wild ${isShiny ? 'Shiny ' : ''}${selectedPokemon.name} appeared!`;

    const embed = renderEmbedHeader(
      title,
      payload.authorIcon,
      payload.pokemonIcon,
    )
      .setDescription(
        boxFull
          ? TEXT.PC_BOX_FULL
          : 'Catch it or run away with the buttons below!',
      )
      .setImage(pokemonImage)
      .setFooter({
        text: `Rarity: ${rarityLabel}  |  Gender: ${genderLabel}  |  Variant: ${variantLabel}`,
      });

    // Load the inventory before the encounter starts, so a failed read can't leave one behind
    const row = boxFull
      ? new ActionRowBuilder<ButtonBuilder>().addComponents(
          new ButtonBuilder()
            .setEmoji(EMOJIS.POKEMON.POKEBALL)
            .setLabel('PC Box')
            .setURL(URLS.PCBOX)
            .setStyle(ButtonStyle.Link),
        )
      : getExploreActions(
          interaction.user.id,
          (await findOrCreateInventory(interaction.user.id)).balls,
        );

    if (!boxFull) {
      setEncounter(interaction.user.id, payload);
    }

    try {
      const response = await interaction.reply({
        embeds: [embed],
        components: [row],
        withResponse: true,
      });

      const messageId = response.resource?.message?.id;
      if (messageId) setEncounterMessage(interaction.user.id, messageId);
    } catch (error) {
      // No one can see the encounter, so cancel it instead of blocking `/explore` and `/shop`
      deleteEncounter(interaction.user.id);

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
  getName: (): string => TEXT.NAME,
  /** Mark a leftover encounter message as no longer valid, e.g. while explore is off. */
  onInvalidClick: markEncounterInvalid,
  onUseClick: async (
    interaction: ButtonInteraction,
    pokeball: PokeballObject,
  ) => {
    // Cancelled, fled, lost to a restart, or from an older encounter
    const payload = getClickedEncounter(interaction);

    if (!payload) {
      await markEncounterInvalid(interaction);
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
    const payload = getClickedEncounter(interaction);

    if (!payload) {
      await markEncounterInvalid(interaction);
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
