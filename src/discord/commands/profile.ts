import {
  AttachmentBuilder,
  ChatInputCommandInteraction,
  SlashCommandBuilder,
} from 'discord.js';

import { Browser } from 'puppeteer';

import { UserDocument } from '@parthenonlab/models';

import { FIGTREE_FONT_FACE } from '@/assets/fonts';

import { SilverIcon, StarIcon } from '@/icons';
import { logger } from '@/lib/logger';
import { formatNumberToString, parseHexToRGB } from '@/lib/utils';
import { getDiscordUserRank, setDiscordUser } from '@/services/user';

import { useBrowser } from '../helpers';

const MONTH_ABBREVIATIONS = [
  'JAN',
  'FEB',
  'MAR',
  'APR',
  'MAY',
  'JUN',
  'JUL',
  'AUG',
  'SEP',
  'OCT',
  'NOV',
  'DEC',
];

const TEXT = {
  NAME: 'profile',
  DESCRIPTION: 'Display your profile',
};

/**
 * Render the profile card HTML and screenshot the `#profile` element.
 * The page is always closed, even if rendering or the screenshot fails.
 *
 * @param browser - The shared Puppeteer browser.
 * @param html - The profile card HTML.
 * @returns The PNG image, or null if the `#profile` element can't be measured.
 */
const renderProfileImage = async (
  browser: Browser,
  html: string,
): Promise<Buffer | null> => {
  const page = await browser.newPage();

  try {
    await page.setViewport({ width: 2560, height: 1440, deviceScaleFactor: 2 });
    await page.setContent(html, { waitUntil: 'load' });
    await page.waitForSelector('#profile');

    const element = await page.$('#profile');
    const boundingBox = await element?.boundingBox();

    if (!boundingBox) return null;

    const screenshot = await page.screenshot({
      clip: boundingBox,
      type: 'png',
      fullPage: false,
    });

    return Buffer.from(screenshot);
  } finally {
    await page.close();
  }
};

export const Profile = {
  data: new SlashCommandBuilder()
    .setName(TEXT.NAME)
    .setDescription(TEXT.DESCRIPTION),
  feature: 'profile' as const,
  execute: async (
    interaction: ChatInputCommandInteraction,
    user: UserDocument,
  ) => {
    await interaction.deferReply();

    const member = await interaction.guild?.members.fetch(interaction.user.id);

    if (!member) {
      await interaction.editReply({
        content: 'Failed to generate profile image: Member not found.',
      });
      return;
    }

    const userRank = (await getDiscordUserRank('cash', user.cash)) ?? 'N/A';

    const avatarURL = member.displayAvatarURL({ size: 256, extension: 'png' });
    const avatarBase64 = await fetch(avatarURL)
      .then(res => res.arrayBuffer())
      .then(buf => Buffer.from(buf).toString('base64'));
    const avatarSrc = `data:image/png;base64,${avatarBase64}`;

    const whiteRGB = { r: 248, g: 248, b: 255 };
    const roleColorRGB = parseHexToRGB(member.displayHexColor);

    const rgb = roleColorRGB
      ? {
          r: (whiteRGB.r + roleColorRGB.r) / 2,
          g: (whiteRGB.g + roleColorRGB.g) / 2,
          b: (whiteRGB.b + roleColorRGB.b) / 2,
        }
      : whiteRGB;

    const rgbString = `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`;

    const htmlContent = `
      <html>
      <head>
        <style>
          ${FIGTREE_FONT_FACE}
          #profile {
            background: linear-gradient(180deg, #f8f8ff 0%, ${rgbString} 80%, ${
              member.displayHexColor
            } 100%);
            font-family: 'Figtree', sans-serif;
            padding: 12px 17px;
            position: relative;
            width: 400px;
          }
          .membership {
            font-size: 10px;
            font-weight: 300;
            margin: 0;
            position: absolute;
            right: 17px;
            top: 17px;
          }
          .content {
            display: flex;
          }
          .avatar {
            align-items: center;
            border-radius: 100%;
            display: flex;
            justify-content: center;
            margin: 0;
          }
          .avatar > img {
            border-radius: 100%;
            height: 112px;
            width: 112px;
          }
          .info {
            display: flex;
            flex-direction: column;
            flex-grow: 1;
            justify-content: center;
            margin-left: 15px;
            text-align: left;
          }
          .info p {
            margin: 0;
          }
          .name {
            font-size: 26px;
            font-weight: 600;
            margin: 0;
          }
          .username {
            font-size: 14px;
            font-weight: 300;
          }
          .values {
            display: flex;
            gap: 10px;
            margin-top: 10px;
          }
          .balance > p {
            align-items: center;
            display: flex;
            font-size: 16px;
            gap: 3px;
          }
          .stars {
            align-items: center;
            display: flex;
            font-size: 16px;
            gap: 3px;
          }
          .rank {
            font-size: 10px;
            margin: 0;
            position: absolute;
            bottom: 17px;
            right: 17px;
          }
          .rank > span {
            font-size: 20px;
          }
        </style>
      </head>
      <body>
        <div id="profile">
          <p class="membership">MEMBER SINCE ${
            MONTH_ABBREVIATIONS[member.joinedAt?.getMonth() || 0]
          } ${member.joinedAt?.getFullYear()}</p>
          <div class="content">
            <figure class="avatar">
              <img alt="avatar" src="${avatarSrc}" />
            </figure>
            <div class="info">
              <h1 class="name">${member.displayName}</h1>
              <p class="username">${interaction.user.username}</p>
              <div class="values">
                <div class="balance">
                  <p class="cash">
                    ${SilverIcon(20, 20)}
                    <span>${formatNumberToString(user.cash)}</span>
                  </p>
                </div>
                <div class="stars">
                  ${StarIcon(20, 20)}
                  <span>${user.stars ?? 0}</span>
                </div>
              </div>
            </div>
          </div>
          <p class="rank">RANK #<span>${userRank}</span></p>
        </div>
      </body>
      </html>
    `;

    await useBrowser(async browser => {
      const buffer = await renderProfileImage(browser, htmlContent);

      if (!buffer) {
        await interaction.editReply({
          content: 'Failed to generate profile image.',
        });
        return;
      }

      const attachment = new AttachmentBuilder(buffer, {
        name: 'profile.png',
      });

      try {
        await interaction.editReply({ files: [attachment] });

        if (user.discord_name !== member.displayName) {
          await setDiscordUser(interaction.user.id, {
            discord_name: member.displayName,
          });
        }
      } catch (error) {
        logger.error(
          {
            err: error,
            command: TEXT.NAME,
            discordId: interaction.user.id,
          },
          'Failed to send profile card',
        );
      }
    });
  },
  getName: (): string => {
    return TEXT.NAME;
  },
};
