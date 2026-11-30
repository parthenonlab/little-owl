jest.mock('@/discord/helpers', () => ({
  ...jest.requireActual('@/discord/helpers/findOrCreateMemberUser'),
  ...jest.requireActual('@/discord/helpers/getExploreActions'),
  ...jest.requireActual('../../fixtures').replyMocks(),
  textEmbed: jest.requireActual('@/discord/helpers/reply').textEmbed,
  getSpawnTime: () => 'day',
}));
jest.mock('@/lib/logger', () => ({ logger: { error: jest.fn() } }));
jest.mock('@parthenonlab/services', () => ({
  countCatches: jest.fn(),
  findOrCreateDiscordUser: jest.fn(),
  findOrCreateInventory: jest.fn(),
  setSubscriber: jest.fn(),
}));

import { ButtonInteraction, ChatInputCommandInteraction } from 'discord.js';

import {
  countCatches,
  findOrCreateDiscordUser,
  findOrCreateInventory,
} from '@parthenonlab/services';

import { POKEBALLS } from '@/constants/pokemon';
import { Explore } from '@/discord/commands/explore';
import { PokemonExplorePayload } from '@/interfaces/pokemon';
import { logger } from '@/lib/logger';

import {
  clearEncounters,
  getEncounter,
  hasEncounter,
  setEncounter,
  setEncounterMessage,
} from '@/state/encounters';

import { embedText, fake } from '../../fixtures';

const BALLS = { pokeball: 5, greatball: 0, ultraball: 0, masterball: 0 };

const sent = () =>
  jest.fn().mockResolvedValue({ resource: { message: { id: 'msg-1' } } });

const makeInteraction = (reply: jest.Mock = sent()) =>
  fake<ChatInputCommandInteraction>({
    user: {
      id: '42',
      username: 'athena',
      displayName: 'Athena',
      displayAvatarURL: () => 'https://cdn.discordapp.com/avatar.png',
    } as ChatInputCommandInteraction['user'],
    reply,
  });

describe('Explore.execute', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    clearEncounters();
    (findOrCreateDiscordUser as jest.Mock).mockResolvedValue({
      discord: { id: '42', username: 'athena', name: 'Athena' },
      subscriber: false,
      box_space: 0,
    });
    (countCatches as jest.Mock).mockResolvedValue(0);
    (findOrCreateInventory as jest.Mock).mockResolvedValue({ balls: BALLS });
  });

  it('starts an encounter once the reply is sent', async () => {
    const interaction = makeInteraction();

    await Explore.execute(interaction);

    expect(interaction.reply).toHaveBeenCalled();
    expect(hasEncounter('42')).toBe(true);
    expect(getEncounter('42')?.messageId).toBe('msg-1');
  });

  it('cancels the encounter when the reply fails', async () => {
    const interaction = makeInteraction(
      jest.fn().mockRejectedValue(new Error('Unknown interaction')),
    );

    await Explore.execute(interaction);

    expect(hasEncounter('42')).toBe(false);
    expect(logger.error).toHaveBeenCalled();
  });

  it('never starts an encounter when the inventory read fails', async () => {
    (findOrCreateInventory as jest.Mock).mockRejectedValue(new Error('boom'));
    const interaction = makeInteraction();

    await expect(Explore.execute(interaction)).rejects.toThrow('boom');

    expect(interaction.reply).not.toHaveBeenCalled();
    expect(hasEncounter('42')).toBe(false);
  });
});

describe('Explore buttons', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    clearEncounters();
  });

  /** A click on the encounter message `messageId`. */
  const click = (messageId: string) =>
    fake<ButtonInteraction>({
      user: { id: '42' } as ButtonInteraction['user'],
      message: fake<ButtonInteraction['message']>({ id: messageId }),
      update: jest.fn(),
    });

  const update = (interaction: ButtonInteraction) =>
    interaction.update as jest.Mock;

  it('replaces the message with a note when its encounter is gone', async () => {
    const interaction = click('msg-1');

    await Explore.onRunClick(interaction);

    expect(embedText(update(interaction))).toBe(
      'This encounter is no longer valid.',
    );
    expect(update(interaction).mock.calls[0][0].components).toEqual([]);
  });

  it("replaces an older encounter's message, keeping the current encounter", async () => {
    setEncounter('42', fake<PokemonExplorePayload>({ id: 25 }));
    setEncounterMessage('42', 'msg-2');
    const interaction = click('msg-1');

    await Explore.onUseClick(interaction, POKEBALLS[0]);

    expect(embedText(update(interaction))).toBe(
      'This encounter is no longer valid.',
    );
    expect(hasEncounter('42')).toBe(true);
  });
});
