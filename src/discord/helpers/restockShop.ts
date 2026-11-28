import { ColorResolvable, EmbedBuilder } from 'discord.js';

import { CONFIG } from '@/constants';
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
      .setColor(CONFIG.COLORS.BLUE as ColorResolvable)
      .setDescription(message);
    await channel.send({ embeds: [embed] });
  }
};

/** Restocks pokeballs, greatballs, and ultraballs to their daily limits. */
export const restockShopDaily = async () => {
  const stock = getShopStock();

  if (
    stock.pokeball === 250 &&
    stock.greatball === 100 &&
    stock.ultraball === 50
  )
    return;

  await updateShopStock({ pokeball: 250, greatball: 100, ultraball: 50 });
  await sendRestockMessage('The Poké Mart has been restocked.');
};

/** Restocks masterballs to their weekly limit. */
export const restockShopWeekly = async () => {
  if (getShopStock().masterball !== 0) return;

  await updateShopStock({ masterball: 1 });
  await sendRestockMessage('A Master Ball is now available!');
};
