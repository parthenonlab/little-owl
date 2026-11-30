jest.mock('@/discord/helpers', () => ({
  ...jest.requireActual('@/discord/helpers/logFooters'),
  log: jest.fn(),
}));
jest.mock('@parthenonlab/services', () => ({
  removeBannedTwitchUser: jest.fn(),
}));

import {
  EventSubChannelBanModerationEvent,
  EventSubChannelDeleteModerationEvent,
  EventSubChannelModerationEvent,
  EventSubChannelTimeoutModerationEvent,
  EventSubChannelUnbanModerationEvent,
  EventSubChannelUntimeoutModerationEvent,
} from '@twurple/eventsub-base';

import { removeBannedTwitchUser } from '@parthenonlab/services';

import { log } from '@/discord/helpers';
import { onModerate } from '@/twitch/events/moderate';

import { fake } from '../../fixtures';

const TARGET = { broadcasterName: 'athena', userId: '123', userName: 'troll' };

const makeBan = () =>
  fake<EventSubChannelBanModerationEvent>({
    ...TARGET,
    moderationAction: 'ban',
    reason: '',
  });

const makeTimeout = (expiryDate: Date, reason = '') =>
  fake<EventSubChannelTimeoutModerationEvent>({
    ...TARGET,
    moderationAction: 'timeout',
    expiryDate,
    reason,
  });

const platforms = () =>
  (log as jest.Mock).mock.calls.map(
    ([props]) => `${props.type}:${props.platform}`,
  );

const descriptions = () =>
  (log as jest.Mock).mock.calls.map(([props]) => props.description);

describe('onModerate', () => {
  beforeEach(() => jest.clearAllMocks());

  describe('ban', () => {
    it('logs the ban and deletes a Twitch-only user by Twitch ID', async () => {
      (removeBannedTwitchUser as jest.Mock).mockResolvedValue({
        status: 'deleted',
      });

      await onModerate(makeBan());

      expect(removeBannedTwitchUser).toHaveBeenCalledWith('123');
      expect(platforms()).toEqual(['moderation:twitch', 'accounts:undefined']);
      expect(descriptions()).toEqual([
        'troll has been banned from athena!',
        'Record for troll has been removed from the users collection.',
      ]);
    });

    it('logs an unlink when the user also has Discord', async () => {
      (removeBannedTwitchUser as jest.Mock).mockResolvedValue({
        status: 'unlinked',
      });

      await onModerate(makeBan());

      expect(descriptions()[1]).toBe(
        'Twitch account troll has been unlinked from its Discord user.',
      );
    });

    it('skips the deletion log when the user had no record', async () => {
      (removeBannedTwitchUser as jest.Mock).mockResolvedValue({
        status: 'not_found',
      });

      await onModerate(makeBan());

      expect(descriptions()).toEqual(['troll has been banned from athena!']);
    });
  });

  describe('timeout', () => {
    beforeEach(() => {
      jest.useFakeTimers().setSystemTime(new Date('2026-01-01T00:00:00Z'));
    });

    afterEach(() => jest.useRealTimers());

    it('logs the duration in seconds and the reason', async () => {
      await onModerate(makeTimeout(new Date('2026-01-01T00:10:00Z'), 'spam'));

      expect(descriptions()[0]).toBe(
        'troll has been timed out for 600s.\n\nReason: spam',
      );
      expect(removeBannedTwitchUser).not.toHaveBeenCalled();
    });

    it('notes when no reason was given', async () => {
      await onModerate(makeTimeout(new Date('2026-01-01T00:01:00Z')));

      expect(descriptions()[0]).toContain('Reason: None');
    });
  });

  describe('delete', () => {
    it('logs the deleted message as Twitch moderation', async () => {
      await onModerate(
        fake<EventSubChannelDeleteModerationEvent>({
          ...TARGET,
          moderationAction: 'delete',
          moderatorName: 'mod',
          messageText: 'spam spam',
        }),
      );

      expect(descriptions()).toEqual([
        'mod deleted a message from troll.\n\nMessage: spam spam',
      ]);
      expect(platforms()).toEqual(['moderation:twitch']);
    });
  });

  describe('unban', () => {
    it('logs the unban as Twitch moderation', async () => {
      await onModerate(
        fake<EventSubChannelUnbanModerationEvent>({
          ...TARGET,
          moderationAction: 'unban',
        }),
      );

      expect(descriptions()).toEqual(['troll has been unbanned from athena.']);
      expect(platforms()).toEqual(['moderation:twitch']);
    });
  });

  describe('untimeout', () => {
    it('logs the removed timeout as Twitch moderation', async () => {
      await onModerate(
        fake<EventSubChannelUntimeoutModerationEvent>({
          ...TARGET,
          moderationAction: 'untimeout',
        }),
      );

      expect(descriptions()).toEqual(["troll's timeout has been removed."]);
      expect(platforms()).toEqual(['moderation:twitch']);
    });
  });

  // Literal actions per case so each fake matches one member of the event union
  const IGNORED: EventSubChannelModerationEvent[] = [
    fake<EventSubChannelModerationEvent>({
      moderationAction: 'shared_chat_ban',
    }),
    fake<EventSubChannelModerationEvent>({
      moderationAction: 'shared_chat_timeout',
    }),
    fake<EventSubChannelModerationEvent>({
      moderationAction: 'shared_chat_delete',
    }),
    fake<EventSubChannelModerationEvent>({
      moderationAction: 'shared_chat_unban',
    }),
  ];

  it.each(IGNORED.map(event => [event.moderationAction, event] as const))(
    'ignores %s',
    async (_action, event) => {
      await onModerate(event);

      expect(log).not.toHaveBeenCalled();
      expect(removeBannedTwitchUser).not.toHaveBeenCalled();
    },
  );
});
