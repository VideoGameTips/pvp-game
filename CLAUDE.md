# CLAUDE.md — Outblast (called PVP Arena until 2026-12-28)

Multiplayer browser FPS. Three.js + Socket.IO + Express. Repo `VideoGameTips/pvp-game`.

**Live at https://sushigamelab.com/outblast/**; `/pvp/` opens the same page, and the files, the boards (`pvp/wins`), the
service and this repo are still called pvp: leave them, accounts and scores hang on it. The logo is `public/outblast.webp`,
the picture of a shared link `public/share-outblast.jpg`. (It was on Railway; the old
`pvp-game-production.up.railway.app` is dead and 404s). To put a change live,
see **上线 / Deploy** below — Andy just says "上线".
**Also shipped on itch.io** as a static bundle — see [`docs/ITCH.md`](docs/ITCH.md),
built with `./tools/build-itch.sh`.

## ⚠️ Hard-won gotchas (don't repeat these)

1. **ALWAYS `cd /Users/andyli/projects/TABS/pvp-game` first** in Bash commands. Running `node --check public/game/hud.js` or `git` from the parent dir fails with `Cannot find module`. This bit me ~10 times. The shell does NOT persist cwd between tool calls reliably — prefix or chain with `cd`.

2. **Parallel arrays must stay index-aligned.** When adding weapons:
   - `WEAPONS[]` ↔ `GUN_BUILDERS[]` (build fns, same order; `weaponModels[i]` builds model i the first time somebody holds it)
   - `MELEE_ITEMS[]` ↔ `MELEE_BUILDERS[]` ↔ `MELEE_SWING_TYPES[]`
   - `SUPPORT_ITEMS[]` ↔ `SUPPORT_BUILDERS[]`
   Add to ALL the parallel structures or you get off-by-one model/swing mismatches. Verify counts after.

3. **Weapon models need a `_flash` Object3D.** The fire code does `model._flash.visible = true` / `.getWorldPosition()` unconditionally. Custom (non-`_genericGun`) models MUST set `_flash` or firing throws (surfaced as the useless "Script error: 0" on `file://`). See `_throwableHolder`.

4. **Client ↔ server must mirror these tables** (edit BOTH files):
   - `WEAPON_COSTS` (public/game/numbers.js + server.js)
   - `BUNDLES` (public/shop-catalog.js + server.js object)
   - Map pool list (server picks the map; client honors `mapId`)
   - `WEAPON_DAMAGE` in server.js when adding damaging weapons.

5. **Helper names**: ground plane is `addMapGround(name, color, gridColor)` — NOT `addMapGroundPlane`. Boxes via `addMapBox(map, x,y,z, w,h,d, color, rotY?, opacity?)`.

6. **Never write a root-relative URL** (`fetch('/auth/login')`, `href="/wiki.html"`).
   The game is NOT served from a site root: sushigamelab.com proxies it under
   `/pvp/`, and on itch.io it runs on a foreign CDN host entirely. A leading `/`
   resolves to that host's root, where none of our routes exist — Caddy answers
   404, `r.json()` throws on the HTML body, and the user sees the catch-block
   message `cannot reach server — is it running on port 3001?` while the server
   is perfectly healthy. This silently killed login and the whole shop on the
   live site. Go through `SERVER.base` / `window.SERVER_BASE` (resolved once at
   the top of `public/game/weapons.js`) for requests, and keep asset paths relative.
   `tools/build-itch.sh` fails the build if `index.html` regresses on this.

7. **Verify before claiming done.** Several "bugs" were actually just a stale build still being served (pushed but not deployed), or the page loaded from `file://` instead of `http://localhost:3001`. When prod looks wrong, compare `curl -s https://sushigamelab.com/pvp/game.js | shasum -a 256` with `node game-source.js --served | shasum -a 256` (players get the scripts without their comments, so the file itself has another sum).

