import {
  getChatCount,
  getReminderIndex,
  getTwitchIds,
  incChatCount,
  resetChatCount,
  resetTwitchState,
  setReminderIndex,
  setTwitchIds,
} from '@/state/twitch';

describe('twitch state', () => {
  beforeEach(() => resetTwitchState());

  it('starts with empty IDs, a zero chat count, and the first reminder', () => {
    expect(getTwitchIds()).toEqual({ botId: '', broadcasterId: '' });
    expect(getChatCount()).toBe(0);
    expect(getReminderIndex()).toBe(0);
  });

  it('stores a copy of the IDs', () => {
    const ids = { botId: '143', broadcasterId: '999' };

    setTwitchIds(ids);
    ids.botId = 'changed';

    expect(getTwitchIds()).toEqual({ botId: '143', broadcasterId: '999' });
  });

  it('counts chat messages and resets the count', () => {
    incChatCount();
    incChatCount();
    expect(getChatCount()).toBe(2);

    resetChatCount();
    expect(getChatCount()).toBe(0);
  });

  it('sets the reminder index', () => {
    setReminderIndex(3);

    expect(getReminderIndex()).toBe(3);
  });

  it('resets everything', () => {
    setTwitchIds({ botId: '143', broadcasterId: '999' });
    incChatCount();
    setReminderIndex(3);

    resetTwitchState();

    expect(getTwitchIds()).toEqual({ botId: '', broadcasterId: '' });
    expect(getChatCount()).toBe(0);
    expect(getReminderIndex()).toBe(0);
  });
});
