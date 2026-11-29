jest.mock('@/discord/helpers', () => ({
  getTotalBalls: jest.fn(),
  getUpgradePrice: jest.requireActual('@/discord/helpers/getUpgradePrice')
    .getUpgradePrice,
  reply: jest.fn(),
}));
jest.mock('@/services/inventory', () => ({
  findOrCreateInventory: jest.fn(),
  incInventoryCapacity: jest.fn(),
}));
jest.mock('@/services/user', () => ({
  incDiscordUser: jest.fn(),
  spendDiscordUserCash: jest.fn(),
}));

import { ButtonInteraction, MessageFlags } from 'discord.js';

import { UserDocument } from '@parthenonlab/models';

import { INVENTORY } from '@/constants/pokemon';
import { Inventory } from '@/discord/commands/inventory';

import {
  findOrCreateInventory,
  incInventoryCapacity,
} from '@/services/inventory';

import { incDiscordUser, spendDiscordUserCash } from '@/services/user';

import { fake } from '../../fixtures';

const makeInteraction = () =>
  fake<ButtonInteraction>({
    user: { id: '42' } as ButtonInteraction['user'],
    reply: jest.fn(),
  });

const user = fake<UserDocument>({ discord_id: '42', cash: 1_000_000 });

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

    expect(interaction.reply).toHaveBeenCalledWith({
      content: 'Your inventory is already at max capacity.',
      flags: MessageFlags.Ephemeral,
    });
    expect(spendDiscordUserCash).not.toHaveBeenCalled();
    expect(incInventoryCapacity).not.toHaveBeenCalled();
  });

  it('refunds when another upgrade changed the capacity first', async () => {
    (findOrCreateInventory as jest.Mock).mockResolvedValue({ capacity: 29 });
    (spendDiscordUserCash as jest.Mock).mockResolvedValue({ cash: 0 });
    (incInventoryCapacity as jest.Mock).mockResolvedValue(null);
    const interaction = makeInteraction();

    await Inventory.onUpgradeClick(interaction, user);

    expect(incInventoryCapacity).toHaveBeenCalledWith('42', 29);
    expect(incDiscordUser).toHaveBeenCalledWith('42', 'cash', 1500);
  });
});
