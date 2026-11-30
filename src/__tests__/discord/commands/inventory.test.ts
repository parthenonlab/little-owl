jest.mock('@/discord/helpers', () =>
  jest.requireActual('../../fixtures').replyMocks(),
);
jest.mock('@parthenonlab/services', () => ({
  buyInventoryUpgrade: jest.fn(),
  findOrCreateInventory: jest.fn(),
}));

import { ButtonInteraction } from 'discord.js';

import { INVENTORY } from '@parthenonlab/core';

import {
  buyInventoryUpgrade,
  findOrCreateInventory,
} from '@parthenonlab/services';

import { User } from '@parthenonlab/types';

import { COPY } from '@/constants';
import { Inventory } from '@/discord/commands/inventory';
import { replyEphemeral } from '@/discord/helpers';

import { fake } from '../../fixtures';

const makeInteraction = () =>
  fake<ButtonInteraction>({
    user: { id: '42' } as ButtonInteraction['user'],
  });

const user = fake<User>({
  discord: { id: '42', username: 'athena', name: 'Athena' },
  cash: 1_000_000,
});

describe('Inventory.onUpgradeClick', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('does not upgrade past max capacity', async () => {
    (findOrCreateInventory as jest.Mock).mockResolvedValue({
      capacity: INVENTORY.MAX_CAPACITY,
    });
    const interaction = makeInteraction();

    await Inventory.onUpgradeClick(interaction, user);

    expect(replyEphemeral).toHaveBeenCalledWith(
      interaction,
      'Your inventory is already at max capacity.',
    );
    expect(buyInventoryUpgrade).not.toHaveBeenCalled();
  });

  it('buys the upgrade priced for the current capacity', async () => {
    (findOrCreateInventory as jest.Mock).mockResolvedValue({ capacity: 29 });
    (buyInventoryUpgrade as jest.Mock).mockResolvedValue({
      status: 'insufficient_cash',
    });
    const interaction = makeInteraction();

    await Inventory.onUpgradeClick(interaction, user);

    expect(buyInventoryUpgrade).toHaveBeenCalledWith('42', 29);
    expect(replyEphemeral).toHaveBeenCalledWith(
      interaction,
      `You don't have enough silver coins to upgrade your inventory.`,
    );
  });

  it('replies with an error when another upgrade changed the capacity first', async () => {
    (findOrCreateInventory as jest.Mock).mockResolvedValue({ capacity: 29 });
    (buyInventoryUpgrade as jest.Mock).mockResolvedValue({
      status: 'capacity_changed',
    });
    const interaction = makeInteraction();

    await Inventory.onUpgradeClick(interaction, user);

    expect(replyEphemeral).toHaveBeenCalledWith(
      interaction,
      COPY.ERROR.GENERIC,
    );
  });
});