8. **The UI is bilingual (EN / 中文, `public/i18n.js`).** English is the key: a
   MutationObserver translates text nodes and placeholder/title/aria-label as the
   game writes them, `alert/confirm/prompt` are wrapped, and `{placeholders}` match
   whole strings (`'ROUND {n}': '第 {n} 回合'`). So: write new UI text in English
   as usual and add the Chinese to `i18n-words.js` (a button, a title, a short line), `i18n-names.js` (a weapon, a skin,
   a map) or `i18n-texts.js` (a sentence) — a missing entry just shows English. Only people who read Chinese fetch these files. Never branch on displayed text (`if (btn.textContent === 'READY')`):
   in Chinese it isn't English any more. Text people type (chat) goes through
   `I18N.exact()` or lives under `data-no-i18n`. Weapon/skin/map/character names
   stay untranslated on purpose.

9. **On sushigamelab.com this game wears the site's bar** (back to the site, rankings, 中文/EN, account). The bar is the
   site's file `/sushi.js`; its rules for every game are in `docs/game-standard.md` of the sushigamelab repo.
   `public/sushi-site.js` brings it in, only under `/pvp/`: on itch and on localhost:3001 nothing of this exists, so guard
   every use (`window.Sushi?.…`). In the game the bar is put away; 4 in the lobby and a row in ⚙ bring it back. The language is
   the site's, both ways. `window.PVP_SUSHI.matchStart / matchOver` (`public/sushi-login.js`) send wins and kills to the
   site's rankings: a new mode against hordes belongs in `HORDES` there (its kills do not count), practice in `PRACTICE`.
   **Signed in over there = signed in here**, no nickname, no password. `POST /auth/sushi` (`sushi-login.js`) asks the
   site's account service (`SUSHI_ID_URL`, default `http://127.0.0.1:3030`) who the `sgl_session` cookie belongs to and
   keeps only the anonymous id (`users[name].sushiId`). The first screen then shows who you are and **waits for PLAY; nothing
   ever goes in by itself**. The first time the player is asked whether the save in this browser is theirs. After that the
   account opens with a key (`sushi_…`) in the place of the password. `public/sushi-login.js` runs right after the first
   screen's markup, long before `game.js`: whatever it needs from the game has to wait for `ready`. Check with
   `node tools/verify-sushi-login.js`. The look of the first screen is all in `public/start-screen.css`.

## Run / preview

- `.claude/launch.json` defines server `pvp-game` on port 3001 (`node server.js`).
- Use `mcp__Claude_Preview__preview_start` with name `pvp-game`. If port busy: `lsof -ti :3001 | xargs kill -9`, then retry. A launchd agent (`com.tabs.pvp`) may auto-respawn it — `launchctl unload ~/Library/LaunchAgents/com.tabs.pvp.plist` to free it.
- Server reads `process.env.PORT || 3001`.

## Checks

`npm test` runs every check of the game (`tools/verify-*.js`). It starts a server of its own on a free port, with an empty data folder, and stops it
again: nothing has to be running. First the ones that need no browser, then the others, one at a time and behind whatever else the computer does (somebody works on it). One line for each: ✓ or ✗, how long it
took, and why it failed. What failed gets a second try by itself at the end, for a busy computer; the last lines say what stayed red.

- `npm test -- --only shop,ranked` runs those with one of these words in their name and shows all they print. `--jobs 3`: three at a time, for a
  computer that has nothing else to do.
- **While you work: `npm test -- --changed HEAD`**, only the checks that speak of what you have just changed; `--changed` alone: everything that is different from what is live.
  `--list` with it says which that would be, and runs none.
- **Before a launch everything is green.** A red one means the game broke or the check is out of date: find out which. Never make a check softer just
  to get it green, and when a thing leaves the game its check leaves too.
- The browser ones want Playwright, some want `socket.io-client`: `npm install`, then once `npx playwright install chromium`.
- **A new check**: `tools/verify-<name>.js`, exit code 0 when all is well; `check.js` finds it by its name. If it can do without a browser, let it:
  `const run = require('./booted-game')(); run('WEAPONS.length')` is the whole game in Node, without a picture.
