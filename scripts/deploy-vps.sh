#!/usr/bin/env bash
set -euo pipefail

cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."

VITE_API_URL=https://166.0.28.165.sslip.io/api/v1 npm run build
[[ -s dist/index.html && -d dist/assets ]] || {
  echo "Сборка не содержит dist/index.html или dist/assets" >&2
  exit 1
}

rsync -avz --delay-updates --delete-delay \
  --chown=www-data:www-data --chmod=D755,F644 \
  -e 'ssh -o BatchMode=yes -o ConnectTimeout=5' \
  dist/ root@166.0.28.165:/var/www/mertsplatform-frontend/
