# Setup

## Prerequisites

- [nvm](https://github.com/nvm-sh/nvm) and [yarn](https://classic.yarnpkg.com/)
- Node.js from `.nvmrc` (run `nvm use`). `yarn install` refuses to run on Node versions below 26 (`engines` in `package.json`).
- Access to the MongoDB cluster, the Discord application, and the Twitch application (ask Athena)
- A GitHub personal access token with `read:packages`, for the private `@parthenonlab/*` packages
- A MongoDB replica set: shared operations like `/give`, buying and catching run in transactions. Every MongoDB Atlas cluster is one; for a local `mongod`, start it with `--replSet` and run `rs.initiate()` once

## Install

The `@parthenonlab/*` packages (from the [delphi](https://github.com/parthenonlab/delphi) repo) are published to GitHub Packages. Create a `.npmrc` in the project root (it's gitignored) with your token:

```
@parthenonlab:registry=https://npm.pkg.github.com/
//npm.pkg.github.com/:_authToken=<your token>
```

Then install:

```bash
git clone git@github.com:devthena/little-owl.git
cd little-owl
git checkout stage
nvm use
yarn install
```

## Environment Variables

Create a `.env` file in the project root. Ask Athena for the values. It's loaded with Node's built-in `process.loadEnvFile()`, so the bot won't start without it; on a server, start the bot from the project root.

### MongoDB

| Variable          | Description                                       |
| ----------------- | ------------------------------------------------- |
| `MONGODB_URL`     | Cluster connection URL, without the database name |
| `MONGODB_DB`      | Production database name                          |
| `MONGODB_DB_TEST` | Staging database name, used when `STAGING=true`   |

### Discord

| Variable            | Description                                       |
| ------------------- | ------------------------------------------------- |
| `DISCORD_TOKEN`     | Bot token                                         |
| `DISCORD_CLIENT_ID` | Application ID                                    |
| `SERVER_ID`         | Community server ID                               |
| `ADMIN_SERVER_ID`   | Admin server ID (log channels and stage commands) |

Discord channel and role IDs are not environment variables. They are hardcoded in `src/constants/config.ts`.

### Twitch

| Variable               | Description                                                                         |
| ---------------------- | ----------------------------------------------------------------------------------- |
| `USERNAME`             | The bot account's Twitch login                                                      |
| `CHANNELS`             | The broadcaster's Twitch login (only the first entry is used)                       |
| `TWITCH_CLIENT_ID`     | Twitch application client ID                                                        |
| `TWITCH_CLIENT_SECRET` | Twitch application client secret                                                    |
| `TWITCH_REDIRECT_URI`  | OAuth redirect URL; only needed to run `yarn twitch:auth` (see [Twitch](twitch.md)) |

### Feature Flags

Features are stored in the `settings` collection, not in `.env`. Each database (production and staging) has its own settings.

A feature missing from the stored settings is off. Against a new database, the bot creates empty settings on first start, so every feature starts off until it's turned on.

To view or change features, use `/settings view` and `/settings toggle` in the admin server. Changes apply immediately, without a restart. The command is registered with the other admin server commands, so run `yarn discord:register` after pulling it for the first time.

## First Run

1. Authorize the bot's Twitch account for the staging database: `yarn twitch:auth:staging` (see [Twitch](twitch.md))
2. Run `yarn dev`

Without a Twitch token the bot still starts, but Twitch features stay disabled.
