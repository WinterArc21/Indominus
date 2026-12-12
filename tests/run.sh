#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p .cache
for test in stride anatomy; do
  node_modules/.bin/esbuild "tests/$test.js" --target=node22 --platform=node --bundle --loader:.bin=binary --outfile=".cache/$test.cjs"
  node ".cache/$test.cjs"
done
