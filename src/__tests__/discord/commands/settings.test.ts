jest.mock('@/discord/helpers', () => ({ log: jest.fn(), reply: jest.fn() }));
jest.mock('@/lib/config', () => ({
  getENV: () => ({ ADMIN_SERVER_ID: 'admin' }),
}));
jest.mock('@/services/settings', () => ({ setFeature: jest.fn() }));

import { ChatInputCommandInteraction } from 'discord.js';

import { COPY } from '@/constants';
import { Settings } from '@/discord/commands/settings';
import { log, reply } from '@/discord/helpers';
import { setFeature } from '@/services/settings';
import { isFeatureEnabled, resetSettings } from '@/state/settings';

import { fake } from '../../fixtures';

const saveFeature = setFeature as jest.Mock;
const replyContent = () => (reply as jest.Mock).mock.calls[0][0];

const makeInteraction = ({
  guildId = 'admin',
  subcommand = 'toggle',
  feature = 'gamble',
  enabled = true,
}: {
  guildId?: string;
  subcommand?: string;
  feature?: string;
  enabled?: boolean;
} = {}) =>
  fake<ChatInputCommandInteraction>({
    guildId,
    user: { username: 'athena' } as ChatInputCommandInteraction['user'],
    options: {
      getSubcommand: () => subcommand,
      getString: () => feature,
      getBoolean: () => enabled,
    } as unknown as ChatInputCommandInteraction['options'],
  });

describe('Settings', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    resetSettings();
    saveFeature.mockResolvedValue({});
  });

  it('only works in the admin server', async () => {
    await Settings.execute(makeInteraction({ guildId: 'main' }));

    expect(replyContent()).toMatchObject({
      content: 'This command is only available in the admin server.',
      ephemeral: true,
    });
    expect(saveFeature).not.toHaveBeenCalled();
  });

  it('lists every feature as on or off', async () => {
    await Settings.execute(makeInteraction({ subcommand: 'view' }));

    const { content, ephemeral } = replyContent();
    expect(ephemeral).toBe(true);
    expect(content).toContain('`gamble`: off');
    expect(content).toContain('`live_alert`: off');
  });

  it('turns a feature on, replies, and logs who changed it', async () => {
    await Settings.execute(makeInteraction());

    expect(saveFeature).toHaveBeenCalledWith('gamble', true);
    expect(isFeatureEnabled('gamble')).toBe(true);
    expect(replyContent().content).toBe('`gamble` is now on.');
    expect(log).toHaveBeenCalledWith({
      type: 'settings',
      description: 'athena turned `gamble` on.',
    });
  });

  it('does nothing when the feature already has that value', async () => {
    await Settings.execute(makeInteraction({ enabled: false }));

    expect(saveFeature).not.toHaveBeenCalled();
    expect(replyContent().content).toBe('`gamble` is already off.');
    expect(log).not.toHaveBeenCalled();
  });

  it('reports a failed save without logging or changing memory', async () => {
    saveFeature.mockResolvedValue(null);

    await Settings.execute(makeInteraction());

    expect(isFeatureEnabled('gamble')).toBe(false);
    expect(replyContent()).toMatchObject({
      content: COPY.ERROR.GENERIC,
      ephemeral: true,
    });
    expect(log).not.toHaveBeenCalled();
  });

  it('rejects an unknown feature', async () => {
    await Settings.execute(makeInteraction({ feature: 'nope' }));

    expect(saveFeature).not.toHaveBeenCalled();
    expect(replyContent().content).toBe(COPY.ERROR.GENERIC);
  });

  it('offers every feature as a choice', () => {
    const toggle = Settings.data
      .toJSON()
      .options?.find(option => option.name === 'toggle') as {
      options: { name: string; choices?: { value: string }[] }[];
    };
    const choices = toggle.options.find(
      option => option.name === 'feature',
    )?.choices;

    expect(choices?.map(choice => choice.value)).toContain('live_alert');
    expect(choices).toHaveLength(18);
  });
});
