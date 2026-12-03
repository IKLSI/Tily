#!/bin/sh
set -eu

ROOT=$(cd "$(dirname "$0")/.." && pwd)
VERSION=$(sed -n 's:.*<Version>\(.*\)</Version>.*:\1:p' "$ROOT/backend/src/Tily.Host/Tily.Host.csproj")

cd "$ROOT/desktop/renderer"
pnpm install --frozen-lockfile
pnpm build

cd "$ROOT/desktop"
pnpm install --frozen-lockfile
npm pkg set version="$VERSION"
pnpm build

for ARCH in arm64 x64; do
  rm -rf "$ROOT/backend/publish"
  dotnet publish "$ROOT/backend/src/Tily.Host/Tily.Host.csproj" -c Release -r "osx-$ARCH" --self-contained -p:PublishReadyToRun=true -p:PublishTrimmed=true -p:TrimMode=partial -p:JsonSerializerIsReflectionEnabledByDefault=true -o "$ROOT/backend/publish"
  rm -rf "$ROOT/backend/publish-mcp"
  dotnet publish "$ROOT/backend/src/Tily.Mcp/Tily.Mcp.csproj" -c Release -r "osx-$ARCH" -p:PublishAot=true -o "$ROOT/backend/publish-mcp"
  cp "$ROOT/backend/publish-mcp/tily-mcp" "$ROOT/backend/publish/tily-mcp"
  rm -rf "$ROOT/backend/publish-mcp"
  pnpm exec electron-builder --mac --publish never "--$ARCH"
  echo "Installeur : $ROOT/desktop/release/Tily-$VERSION-$ARCH.dmg"
done
