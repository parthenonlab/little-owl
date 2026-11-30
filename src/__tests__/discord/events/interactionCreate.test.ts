jest.mock('@/discord/helpers', () => ({
  ...jest.requireActual('@/discord/helpers/reply'),
  handleButtonInteraction: jest.fn(),
  handleCommandInteraction: jest.fn(),
  handleModalInteraction: jest.fn(),
}));
jest.mock('@/lib/logger', () => ({ logger: { error: jest.fn() } }));

import { Interaction, MessageFlags } from 'discord.js';

import { COPY } from '@/constants';
import { onInteractionCreate } from '@/discord/events/interactionCreate';

import {
  handleButtonInteraction,
  handleCommandInteraction,
} from '@/discord/helpers';

import { logger } from '@/lib/logger';

import { embedText, fake } from '../../fixtures';

/** Reply fields, with `overrides` for the mocks or flags a test checks. */
const repliable = (
  overrides: Record<string, unknown> = {},
): Record<string, unknown> => ({
  isRepliable: () => true,
  replied: false,
  deferred: false,
  reply: jest.fn(),
  editReply: jest.fn(),
  followUp: jest.fn(),
  ...overrides,
});

const command = (overrides: Record<string, unknown> = {}) =>
  fake<Interaction>({
    ...repliable(overrides),
    commandName: 'shop',
    user: { id: '42' } as Interaction['user'],
    isChatInputCommand: (() => true) as Interaction['isChatInputCommand'],
    isCommand: (() => true) as Interaction['isCommand'],
    isButton: (() => false) as Interaction['isButton'],
    isMessageComponent: (() => false) as Interaction['isMessageComponent'],
    isModalSubmit: (() => false) as Interaction['isModalSubmit'],
  } as Partial<Interaction>);

const button = (overrides: Record<string, unknown> = {}) =>
  fake<Interaction>({
    ...repliable(overrides),
    customId: '42:shop:pokeball',
    user: { id: '42' } as Interaction['user'],
    isChatInputCommand: (() => false) as Interaction['isChatInputCommand'],
    isCommand: (() => false) as Interaction['isCommand'],
    isButton: (() => true) as Interaction['isButton'],
    isMessageComponent: (() => true) as Interaction['isMessageComponent'],
    isModalSubmit: (() => false) as Interaction['isModalSubmit'],
  } as Partial<Interaction>);

describe('onInteractionCreate', () => {
  beforeEach(() => jest.clearAllMocks());

  it('routes slash commands', async () => {
    const interaction = command();

    await onInteractionCreate(interaction);

    expect(handleCommandInteraction).toHaveBeenCalledWith(interaction);
  });

  it('logs command failures with the command name and user', async () => {
    const error = new Error('boom');
    (handleCommandInteraction as jest.Mock).mockRejectedValue(error);

    await expect(onInteractionCreate(command())).resolves.toBeUndefined();

    expect(logger.error).toHaveBeenCalledWith(
      { err: error, command: 'shop', customId: undefined, discordId: '42' },
      'Interaction failed',
    );
  });

  it('logs button failures with the custom ID', async () => {
    const error = new Error('boom');
    (handleButtonInteraction as jest.Mock).mockRejectedValue(error);

    await onInteractionCreate(button());

    expect(logger.error).toHaveBeenCalledWith(
      {
        err: error,
        command: undefined,
        customId: '42:shop:pokeball',
        discordId: '42',
      },
      'Interaction failed',
    );
  });

  it('replies with a generic error embed when a handler throws', async () => {
    (handleCommandInteraction as jest.Mock).mockRejectedValue(
      new Error('boom'),
    );
    const reply = jest.fn();

    await onInteractionCreate(command({ reply }));

    expect(embedText(reply)).toBe(COPY.ERROR.GENERIC);
    expect(reply.mock.calls[0][0].flags).toBe(MessageFlags.Ephemeral);
  });

  it("edits a deferred command's reply with the error", async () => {
    (handleCommandInteraction as jest.Mock).mockRejectedValue(
      new Error('boom'),
    );
    const editReply = jest.fn();

    await onInteractionCreate(command({ deferred: true, editReply }));

    expect(embedText(editReply)).toBe(COPY.ERROR.GENERIC);
  });

  it('follows up when the handler already replied', async () => {
    (handleCommandInteraction as jest.Mock).mockRejectedValue(
      new Error('boom'),
    );
    const followUp = jest.fn();

    await onInteractionCreate(command({ replied: true, followUp }));

    expect(embedText(followUp)).toBe(COPY.ERROR.GENERIC);
    expect(followUp.mock.calls[0][0].flags).toBe(MessageFlags.Ephemeral);
  });

  it('follows up on a deferred button, so its message is kept', async () => {
    (handleButtonInteraction as jest.Mock).mockRejectedValue(new Error('boom'));
    const editReply = jest.fn();
    const followUp = jest.fn();

    await onInteractionCreate(button({ deferred: true, editReply, followUp }));

    expect(editReply).not.toHaveBeenCalled();
    expect(embedText(followUp)).toBe(COPY.ERROR.GENERIC);
  });
});
