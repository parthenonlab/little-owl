jest.mock('@/lib/logger', () => ({ logger: { error: jest.fn() } }));

import { ChatInputCommandInteraction, MessageFlags } from 'discord.js';

import { reply, replyEphemeral, sendReply } from '@/discord/helpers/reply';
import { logger } from '@/lib/logger';

import { embedText, fake } from '../../fixtures';

type Command = ChatInputCommandInteraction;

const interaction = ({
  deferred = false,
  replied = false,
  send = jest.fn(),
} = {}) =>
  fake<Command>({
    deferred,
    replied,
    commandName: 'points',
    user: { id: '42' } as Command['user'],
    isChatInputCommand: (() => true) as Command['isChatInputCommand'],
    isCommand: (() => true) as Command['isCommand'],
    reply: send,
    editReply: jest.fn(),
    followUp: jest.fn(),
  });

describe('reply helpers', () => {
  beforeEach(() => jest.clearAllMocks());

  it('sends text as an embed', async () => {
    const target = interaction();

    await reply({ content: 'Hello', interaction: target });

    const send = target.reply as jest.Mock;
    expect(embedText(send)).toBe('Hello');
    expect(send.mock.calls[0][0].flags).toBeUndefined();
  });

  it('makes replyEphemeral visible only to the user', async () => {
    const target = interaction();

    await replyEphemeral(target, 'Only you');

    const send = target.reply as jest.Mock;
    expect(embedText(send)).toBe('Only you');
    expect(send.mock.calls[0][0].flags).toBe(MessageFlags.Ephemeral);
  });

  it('sends components as given', async () => {
    const target = interaction();
    const row = { type: 1, components: [] };

    await sendReply(target, { components: [row] });

    expect(target.reply).toHaveBeenCalledWith({ components: [row] });
  });

  it("edits a deferred command's reply, without the ephemeral flag", async () => {
    const target = interaction({ deferred: true });

    await replyEphemeral(target, 'Done');

    const edit = target.editReply as jest.Mock;
    expect(embedText(edit)).toBe('Done');
    expect(edit.mock.calls[0][0].flags).toBeUndefined();
    expect(target.reply).not.toHaveBeenCalled();
  });

  it('logs a failed send instead of throwing', async () => {
    const target = interaction({
      send: jest.fn().mockRejectedValue(new Error('Unknown interaction')),
    });

    await expect(
      reply({ content: 'Hello', interaction: target }),
    ).resolves.toBeUndefined();

    expect(logger.error).toHaveBeenCalledWith(
      expect.objectContaining({ command: 'points', discordId: '42' }),
      'Failed to send reply',
    );
  });
});
