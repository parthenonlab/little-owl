import {
  ChatInputCommandInteraction,
  SlashCommandBuilder,
  SlashCommandStringOption,
} from 'discord.js';

import { reply } from '../helpers';

const TEXT = {
  NAME: '8ball',
  DESCRIPTION: 'Play a game of Magic 8-Ball',
  OPTIONS: {
    QUESTION: { NAME: 'question', DESCRIPTION: 'Enter your question.' },
  },
  RESPONSES: [
    'It is certain.',
    'It is decidedly so.',
    'Without a doubt.',
    'Yes - definitely.',
    'You may rely on it.',
    'As I see it, yes.',
    'Most likely.',
    'For sure.',
    'Yes.',
    'Signs point to yes.',
    'Reply hazy, try again.',
    'Ask again later.',
    'Better not tell you now.',
    'Cannot predict now.',
    'Concentrate and ask again.',
    "Don't count on it.",
    'My reply is no.',
    'No.',
    'Outlook not so good.',
    'Very doubtful.',
  ],
};

/** `/8ball`: answer a question with a random Magic 8 Ball response. */
export const EightBall = {
  data: new SlashCommandBuilder()
    .setName(TEXT.NAME)
    .setDescription(TEXT.DESCRIPTION)
    .addStringOption((option: SlashCommandStringOption) =>
      option
        .setName(TEXT.OPTIONS.QUESTION.NAME)
        .setDescription(TEXT.OPTIONS.QUESTION.DESCRIPTION)
        .setRequired(true),
    ),
  feature: '8ball' as const,
  execute: async (interaction: ChatInputCommandInteraction) => {
    const randomNum = Math.floor(Math.random() * TEXT.RESPONSES.length);

    const answer = TEXT.RESPONSES[randomNum];

    await reply({ content: `:8ball: says.. ${answer}`, interaction });
  },
  getName: (): string => TEXT.NAME,
};
