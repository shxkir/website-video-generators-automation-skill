#!/bin/bash
set -eu
export PATH="$PATH:$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin"
if ! command -v claude >/dev/null 2>&1; then
  for cli in "$HOME"/.nvm/versions/node/*/bin/claude; do
    if [ -x "$cli" ]; then export PATH="$(dirname "$cli"):$PATH"; fi
  done
fi
if ! command -v claude >/dev/null 2>&1; then
  echo 'Install Claude Code first from https://code.claude.com/docs/en/setup'
  exit 1
fi
claude plugin install studio --marketplace shxkir/website-video-generators-automation-skill
echo 'Restart Claude Code and try /studio:prompt-video or /studio:company-web'
