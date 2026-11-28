#!/usr/bin/env bash
# Build smmem and deploy it to the Mada cPanel Node app (smmem-app).
# Needs in .env: NEON_POOLED_URL, SMMEM_FTP_USER, SMMEM_FTP_PASS, CPANEL_TOKEN.
# Mada blocks outbound 5432 and has no SSH; FTP is plain (server has no TLS).
set -euo pipefail
cd "$(dirname "$0")/.."
env_get() { grep "^$1=" .env | cut -d= -f2-; }
SITE=https://smmem.studio.creative.ps
API=https://cpanel.creative.ps
AUTH="Authorization: cpanel creative:$(env_get CPANEL_TOKEN)"
APP=/home/creative/smmem-app
ZIP=$(mktemp -d)/smmem-app.zip

NEXT_PUBLIC_SITE_URL=$SITE npm run build >/dev/null

# The server is linux x64: swap sharp's native package.
cd .next/standalone
IMG=node_modules/@img
rm -rf "$IMG"/sharp-darwin-* "$IMG"/sharp-libvips-darwin-*
for p in sharp-linux-x64 sharp-libvips-linux-x64; do
  v=$(node -p "require('./node_modules/sharp/package.json').optionalDependencies['@img/$p']")
  mkdir -p "$IMG/$p"
  f=$(npm pack -q "@img/$p@$v")
  tar xzf "$f" -C "$IMG/$p" --strip-components=1
  rm "$f"
done
printf 'DATABASE_URL=%s\nNEXT_PUBLIC_SITE_URL=%s\nSITE_URL=%s\n' "$(cd ../.. && env_get NEON_POOLED_URL)" "$SITE" "$SITE" > .env
zip -qry "$ZIP" .
cd ../..

curl -sf -T "$ZIP" "ftp://ftp.creative.ps/smmem-app.zip" --user "$(env_get SMMEM_FTP_USER):$(env_get SMMEM_FTP_PASS)"
J="$API/json-api/cpanel?cpanel_jsonapi_user=creative&cpanel_jsonapi_apiversion=2&cpanel_jsonapi_module=Fileman&cpanel_jsonapi_func=fileop"
curl -sf -H "$AUTH" -G "$J" --data-urlencode op=extract --data-urlencode sourcefiles=$APP/smmem-app.zip --data-urlencode destfiles=$APP >/dev/null
curl -sf -H "$AUTH" -G "$J" --data-urlencode op=unlink --data-urlencode sourcefiles=$APP/smmem-app.zip >/dev/null
curl -sf -H "$AUTH" -G "$API/execute/Fileman/save_file_content" --data-urlencode dir=$APP/tmp --data-urlencode file=restart.txt --data-urlencode "content=$(date)" >/dev/null
rm -rf "$(dirname "$ZIP")"

curl -s --max-time 120 "$SITE/api/health"; echo
