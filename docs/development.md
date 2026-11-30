# Development

## Scripts

| Command                    | Description                                                    |
| -------------------------- | -------------------------------------------------------------- |
| `yarn dev`                 | Run the bot in staging mode                                    |
| `yarn start`               | Run the bot in production mode                                 |
| `yarn discord:register`    | Register Discord slash commands, then exit                     |
| `yarn test`                | Run the Jest tests                                             |
| `yarn format`              | Format the codebase with Prettier                              |
| `yarn format:check`        | Check formatting without changing files                        |
| `yarn twitch:auth:staging` | Authorize the bot's Twitch account for the staging database    |
| `yarn twitch:auth`         | Authorize the bot's Twitch account for the production database |

## Staging vs Production

`STAGING=true` (set by the `dev` scripts) switches:

- **Database:** `MONGODB_DB_TEST` instead of `MONGODB_DB`
- **Browser:** profile cards use Puppeteer's bundled Chromium. Production expects a system Chromium at `/usr/lib/chromium/chromium`.
- **Discord:** skips the subscriber sync on startup and sets the bot's status to "IN DEV MODE"
- **Console:** the app logger (pino) prints readable, colorized output at `debug` level. Production writes JSON lines to stdout at `info` level, except when run by hand in a terminal (e.g. `yarn discord:register`), where it's readable too. Tests are silent.

Staging and production join the same Twitch channel. Stop the production bot before testing Twitch features locally, or both bots will reply to every command.

Staging also posts to the same Discord log channels as production. If both bots are running, every audit log and forwarded error from events both bots receive is posted twice.

## Discord Logs

Audit logs and forwarded errors post to the admin server. Each log type has its own channel (`CONFIG.CHANNELS.LOGS`) and embed color (`COLORS`):

| Log type              | Channel                | Color  | Events                                                                                  |
| --------------------- | ---------------------- | ------ | --------------------------------------------------------------------------------------- |
| `members`             | `MEMBERS`              | Blue   | Joins, leaves/kicks, name and subscriber role changes, going live                       |
| `moderation`          | `MODERATION`           | Orange | Bans, unbans, timeouts, and untimeouts on both platforms, plus Twitch message deletions |
| `messages`            | `MESSAGES`             | Yellow | Deleted, bulk-deleted, and edited Discord messages                                      |
| `twitchNotifications` | `TWITCH_NOTIFICATIONS` | Pink   | Subs, resubs, gifts, raids, cheers                                                      |
| `accounts`            | `ACCOUNTS`             | Green  | Channel point conversions, record deletions                                             |
| `settings`            | `ACCOUNTS`             | Purple | Feature toggles from `/settings`                                                        |
| Errors                | `ERRORS`               | Red    | Every `error`/`fatal` app logger entry                                                  |

## Discord Commands

Enable developer mode in Discord (`Settings → Advanced → Developer Mode`) to copy server, channel, and user IDs.

Run `yarn discord:register` after adding, changing or removing a slash command. It replaces the registered commands, so removed ones disappear, then exits:

- production commands to the community server (`SERVER_ID`)
- stage commands to the admin server (`ADMIN_SERVER_ID`)
- global commands application-wide

It doesn't log the bot in, so it's safe to run while the bot is online. Staging and production share the same Discord app and servers (only the database differs), so one run covers both. It loads every command, so it needs the full `.env`.

## Tests

Tests live in `src/__tests__/`, mirroring the source structure. Run them with `yarn test`.

## Type Checking

```bash
yarn tsc --noEmit
```

`tsconfig.json` uses `module`/`moduleResolution: nodenext`. Without `"type": "module"` in `package.json`, this still compiles to CommonJS, so extensionless imports, `index.ts` barrels, and `@/` paths work as usual.

TypeScript is pinned to 6.x: TypeScript 7 removes the compiler API that `ts-node` and `ts-jest` depend on. Moving to 7 means replacing them first (e.g. `tsx` and `@swc/jest`).
