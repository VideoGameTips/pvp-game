#!/usr/bin/env bash
# Build the itch.io upload for PVP Arena.
#
# itch.io serves HTML5 games as a static zip from its own CDN host — there is no
# Node process there, so the multiplayer has to reach OUR server. No build-time
# patching is needed for that: game.js resolves the server address at runtime
# (see the SERVER block at the top of public/game.js) and, on any host that
# isn't ours, points itself at PUBLIC_ORIGIN. So this script only has to
# assemble the static files and get index.html to the ZIP ROOT, which is where
# itch looks for the entry point.
#
# Usage:  ./tools/build-itch.sh          bundle the working tree (for testing)
#         ./tools/build-itch.sh --head   bundle committed HEAD (for uploading)
#
# Prefer --head for anything you actually publish. The working tree routinely has
# half-finished work in it (a map being built, a weapon being tuned), and a zip
# is a one-way door once strangers have downloaded it.
#
# Output: dist/pvp-arena-itch.zip
set -euo pipefail

cd "$(dirname "$0")/.."
ROOT="$(pwd)"
OUT="$ROOT/dist"
STAGE="$OUT/itch"
ZIP="$OUT/pvp-arena-itch.zip"

FROM_HEAD=0
[ "${1:-}" = "--head" ] && FROM_HEAD=1

# Where to copy the game files from: the working tree, or a throwaway checkout
# of HEAD.
SRC="$ROOT/public"
HEADTMP=""
if [ "$FROM_HEAD" = 1 ]; then
  HEADTMP="$(mktemp -d)"
  trap 'rm -rf "$HEADTMP"' EXIT
  git archive HEAD public | tar -x -C "$HEADTMP"
  SRC="$HEADTMP/public"
  echo "==> source: committed HEAD ($(git rev-parse --short HEAD))"
else
  echo "==> source: working tree"
fi

# Files the game actually needs. Listed explicitly rather than globbing public/,
# so a stray file (a scratch map, an editor backup) can never ride along into a
# public upload.
FILES=(index.html game.js fission-disc.js radiation.js chat.js i18n.js i18n-texts.js three.min.js socket.io.min.js wiki.html stats.html pages.css pages-zh.js wiki.js weapon-stats.json equipment-models.js shop-catalog.js underworld-data.js underworld.js underworld-adapter.js underworld.css backrooms-data.js backrooms.js backrooms.css ragdoll.js sound-data.js weapon-finish.js stealth-series.js stealth-showroom.js stealth-showroom.css loadout-hub.js player-record.js loadout-hub.css volcano-map.js old-maps.js windows.js windows.css vehicle-hud.css icons.js game-sets.js easy-start.js shop.js settings-windows.js aim-lab.js lobby-windows.js skins-windows.js pixelizer.js admin-windows.js screens.css map-shapes.js vendor/cannon-es.js vendor/cannon-es.LICENSE)

FILES+=(lobby-case.js boss-arsenal.js battle-simulator.js battle-simulator.css tether-weapons.js swap-portals.js vesper-textures.js nova-textures.js ember-textures.js)
FILES+=(field-utility-rules.js field-utilities.js)
FILES+=(voxel-core.js voxel-maps.js map-maker.html map-maker.js)   # the map maker (voxel maps)
FILES+=(sheet-anims.js)   # the AK-20 / SG-8 animations off the sheets (index.html loads it)
FILES+=(squad-mode.js)
FILES+=(trench-map.js)   # the 10v10 map
FILES+=(blockout-maps.js)   # Highland Ridge, Scrapyard
FILES+=(v5-maps.js)   # V5 large-team blockouts
FILES+=(nexus-map.js)   # Nexus
FILES+=(legion-map.js)   # Legion
FILES+=(grid-pack.js)   # six map concepts
FILES+=(hex-pillars.js)   # Gridlocked
FILES+=(core-maps.js)   # Foundry + Skydock
FILES+=(story-maps.js)   # Aftermath + Infinity
FILES+=(vast-maps.js)   # Vastlands
FILES+=(volcano-isle.js)   # King of the Hill: Volcano Island
FILES+=(island-war.js)   # King of the Hill: Island War
FILES+=(hill-country.js)   # King of the Hill: Vastlands 2
FILES+=(koth-crowd.js)   # King of the Hill: cheap far bots
FILES+=(trowel-wall.js)
FILES+=(slope-builds.js)
FILES+=(mountain-bases.js)   # outposts on the summits of Vastlands
FILES+=(vehicle-models.js aircraft-models.js emplacement-models.js artillery-cannon.js vehicles.js air-wing.js)   # drivable vehicles and manned guns
FILES+=(tree-prop.js)   # the trees on Vastlands
FILES+=(rock-prop.js)   # and the rocks
FILES+=(bunker-prop.js)   # and the bunkers
FILES+=(octagon-maps.js)   # Octagon + Octagon Fort
FILES+=(crossshift-maps.js)   # Crossshift v2 + S2
FILES+=(map-decor.js)   # map textures and props
FILES+=(nexus-lobby.js)   # The Nexus lobby
FILES+=(finisher-catalog.js finisher-packs.js)   # the finisher packs
FILES+=(music/deathmatch-bed.mp3 music/deathmatch-finale.mp3)   # deathmatch music
FILES+=(rank-core.js ranked.js)   # Ranked 1v1 / 2v2 (index.html loads both)
FILES+=(rank-core.js ranked.js)
FILES+=(raven-textures.js pixel-textures.js arena-character-textures.js)
FILES+=(match-mvp.js match-mvp.css)
FILES+=(damage-symbols.js damage-symbols.css)
FILES+=(start-screen.css start-screen.webp)   # the first screen
FILES+=(sushi-site.js sushi-login.js)   # the bar and the Sushi ID of sushigamelab.com (they do nothing on itch, but index.html loads them)
FILES+=(wrap-box.js lobby-menu.js lobby-menu.css flame-rules.js flame-effects.js blackout-collection.js blackout-collection.css chronos-engine.js clockwork-requiem.js arsenal-remodels.js combat-visuals.js nightmare-ai.js collection-wraps.js impossible-skins.js impossible-round4.js impossible-round5.js hungry-garden.js)

