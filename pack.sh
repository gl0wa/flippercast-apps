#!/bin/sh
set -eu
export LC_ALL=C

# Always start with a new directory so stale files cannot enter the artifact.
out=${1:?expected a new output directory}
mkdir -- "$out"
for file in packages/*.fcp.json; do
  name=$(basename "$file" .fcp.json)
  node .sdk/bin/flippercast.js pack "$file" "$out/$name"
  cmp "$file" "$out/$name/$(basename "$file")"
done
# Keep the independent Workshop index and its referenced siblings together.
node .sdk/bin/flippercast.js import workshop/catalog.json "$out/workshop"
cp LICENSE sdk.lock "$out/"
git rev-parse HEAD > "$out/apps.commit"
cd "$out"
sha256sum -- */*.json LICENSE sdk.lock apps.commit > SHA256SUMS
