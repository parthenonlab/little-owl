import {
  GuildMember,
  InteractionReplyOptions,
  RepliableInteraction,
} from 'discord.js';

/** A cached server member, or an uncached one from an interaction's API data (which only has `nick`). */
export type Member = GuildMember | { nick?: string | null };

/**
 * Discord audit log channels. Errors aren't a log type: they go through the app logger,
 * which forwards them to the errors channel.
 */
export type LogType =
  | 'accounts'
  | 'members'
  | 'messages'
  | 'moderation'
  | 'settings'
  | 'twitchNotifications';

export type Platform = 'discord' | 'twitch';

interface BaseLogProps {
  title?: string;
  description: string;
  authorIcon?: string;
  thumbnail?: string;
  footer?: string;
}

/** Moderation covers both platforms, so it must say which one. */
export type LogProps = BaseLogProps &
  (
    | { type: 'moderation'; platform: Platform }
    | { type: Exclude<LogType, 'moderation'>; platform?: never }
  );

/** An embed for the errors channel. Only sent by the error forwarder. */
export type ErrorLogProps = BaseLogProps;

export interface ReplyProps {
  content: string;
  ephemeral?: boolean;
  interaction: RepliableInteraction;
}

/** What `sendReply()` sends: the parts of a reply that also work when editing or following up. */
export type SendReplyOptions = Pick<
  InteractionReplyOptions,
  'components' | 'embeds' | 'files'
> & { ephemeral?: boolean };
