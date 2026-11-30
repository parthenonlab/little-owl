import { Collection, GuildMember, Role, TextChannel } from 'discord.js';

/**
 * `Partial<T>` without the Object built-ins that classes like discord.js override
 * with narrower types (e.g. `toString(): '<@id>'`), which plain object literals can't satisfy.
 */
type FakeFields<T> = Partial<
  Omit<T, 'constructor' | 'toJSON' | 'toString' | 'valueOf'>
>;

/**
 * Build a typed stand-in for a class that can't be constructed in tests (e.g. Twurple events, discord.js objects).
 * Only the given fields exist; keys and value types are still checked against `T`.
 *
 * @param fields - The fields the code under test reads.
 * @returns The fields typed as `T`.
 */
export const fake = <T>(fields: FakeFields<T>): T => fields as T;

/**
 * Build a real `TextChannel` with only `id` set, so it prints as a channel mention (`<#id>`) like in Discord.
 *
 * @param id - The channel ID.
 * @returns The channel.
 */
export const textChannel = (id: string): TextChannel =>
  Object.assign(Object.create(TextChannel.prototype) as TextChannel, { id });

/**
 * Build a real (cached) `GuildMember` with only a display name and roles, for code that checks `instanceof GuildMember`.
 * Both are getters on the class, so they're defined rather than assigned.
 *
 * @param fields - The member's display name and role IDs.
 * @returns The member.
 */
export const guildMember = ({
  displayName = 'Owl Fan',
  roleIds = [],
}: { displayName?: string; roleIds?: string[] } = {}): GuildMember =>
  Object.defineProperties(Object.create(GuildMember.prototype) as GuildMember, {
    displayName: { value: displayName },
    roles: {
      value: fake<GuildMember['roles']>({
        cache: new Collection(roleIds.map(id => [id, fake<Role>({ id })])),
      }),
    },
  });

/**
 * Mocks for the `@/discord/helpers` reply helpers. `replyEphemeral` calls the `reply` mock,
 * so tests check every text reply on one mock; `sendReply` is mocked on its own.
 * Use inside `jest.mock`: `jest.requireActual('../../fixtures').replyMocks()`.
 *
 * @returns The `reply`, `replyEphemeral` and `sendReply` mocks.
 */
export const replyMocks = () => {
  const reply = jest.fn();

  return {
    reply,
    replyEphemeral: jest.fn((interaction: unknown, content: string) =>
      reply({ content, ephemeral: true, interaction }),
    ),
    sendReply: jest.fn(),
  };
};

/**
 * Read the embed text sent through a mocked `interaction.reply`, `editReply` or `followUp`.
 *
 * @param send - The mocked send method.
 * @param call - Which call to read.
 * @returns The first embed's description.
 */
export const embedText = (send: jest.Mock, call = 0): string | undefined =>
  send.mock.calls[call][0].embeds?.[0]?.data.description;
