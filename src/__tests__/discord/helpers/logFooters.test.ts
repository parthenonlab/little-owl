import {
  discordUserFooter,
  twitchUserFooter,
} from '@/discord/helpers/logFooters';

describe('log footers', () => {
  it('formats a Discord user footer', () => {
    expect(discordUserFooter('42')).toBe('Discord User ID: 42');
  });

  it('formats a Twitch user footer', () => {
    expect(twitchUserFooter('owlfan')).toBe('Twitch Username: owlfan');
  });
});
