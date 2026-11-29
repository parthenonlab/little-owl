jest.mock('@/discord/commands', () => ({
  Explore: {
    getName: () => 'explore',
    feature: 'explore',
    onRunClick: jest.fn(),
    onUseClick: jest.fn(),
  },
  Inventory: {
    getName: () => 'inventory',
    feature: 'inventory',
    onUpgradeClick: jest.fn(),
  },
  Shop: { getName: () => 'shop', feature: 'shop', onBuyClick: jest.fn() },
}));
jest.mock('@/discord/helpers/checkFeatureEnabled', () => ({
  checkFeatureEnabled: jest.fn(),
}));
jest.mock('@/services/user', () => ({ findOrCreateDiscordUser: jest.fn() }));
jest.mock('@/state/settings', () => ({ isFeatureEnabled: jest.fn() }));

import { ButtonInteraction } from 'discord.js';

import { Explore, Inventory, Shop } from '@/discord/commands';
import { checkFeatureEnabled } from '@/discord/helpers/checkFeatureEnabled';
import { handleButtonInteraction } from '@/discord/helpers/handleButtonInteraction';
import { findOrCreateDiscordUser } from '@/services/user';
import { isFeatureEnabled } from '@/state/settings';

import { fake } from '../../fixtures';

const checkEnabled = checkFeatureEnabled as jest.Mock;
const isEnabled = isFeatureEnabled as jest.Mock;

const button = (customId: string) =>
  fake<ButtonInteraction>({
    customId,
    user: { id: '42', bot: false } as ButtonInteraction['user'],
    update: jest.fn() as unknown as ButtonInteraction['update'],
  });

describe('handleButtonInteraction', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    checkEnabled.mockResolvedValue(true);
    isEnabled.mockReturnValue(true);
    (findOrCreateDiscordUser as jest.Mock).mockResolvedValue({ cash: 0 });
  });

  describe('explore', () => {
    it.each([
      ['42:explore:run', Explore.onRunClick],
      ['42:explore:pokeball', Explore.onUseClick],
    ])('routes %s when explore is on', async (id, handler) => {
      await handleButtonInteraction(button(id));

      expect(isEnabled).toHaveBeenCalledWith('explore');
      expect(handler).toHaveBeenCalled();
    });

    it.each([
      ['42:explore:run', Explore.onRunClick],
      ['42:explore:pokeball', Explore.onUseClick],
    ])('removes the buttons on %s when explore is off', async (id, handler) => {
      isEnabled.mockReturnValue(false);
      const interaction = button(id);

      await handleButtonInteraction(interaction);

      expect(interaction.update).toHaveBeenCalledWith({ components: [] });
      expect(handler).not.toHaveBeenCalled();
    });
  });

  it.each([
    ['shop', '42:shop:pokeball', Shop.onBuyClick],
    ['inventory', '42:inventory:upgrade', Inventory.onUpgradeClick],
  ])(
    'routes %s buttons when the feature is on',
    async (feature, id, handler) => {
      const interaction = button(id);

      await handleButtonInteraction(interaction);

      expect(checkEnabled).toHaveBeenCalledWith(feature, interaction);
      expect(handler).toHaveBeenCalled();
    },
  );

  it.each([
    ['42:shop:pokeball', Shop.onBuyClick],
    ['42:inventory:upgrade', Inventory.onUpgradeClick],
  ])('ignores %s when the feature is off', async (id, handler) => {
    checkEnabled.mockResolvedValue(false);

    await handleButtonInteraction(button(id));

    expect(handler).not.toHaveBeenCalled();
    expect(findOrCreateDiscordUser).not.toHaveBeenCalled();
  });

  it("ignores another user's buttons before checking the feature", async () => {
    await handleButtonInteraction(button('7:explore:run'));

    expect(isEnabled).not.toHaveBeenCalled();
    expect(Explore.onRunClick).not.toHaveBeenCalled();
  });
});
