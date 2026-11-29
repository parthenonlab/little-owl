import { ColorResolvable, EmbedBuilder } from 'discord.js';

import { COLORS, CONFIG } from '@/constants';
import { DEFAULT_SHOP_STATE } from '@/constants/pokemon';
import { discord } from '@/lib/clients';
import { getENV } from '@/lib/config';
import { getShopStock, updateShopStock } from '@/state/shop';

const sendRestockMessage = async (message: string) => {
  const { SERVER_ID } = getENV();
  const server = discord.guilds.cache.get(SERVER_ID);
  if (!server || !server.available) return;

  const channel = server.channels.cache.get(CONFIG.CHANNELS.MAIN.OWL);
  if (channel && channel.isTextBased()) {
    const embed = new EmbedBuilder()
      .setColor(COLORS.BLUE as ColorResolvable)
      .setDescription(message);
    await channel.send({ embeds: [embed] });
  }
};

/** Restocks pokeballs, greatballs, and ultraballs to their default stock. */
export const restockShopDaily = async () => {
  const { pokeball, greatball, ultraball } = DEFAULT_SHOP_STATE;
  const stock = getShopStock();

  if (
    stock.pokeball === pokeball &&
    stock.greatball === greatball &&
    stock.ultraball === ultraball
  )
    return;

  await updateShopStock({ pokeball, greatball, ultraball });
  await sendRestockMessage('The Poké Mart has been restocked.');
};

/** Restocks masterballs to their default stock once they sell out. */
export const restockShopWeekly = async () => {
  if (getShopStock().masterball !== 0) return;

  await updateShopStock({ masterball: DEFAULT_SHOP_STATE.masterball });
  await sendRestockMessage('A Master Ball is now available!');
};
