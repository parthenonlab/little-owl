jest.mock('@/lib/logger', () => ({ logger: { error: jest.fn() } }));
jest.mock('@/lib/clients', () => ({
  helix: { chat: { getSharedChatSession: jest.fn() } },
}));

import { helix } from '@/lib/clients';
import { logger } from '@/lib/logger';

import { isSharedChatActive } from '@/twitch/helpers/isSharedChatActive';

const getSharedChat = helix.chat.getSharedChatSession as jest.Mock;

describe('isSharedChatActive', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns true when a shared chat session exists', async () => {
    getSharedChat.mockResolvedValue({ sessionId: 'abc' });

    await expect(isSharedChatActive('999')).resolves.toBe(true);
    expect(getSharedChat).toHaveBeenCalledWith('999');
  });

  it('returns false when there is no shared chat session', async () => {
    getSharedChat.mockResolvedValue(null);

    await expect(isSharedChatActive('999')).resolves.toBe(false);
  });

  it('logs and returns false when the request fails', async () => {
    const error = new Error('boom');
    getSharedChat.mockRejectedValue(error);

    await expect(isSharedChatActive('999')).resolves.toBe(false);
    expect(logger.error).toHaveBeenCalledWith(
      { err: error, broadcasterId: '999' },
      'Failed to get shared chat session',
    );
  });
});
