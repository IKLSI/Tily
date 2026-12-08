#!/bin/sh
set -eu

ARCH=$1
ROOT=$(cd "$(dirname "$0")/.." && pwd)
PUBLISH="$ROOT/backend/publish"
HELPERS=$(mktemp -d)
trap 'rm -rf "$HELPERS"' EXIT

rm -rf "$PUBLISH"
dotnet publish "$ROOT/backend/src/Tily.Host/Tily.Host.csproj" -c Release -r "osx-$ARCH" -o "$PUBLISH"
dotnet publish "$ROOT/backend/src/Tily.Pty/Tily.Pty.csproj" -c Release -r "osx-$ARCH" -o "$HELPERS/pty"
dotnet publish "$ROOT/backend/src/Tily.Mcp/Tily.Mcp.csproj" -c Release -r "osx-$ARCH" -p:PublishAot=true -o "$HELPERS/mcp"
cp "$HELPERS/pty/tily-pty" "$HELPERS/mcp/tily-mcp" "$PUBLISH/"
ls -l "$PUBLISH"
