jest.mock('@/discord/commands', () => ({
  Shop: { getName: () => 'shop', feature: 'shop', onModalSubmit: jest.fn() },
}));
jest.mock('@/discord/helpers/checkFeatureEnabled', () => ({
  checkFeatureEnabled: jest.fn(),
}));
jest.mock('@parthenonlab/services', () => ({
  findOrCreateDiscordUser: jest.fn(),
}));

import { ModalSubmitInteraction } from 'discord.js';

import { findOrCreateDiscordUser } from '@parthenonlab/services';

import { Shop } from '@/discord/commands';
import { checkFeatureEnabled } from '@/discord/helpers/checkFeatureEnabled';
import { handleModalInteraction } from '@/discord/helpers/handleModalInteraction';

import { fake } from '../../fixtures';

const isEnabled = checkFeatureEnabled as jest.Mock;

const modal = (customId = '42:shop:pokeball:') =>
  fake<ModalSubmitInteraction>({
    customId,
    user: { id: '42', bot: false } as ModalSubmitInteraction['user'],
  });

describe('handleModalInteraction', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (findOrCreateDiscordUser as jest.Mock).mockResolvedValue({ cash: 0 });
  });

  it('routes shop modals when the feature is on', async () => {
    isEnabled.mockResolvedValue(true);
    const interaction = modal();

    await handleModalInteraction(interaction);

    expect(isEnabled).toHaveBeenCalledWith('shop', interaction);
    expect(Shop.onModalSubmit).toHaveBeenCalled();
  });

  it('ignores shop modals when the feature is off', async () => {
    isEnabled.mockResolvedValue(false);

    await handleModalInteraction(modal());

    expect(Shop.onModalSubmit).not.toHaveBeenCalled();
    expect(findOrCreateDiscordUser).not.toHaveBeenCalled();
  });
});
