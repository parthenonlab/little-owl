#!/usr/bin/env bash
cd "$(dirname "$0")"
exec ./node_modules/.bin/ts-node -r tsconfig-paths/register -T src/index.ts