- With a browser: `await require('./open-game')(page)` opens the page and waits until the guns and skins are here (those of a pack or a map are fetched
  when they are needed: name the pack behind `page`). `require('./open-game').menusOnly(page)` if only windows are looked at: the world is not drawn.
  The page only believes that it has the mouse: a check never takes the real one from whoever is sitting at the computer. A page opened without
  `open-game` asks for that itself: `await require('./open-game').ownMouse(page)`.
- With a server of its own: `require('./own-server')` starts one with an empty folder, signs people in and tells what they were told. `verify-only-admins`
  keeps watch that nobody becomes an admin who is none: a new message for admins has to be added there, or it fails.
- **Read numbers from the game's own tables**, do not write them down a second time in the check. And break the line the check guards once, on purpose:
  a check that stays green then does not guard it.
- Read the game's code through `require('../game-source').join()`, the page's files through `require('./page-files')()`; never `public/game.js` alone.
- `verify-modes` takes every mode from its card to its end and back to the lobby, `verify-one-death` counts a death once, `verify-chinese` says which
  words have no Chinese yet, `verify-boot --<part>` holds a hundred small ones.

## 上线 / Deploy — when Andy says "上线", "deploy", "ship it" or "go live"

The live game is a separate clone on the server plus a Node backend. Pushing to GitHub changes
nothing there — only the deploy script does. Since the 2026-09-26 server move this section is the
source of truth; older notes elsewhere (e.g. `TABS/CLAUDE.md`) may point at the old server.

1. **Push.** Only `main` goes live: commit, then `git push origin HEAD:main`.
2. **Look at the range.** Live commit: `ssh irontide-vps 'git -C /opt/games/sushigamelab/pvp log --oneline -1'`,
   then `git log --oneline <live>..HEAD`. Never block on it — just know what is going out.
3. **Flag, don't stop.** Andy decides; his "上线" is the go-ahead. Scan the range for the things that can hurt
   real accounts and say them in the report, one line each:
   - removed or renamed items/skins that players own (accounts keep the id, it just does nothing);
   - `package.json` changes — the script never runs `npm install`, so a new dependency must be installed
     by hand first, or the server crashes on start (this one is the exception: do it before deploying);
   - real-money payments, or a new secret / env var the server needs.
4. **Who's playing?** A deploy restarts the backend and drops everyone mid-match:
   `ssh irontide-vps "ss -tn state established '( sport = :7780 )' | tail -n +2 | wc -l"`. `0` = go. If people are
   playing, deploy anyway only when Andy said so in this very message; otherwise ask once.
5. **Deploy:** `ssh irontide-vps '/opt/games/sushigamelab/deploy-pvp.sh'`. Expect `pvp ⬆️ <old> → <new>`,
   `→ 重启 pvp 服务端`, `active`. Anything but `active` means the game is down — read
   `ssh irontide-vps 'sudo journalctl -u sushigamelab-pvp -n 40 --no-pager -o cat'` and tell Andy.
6. **Verify — a successful push is not a deploy:** live commit equals your HEAD; the live game.js hash equals
   `node game-source.js --served HEAD | shasum -a 256` (the working copy may hold other sessions' unsaved edits, so compare
   the committed file); `systemctl status sushigamelab-pvp` shows `active` after the deploy time.
7. **Report** the commit range, the flagged items from step 3, and the three checks, briefly.

`irontide-vps` is an SSH alias in `~/.ssh/config`. This repo is public, so the server's address and
username are deliberately **not** written here. If the alias is missing, stop and tell Andy — setting
it up is Job 4 in his server-move doc. Full runbook: `docs/DEPLOY.md` in the private sushigamelab repo (Parts 3–5).

## Architecture