echo "==> staging"
rm -rf "$STAGE" "$ZIP"
mkdir -p "$STAGE"
for f in "${FILES[@]}"; do
  [ -f "$SRC/$f" ] || { echo "MISSING: public/$f" >&2; exit 1; }
  mkdir -p "$STAGE/$(dirname "$f")"
  cp "$SRC/$f" "$STAGE/$f"
done

# The screenshot on each map's card in the map vote (tools/render-map-previews.js). A folder, not a list entry:
# one .jpg per map, and the game falls back to a drawn plan for any map without one.
mkdir -p "$STAGE/map-previews"
for f in "$SRC"/map-previews/*.jpg; do
  [ -f "$f" ] || { echo "MISSING: public/map-previews/*.jpg (run tools/render-map-previews.js)" >&2; exit 1; }
  cp "$f" "$STAGE/map-previews/"
done

# Say plainly when the bundle contains work that isn't committed, so nobody
# uploads a colleague's half-built map by accident.
if [ "$FROM_HEAD" = 0 ]; then
  DIRTY="$(git diff --name-only HEAD -- $(printf 'public/%s ' "${FILES[@]}") 2>/dev/null || true)"
  if [ -n "$DIRTY" ]; then
    echo
    echo "!! WARNING: bundling UNCOMMITTED changes in:" >&2
    printf '     %s\n' $DIRTY >&2
    echo "!! Fine for testing. For a real upload use: ./tools/build-itch.sh --head" >&2
    echo
  fi
fi

# macOS litter. Harmless, but it should not be in something strangers download.
find "$STAGE" -name '.DS_Store' -delete

echo "==> checks"
# index.html must sit at the zip root or itch shows "no index.html found".
[ -f "$STAGE/index.html" ] || { echo "index.html not at zip root" >&2; exit 1; }

# Every asset index.html pulls must be relative. A leading slash resolves to the
# CDN host root on itch, where nothing of ours exists.
if grep -oE '(src|href)="/[^"]*"' "$STAGE/index.html"; then
  echo "^^ root-relative reference in index.html — breaks on itch and under /pvp/" >&2
  exit 1
fi

# The runtime server-resolution block has to be present, or a cross-origin build
# silently falls back to same-origin and every request 404s on itch's CDN.
grep -q 'PUBLIC_ORIGIN' "$STAGE/game.js" || { echo "game.js has no PUBLIC_ORIGIN block" >&2; exit 1; }

# Every script index.html loads must actually be IN the bundle. FILES above is a
# hand-maintained list, and a new script added to the page (equipment-models.js
# was exactly this) otherwise ships as a 404 on itch — the page loads, the script
# 404s, and game.js dies at module level on a missing global. Derive the required
# set from the page itself so the list cannot silently fall behind again.
missing=0
while read -r src; do
  [ -z "$src" ] && continue
  case "$src" in http*|//*) continue ;; esac      # external, not ours to bundle
  if [ ! -f "$STAGE/$src" ]; then
    echo "index.html loads '$src' but it is NOT in the bundle" >&2
    missing=1
  fi
done < <(grep -oE '<script[^>]+src="[^"]+"' "$STAGE/index.html" | sed -E 's/.*src="([^"?]+)(\?[^"]*)?".*/\1/')   # (a cache-busting ?v=... after the name is not part of the file name)
[ "$missing" = 0 ] || { echo "^^ add it to FILES in this script" >&2; exit 1; }

# The recordings travel inside sound-data.js (a page opened as a file cannot fetch the mp3s): it has to be what the mp3s in public/sounds say.
node "$(dirname "$0")/embed-sounds.js" --check || exit 1

node --check "$STAGE/game.js"
node --check "$STAGE/chat.js"
node --check "$STAGE/i18n.js"

echo "==> zipping"
# -X drops resource forks / extra attrs; cd so paths in the zip are bare names.
( cd "$STAGE" && zip -q -X -r "$ZIP" . )

echo
echo "built: ${ZIP#$ROOT/}"
du -h "$ZIP" | awk '{print "size:  " $1}'
echo "contents:"
unzip -Z1 "$ZIP" | sed 's/^/  /'
echo
echo "Upload that zip to itch, tick \"This file will be played in the browser\","
echo "and see docs/ITCH.md for the rest of the page settings."
