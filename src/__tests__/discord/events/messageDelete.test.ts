jest.mock('@/discord/helpers', () => ({
  ...jest.requireActual('@/discord/helpers/logFooters'),
  log: jest.fn(),
}));

import { Collection, Message } from 'discord.js';

import { onMessageDelete } from '@/discord/events/messageDelete';
import { log } from '@/discord/helpers';
import { PokemonExplorePayload } from '@/interfaces/pokemon';

import {
  clearEncounters,
  hasEncounter,
  setEncounter,
  setEncounterMessage,
} from '@/state/encounters';

import { fake, textChannel } from '../../fixtures';

const message = (id: string) =>
  fake<Message>({
    id,
    channel: textChannel('2'),
    author: fake<Message['author']>({
      id: '143',
      username: 'littleowl',
      displayAvatarURL: () => 'avatar.png',
    }),
    cleanContent: '',
    attachments: new Collection(),
    createdAt: new Date(0),
    guild: null,
  });

describe('onMessageDelete', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    clearEncounters();
  });

  it('cancels the encounter shown in the deleted message, and still logs it', async () => {
    setEncounter('42', { id: 25 } as PokemonExplorePayload);
    setEncounterMessage('42', 'msg-42');

    await onMessageDelete(message('msg-42'));

    expect(hasEncounter('42')).toBe(false);
    expect(log).toHaveBeenCalled();
  });

  it('keeps encounters when another message is deleted', async () => {
    setEncounter('42', { id: 25 } as PokemonExplorePayload);
    setEncounterMessage('42', 'msg-42');

    await onMessageDelete(message('other'));

    expect(hasEncounter('42')).toBe(true);
  });
});