- **One server process.** Logical isolation via `matchId` + `emitToMatch(matchId, event, data)`. Lobby = default room. Each private match = its own bubble (fixed the old "6v6 when a stranger joins" bug).
- **Bots are client-side**, simulated on the match HOST. Host spawns bots; guests receive them over the network. `pvpMatch.isHost` gates this.
- **Hits are client-authoritative** (`emitHit` → server applies). Bots always hit the player (no miss roll) EXCEPT auto-weapon burst shots now roll a hit chance.
- **Staging lobby** (`stagingLobbies[mode]`) is the live matchmaking path (`joinStagingLobby` → `lobbyStart`). The old `pvpQueues`/`pvpResult` path is orphaned — no client listener. **1v1 and the team modes (2v2 / 3v3 / 5v5 / 10v10) look for real players for up to 15 s** before filling with bots (`HUMAN_SEARCH_MODES`); the rest start as soon as everyone in the lobby is ready.
- **Lobby 13 is one shared room (`'hub'`)** — real players see each other there (#46). Its 37-character cast is **client-local**: never `spawnBots` / `botMove` it, or N players put N×37 bodies in the hub. ⚔️ DUEL challenges a real player there (`duelInvite` → `duelAnswer` → a no-bot 1v1 via `startLobbyMatch(…, { duel: true })`).
- **Changing room drops your bots** (`movePlayerToMatch`): the client re-sends `spawnBots` for every match, and `teardownMatchWorld()` sends `leaveMatch`. A real opponent who leaves an elim match ends it (`opponentLeft`, scoped to `currentRoom` — `playerLeft` only means "left the room you're in").
- **Several real players in one match (#48): the host runs it.** The host (first in the match lobby, `pvpMatch.hostId`) simulates the bots and decides rounds, timeouts, team kills and the end, sending them as `matchEvent`; guests play them out (`mpApplyRound`) instead of deciding (`mpGuest()` gates every decision point). Bot shots are relayed (`botShots`) and flown through each target's own hitbox test. Local deaths are told to the server (`iDied`), local bot kills go as `fatal` — client and server damage differ, so without that a death stays on one screen. Every such path is gated on `mpMatch()` (another real player in this match): single-player is untouched.
- **Teams are absolute on the wire, relative in the client.** `fromWire()` turns an incoming player's `team` into my side (`'ally'`) / theirs; `absTeam()` turns a local label back for anything sent (bots in `spawnBots`) and for spawn sides. Don't compare a received `team` with `pvpMatch.team` — it's already relative. FFA / KOTH / arcade with several real players are still decided per client.
- **Friends play in a room of their own** (`friend-rooms.js` on the server, `public/friends.js` on the page, `public/friends-door.js` for the buttons and the
  invitation on the first screen). `/pvp/?room=ABCD` (all four games) leads into it. A match of a room is a lobby match without search or vote
  (`startLobbyMatch(…, { room, duel: true })`, never ranked); `match.cfg.friends` says which play it is. There **the host decides everything**, free for all and the
  party modes too: it counts for all and sends `matchEvent` `solo`; in Hold the Farm it moves the dead and sends `farm` (how the wave stands) and `claw`.
  What a room can play stands in `PLAYS`, once on each side (`node tools/verify-friends.js` compares them). A restart of the server ends every room.
  Not in it: King of the Hill (99 bots, thirty times a second, to everybody) and Zombie Tower (floors, locks and drops exist only on one page).
- **Parkour** (`public/parkour*.js`, fetched as `mode_parkour`): a race over the rooftops, no guns. **The course is dealt from a number** (`parkour-stages.js`: a stage lies between two roofs, 42 m
  apart; five to eight different ones, then always the walls, then the finish), so the same number is the same course for everybody: alone it is your level, against people the host sends a new number every
  round. `parkour-map.js` builds what stands still once and the course anew each time (`PVP_PARKOUR.build`, about 20 ms), out of `parkour-things.js` (what you run on, bump into and what moves: each mover is a
  function of the race's clock), dressed by `parkour-kit.js` and `parkour-town.js`. `parkour.js` has the moves and the race, `parkour-look.js` what you see, `parkour-sounds.js`, `parkour-online.js` the rounds
  (`matchEvent` `pk`: each page times its own runner, the host says who had the round). People meet in a room (`race` in `PLAYS`), or because two run alone at the same time (`race-queue.js`: both have to say
  yes). `parkour-robot.js` runs any course in a few hundredths of a second with the game's own movement: it is the rival of whoever is alone, it proves a dealt course before people get it, and it is the check.
  **Yellow** means this way, **blue** run along it, **orange** slide under it, **red** it throws, strikes or carries you: nothing else there wears these colours. A new stage goes into `STAGES`; then
  `node tools/parkour-run.js <its id>` (what the robot does there), `node tools/parkour-run.js pick` (the first twenty levels anew), `node tools/verify-parkour.js` (seven seconds, no browser).
- Main render loop: `function loop()`. Single `renderer.render(scene, camera)` (the Kill Log theater intercepts this for 6-viewport rendering).

## Where things live

**`public/game.js` is gone.** What it was (some 32,300 lines) stands in 35 files of `public/game/`, none longer than 1,398 lines. The page still asks for `game.js`: the
server joins them in the order of `public/game/files.json` and sends them as ONE script, so everything works as before (a function may be used above the
file it stands in, all of them share the same names).

- New code goes into the file it belongs to. A new file: put it into `files.json`, at its place in the order.
- An error in the browser names a line of the joined script: `node game-source.js 12345` says which file and line that is.
- `node game-source.js` prints the whole script, `--served` what players download (without comments).
- Looking for something? `grep -n "name" public/game/*.js public/*.js`.

| file in `public/game/` | what is in it |
|---|---|
| `weapons.js` | every weapon, melee weapon and utility: names, numbers, words |
| `numbers.js` | damage over distance, what things cost, the list of modes, what a match remembers |
| `abilities.js` | walking and jumping in numbers, the abilities you can buy, how good the bots are, what you and the bots say |
| `map-paint.js` | what every map is built with: painted surfaces, light, walls, ladders, and one drawing for each colour |
| `air.js` | the ground, the sky, the weather and the sound of a place; the music |
| `gun-paint.js` | what guns are painted with, light and muzzle blasts, the shapes many guns share |
| `gun-skins.js` | a model is built when somebody needs it; skins, wraps and what earns them |
| `characters.js` | shields, character skins and faces; the last touches on a finished model |
| `bodies.js` | what goes over the wire about a wrap; the gun, the hair and the team colours of a body |
| `bullets.js` | bullets, rockets, their trails, and what a skin does to a shot |
| `aim.js` | the mouse, the camera, recoil, aim help |
| `input.js` | keys, the crosshair, emotes, how you look at yourself, jumping |
| `hands.js` | changing weapons, bringing one out, skins that are never still, the quick hit |
| `kill-replay.js` | what others hold, titles for a weapon, how you died and how it is shown again |
| `momentum.js` | gliding on when you land fast, ramps that throw you; and a slide, which only a jump ends: over edges, round crates, along walls |
| `shooting.js` | the same game at every frame rate; shooting; slams and dashes |
| `melee-moves.js` | the moves behind E: chains of hits, and what each kind of melee and gun ability does |
| `beams.js` | what flies or strikes at once: javelin, railgun, Volt Arc, Mosquito, paint |
| `strikes.js` | the bow, the swing of a melee weapon, medkit, hook, satchel, pearl |
| `reload-kit.js` | how a reload, a hand on a gun and a gun's moving parts work (the reloads themselves: reloads.js) |
| `model-skins.js` | skins with a model of their own, for guns, melee weapons and utilities |
| `hits.js` | what a hit looks, sounds and reads like; finishers, flying numbers, training dummies |
| `flight.js` | who sees whom; how bullets fly, bounce and strike |
| `fire-and-water.js` | the admin gunship, footsteps, baits, fire against water |
| `hud.js` | ammo, health, the small signs of a hit; watching others when you are out |
| `online.js` | what the server says and what it is told; several real players in one match |
| `grenades.js` | what is thrown and what stays lying: grenades, black holes, ice |
| `swings.js` | how each melee weapon is swung, looked at and used |
| `katana.js` | the katana: both hands on it, its two cuts, the guards it is thrown into by the shots it meets, and the sparks |
| `match.js` | a match from the countdown to the end; the message feed; every frame |
| `start.js` | choosing a loadout, the map vote, signing in, chat, challenges |
| `lobby-and-shop.js` | display settings, what the lobby offers, buying, chests, the admin panel |
| `touch.js` | the phone's stick and buttons, and where they are |

Beside them in `public/`, the parts with a file of their own: `mode-rules.js`, `party-modes.js` and `mode-*.js` (what each way to play does), `airdrop.js` (the crates of King of the Hill), `bot-*.js` and
`nightmare-ai.js` (bots), `core-maps.js`, `v5-maps.js` and the other `*-map*.js` (maps), `map-kit.js`, `theme-kit.js`, `decor-kit.js`, `tree-prop.js`, `rock-prop.js`, `grass-prop.js` (what maps are built with), `looks-*.js`,
`reloads.js`, `finishers.js` (skins, reloads, finishers), `sound*.js`, `shop*.js`, `lobby-*.js`, `i18n*.js`, `specks.js` (sparks, dust, splats), `blast.js` (what an explosion looks like; its pictures: `tools/make-blast.py`), `flame-effects.js` (fire; `tools/make-fire.py`), `arcs.js` (lightning, bands of light, pressed air), `neko.js` (four cat skins, for admins only, out of one box of parts: metal that mirrors a made-up room, feathers and parts that hang in the air, an exhaust with drawn smoke, a face of lamps; the smoke's pictures: `tools/make-curls.py`), `frame.js` (the main loop).


Five things to play for, each in files of its own that bring their own Chinese along (`I18N.add` at the top or the end of the file). The first comment of each says how it works:

| what | files | where the rest of the game asks it |
|---|---|---|
| three goals a day | `daily-goals.js` (the table, read by the server too), `daily.js` | `PVP_DAILY.kill / over / paint`; what a goal pays, and that it pays once: `/shop/daily` in `server.js` |
| airdrops in King of the Hill | `airdrop.js` | `PVP_AIRDROP.absorb` (armour), `bot._errand` (bots run there); only against bots |
| upgrades in Zombie Tower | `tower-perks.js` (what they do), `tower-perk-cards.js` (the cards) | `PERK_RULES` in `MODE_RULES.zombie`: `power, tempo, reloads, pace, softer, wards` |
| the Party Cup | `party-cup.js`, `party-cup-zh.js` | `match.cfg.cup`: `endMatch` and the match clock hand over to `PVP_CUP.gameOver` |
| playing with friends | `friend-rooms.js` (server), `friends-door.js`, `friends.js` | `?room=ABCD` on all four addresses; a match of a room is a lobby match like any other |

- **One name, one meaning.** Every script of the page shares one set of global names. Two files with a function of the same name load without a
  word, and the one that comes last wins (mines, C4 and fire bottles once did nothing at all because of that). `node tools/verify-names.js` looks for it.
- **The next map is built while nobody plays** (`buildSoon` in `map-loader.js`, called by `getReady` in `easy-start.js`): on the first screen and on the results, a few
  milliseconds at a time, so that PLAY goes straight in. A step that builds a map must not look at what is being played just then.
- **What a first match does not need is fetched later** (`public/packs.js`): `needPack(name)` for the packs named there, `needFiles([...])` for
  anything else. What stays in the page may name such a file's functions only where they run after it is here. `node tools/verify-packs.js`.
- Weapons: `WEAPONS[]` (primary+secondary), `MELEE_ITEMS[]`, `SUPPORT_ITEMS[]` in `game/weapons.js`; what they cost and which are archived in `game/numbers.js`.
- Maps: `map-list.js` (which there are, and their files), `buildXxxMap()` in `core-maps.js`, `v5-maps.js` and the like, `registerMap()` and `activateMap()` in `game/map-paint.js`.
- **The old maps** (`ARCHIVED_MAP_IDS`, 108 of them) are in `public/old-maps.js`, a pack of its own (`public/packs.js`). `needMap(id)` fetches it the first
  time somebody asks for one (story campaign, Battle Simulator, old replays, the admin's map builder), and `buildOldMap(id)` draws that one map.
  Anything new that wants an old map: `needMap(id).then(() => activateMap(id))`.
- **Map upgrades run lazily**: `_upgradeMap(name)` (first line of `activateMap`) does, once per map and in this order,
  `_depthMap` -> `_eggsMap` -> `_outskirtsMap`, then re-weathers the group. None of it runs at load (a map costs 50-500 ms).
  Anything that wants to inspect the finished layout headlessly must call `_upgradeMap(n)` first (`verify-boot --maps` does).
- Map depth (`_mdStructures` / `_mdVariety` / `_mdDecks`, block "MAP DEPTH"): buildings are joined-up boxes, stretched up
  as a whole by 1.0-1.55x (never shrunk; capped so steps stay under the 0.65 m auto-step; lows ceilings brought to >= 5.9 m;
  the building on the far side of the map gets the same factor); props that repeat 5+ times each get their own size /
  turn / shade; open maps get 2-6 raised decks (5-6 m) with stairs. Each pass is **validated and undone** if it loses a
  way up (>2% of cells 2 m+ reachable), loses ground (>3%), or exposes a spawn sightline: `_mdReach`, `_mdExposed`.
  Skipped: `MD_SKIP` (mechanic maps, labyrinth, titanic, carrier, flying_moai).
- **Big Harbor** (`big_harbor`, `buildBigHarborLayout`): 300 x 240, a 60 m sea channel between two quays, built for half the map
  and turned 180 degrees for the other. The sea is not floor: `MAP_VOID.big_harbor.rects` is the union of ground rects
  (`floorExistsAt` reads it), so the ship, the gangway ramps, the crane jib are colliders over water, and a step off a
  quay or pier is a fall (killY -6). Bots are held to ground they can stand on in the bot-movement code. It is in
  `EGG_SKIP` (so also `MD_SKIP`) because eggs and decks assume a rectangular floor. Kits (`_OS_KITS`) live above
  `initMapThemes` so layouts can use them at load. Its reachability is checked by flood-fill over `MAP_POIS`.
- Wall-less maps: `OUTSKIRTS` / `_outskirtsMap`, 30 of them -- everything outdoor; the
  indoor maps (warehouse, sewer, space, orbital_station, opera, supermarket, lockdown, studio, gravity_lab, labyrinth,
  titanic) and the mechanic maps keep their walls. Takes the perimeter wall out (and the trim the theme pass had already
  merged onto it), grows `MAP_BOUNDS` by 34 m of walkable ground, puts eight climbable landmarks (`_OS_KITS`: crane,
  tower, stack, frame, mesa, spire 36 m, skeleton 26 m) round it. `MAP_BOT_BOUNDS` keeps bots in the old arena.
  **The edge is a void** (`MAP_VOID`): `floorExistsAt()` is false past the ground, `getGroundEyeY` returns nothing there, you
  fall, and below `killY` (-45) `isPlayerFallenOff()` kills you ("YOU FELL"); the xz ring-out is only a far backstop. Bots
  are still killed at the floor's edge (`isBotOutOfBoundsXZ`). Surfaces above 14 m are not ground unless the collider has
  `.tall = true` (the outskirts mark theirs). Steps are 0.45 m (auto-step is 0.65). Bullets are no longer culled at 50 m.
  Headless reachability: flood-fill from the ground; every top in `userData.outskirts[].pois` must be reached.
- Melee ability sequences (`startMeleeSlam` / `updateMeleeSlam` / `poseMeleeSlam`, `startMeleeDash`, `startAutoLunge`, next to
  `startBatCrowdClear`): one at a time, each drives the body and the view-model pose from its own update, and `updateMeleeSwing`
  hands the pose over while one runs. The slam's damage and boom live in the landing branch of `updateMovement`
  (`slamState.type === 'slam'` -> `meleeSlamImpact`). Auto-swing buffs (`melee_revup`) are paced by `ability.autoMs` and move
  you by `ability.lunge` per swing; a weapon with neither keeps the old 15 ms retrigger. `playAbilitySwing` plays a weapon's own
  swing for abilities that had no animation.
- **Map gimmicks of the old maps** (`GIM[map]`, `old-map-dressing.js`): every map has one mechanic no other map has, and
  `LOOK[map]` (block "MAP LOOK") puts the place's props in. Both are built once from `_upgradeMap` -> `_gimMap(name)`, after the
  outskirts, on the finished layout (the layouts' `_bkBegin` wiped the original MAP_GIMMICKS, which is why the cards advertised
  jump pads and oil slicks that were not there). A builder is `(X) => {...}`: `X.free/spots/lane` find room (seeded, so every
  client gets the same map), `X.on((dt, actors, t) => ...)` runs per frame and sees the player and every living bot through
  one interface (`hurt/heal/push/lift/root/slow/boost/teleport`), `X.zone` adds to MAP_GIMMICKS lists (`avoid` = circles bots keep
  out of), `X.destructible` / `X.addCollider` for things shots can break or that come and go. It composes with the layout's own
  `MAP_MECH`. New hazard kill-feed text goes in `GIM_LABELS`; zh strings go in `public/i18n-words.js`. Anything that changes
  colliders must be deterministic (no `Math.random`) -- clients build their own copy. Headless: `scratchpad/gimsim.js`-style
  harnesses call `MAP_MECH[n].update(dt)`; `X.dbg(pts, live, poke)` says where an actor has to stand for it to do something.
- Shop/economy: `WEAPON_COSTS`, `BUNDLES` (`game/numbers.js`), `openShop()` (`shop.js`), chests and buying (`game/lobby-and-shop.js`).
- Bot AI: `updateBotAI(dt)` (`bot-brain.js`), `botTuning()` (`game/abilities.js`), `spawnGameBots()` / `makeBot()` (`bot-squad.js`).
- Killcam + Kill Log theater: `KILLCAM`, `killLog`, `THEATER`, `renderTheater()` (`game/kill-replay.js`).
- Sound: `playWeaponSound`, `playSoundEvent` (big dispatch), `playMuzzleBlast` (`sound.js`).

## Security constraints (user opted into these for a hobby project)

- `users.json` = **plaintext passwords**, MUST stay gitignored. Never commit it.
- `ADMIN_MASTER_PASS` is now an **env var** (was hardcoded `A6D7m1n` — that's compromised, public repo). Don't hardcode it again.
- `DATA_DIR` controls the `users.json` path. On the live server it points outside the checkout, so a deploy never touches accounts (the old Railway volume note no longer applies).
- Repo is **public** — admin unlock codes are visible in server.js (user accepts this).

## Working with Andy (work habits)

- **Commit + push after essentially every change.** Detailed commit messages, end with `Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>`. Push to `main` (PR #1 already merged). Report briefly after.
- **Bias to action.** He often answers tersely ("y", "k", "do it", "go") or dismisses question prompts. Make the reasonable call and keep building rather than over-asking. Ask only when genuinely blocked or a decision is irreversible.
- Requests arrive as a stream of small features; he frequently **playtests and reports bugs** in casual language ("the enemy walked through the wall", "shuriken doesn't work"). Treat those as real bug reports — investigate, don't hand-wave.
- **New weapons: don't bother verifying they work in a live preview — Andy playtests those himself.** For a new/modified weapon, item, or skin, just `node --check` the files and confirm parallel-array alignment (gotcha #2) + client/server table mirrors (gotcha #4), then commit. (Still verify *bug fixes* and non-weapon behavior changes when practical.)
- **Verify in proportion — Andy is on the $20 plan.** A small change must not turn into hours of
  testing. Default to the lightest check that fits (#28):

  | change | check |
  |---|---|
  | copy, colours, numbers, new weapons / skins | `node --check` + gotchas #2 / #4; no tests — Andy playtests |
  | bug fix / behaviour change | one targeted check (a quick probe or preview, seconds to a minute); no mutation testing, no full regression |
  | big UI / flow overhaul | tests + full regression + a real phone — once, before merging |

  Scratch test scripts stay out of the repo unless asked.
- Likes **balance**: P2W weapons should be *ridiculously expensive*, not cheap. Fragments/credits should require grind for top-tier items.
- Enjoys **humor + casual banter**; sometimes writes in Chinese/English mix. Match the energy but stay focused on shipping.
- He can't run `claude` CLI (not in PATH) and sets up Railway via dashboard manually — give click-by-click guidance, can't do dashboard steps for him.
- After big features, he may share AI-generated **comics** about the game for fun — react, don't over-engineer features off them unless asked.
