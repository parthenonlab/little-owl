/**
 * Footer identifying the Discord user an audit log is about.
 *
 * @param discordId - The user's Discord ID.
 * @returns The footer text.
 */
export const discordUserFooter = (discordId: string) =>
  `Discord User ID: ${discordId}`;

/**
 * Footer identifying the Twitch user an audit log is about.
 *
 * @param username - The user's Twitch login name.
 * @returns The footer text.
 */
export const twitchUserFooter = (username: string) =>
  `Twitch Username: ${username}`;
