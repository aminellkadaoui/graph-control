#!/bin/zsh
# builds the two plugins from the shared page. build.sh  → dist/   (installs nothing)
set -e; cd "${0:A:h}"; for t in tests/*.test.js; do node "$t" >/dev/null; done
rm -rf dist; mkdir -p "dist/Premiere/com.amine.graphcontrol" "dist/After Effects/com.amine.graphcontrol"
P="dist/Premiere/com.amine.graphcontrol"; A="dist/After Effects/com.amine.graphcontrol"
cp premiere/*.js premiere/index.html premiere/manifest.json "$P/"; cp -R premiere/donor "$P/donor"; cp -R ui "$P/ui"
cp -R ui/. "$A/"; cp -R after-effects/CSXS after-effects/jsx "$A/"
(cd "dist/After Effects" && zip -qr -X "Graph-Control-After-Effects.zip" com.amine.graphcontrol)
(cd "$P" && zip -qr -X "../Graph-Control.ccx" .); du -sh "$P" "$A"
