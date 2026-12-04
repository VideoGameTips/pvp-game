// 🎬 First-person animations off Andy's sheets: the AK-20's reload and inspect, the SG-8's shell-by-shell reload and inspect. Cosmetic only: no weapon stat is touched,
// the camera never moves, and every time below is a fraction of whatever the gun's own reload takes.
// Loaded AFTER game.js: it swaps these entries in its tables. Skins that bring a reload or an inspect of their own captured the old tracks when they were built, so they keep theirs.
//
// Pose channels (game.js _reloadPose): px py pz the gun (right, up, toward you) · rx ry rz its pitch (muzzle up), yaw (muzzle left), roll · hx hy hz hr the free hand · az the charging handle / pump.
(function () {
  'use strict';

  // ── AK-20 reload (sheet: 2.1 s) ── 0.15 reach · 0.35 empty magazine out · 0.70 new one in · 1.10 seated with a firm push · 1.40 bolt racked · 2.10 back to ready
  const s = t => t / 2.1;
  RELOAD_KEYS.ak20 = [
    K(s(0.15), { py: .050, rx: .30, rz: .22, hy: -.05, hz: .06 }),                       // the hand leaves the handguard for the magazine
    K(s(0.35), { py: .070, rx: .40, rz: .28, hy: -.11, hz: .11, hr: .55 }),              // grips it
    K(s(0.50), { py: .070, rx: .42, rz: .28, hx: -.08, hy: -.23, hz: .10, hr: .85 }),    // strips it down and away
    K(s(0.70), { py: .080, rx: .44, rz: .26, hx: .01, hy: -.20, hz: .09, hr: .45 }),     // the new one comes up
    K(s(0.95), { py: .078, rx: .46, rz: .26, hy: -.09, hz: .12, hr: .2 }),               // rocked in
    K(s(1.10), { py: .115, rx: .42, rz: .22, hy: -.01, hz: .12 }),                       // seated: a firm push that lifts the gun
    K(s(1.22), { py: .080, rx: .36, rz: .34, hx: -.01, hy: .095, hz: .12, hr: -.75 }),   // over the top to the charging handle
    K(s(1.33), { az: .036, py: .066, rx: .31, rz: .37, hy: .105, hz: .21, hr: -.75 }),   // hauled back
    K(s(1.40), { az: 0, py: .070, rx: .34, rz: .37, hy: .105, hz: .21, hr: -.75 }),      // let go: it slams home
    K(s(1.62), { py: .040, rx: .22, rz: .22, hy: .050, hz: .08, hr: -.2 }),
    K(s(1.92), { py: .008, rx: .05, rz: .05, hy: .006, hz: .012 }),                      // settling into ready
  ];
  RELOAD_PROPS.ak20 = [RP(s(0.40), 'mag'), RP(s(0.92), 'mag', 'arrive'), RP(s(1.35), 'case', null, 1, 'breech')];

  // ── AK-20 inspect (sheet: 3.2 s) ── 0.20 raise and turn a little · 0.60 left side · 1.20 tilt up to check the receiver · 1.70 round to the right side · 2.20 lower · 2.80 settle
  const a = t => t / 3.2;
  const akInspect = [
    K(a(0.20), { px: -.018, py: .028, pz: -.015, rx: .06, ry: .30, rz: .14, hy: .012, hz: .015 }),
    K(a(0.60), { px: -.075, py: .048, pz: -.040, rx: .08, ry: 1.02, rz: .16, hy: .020, hz: .045, hr: .25 }),   // the left side, held up
    K(a(0.92), { px: -.078, py: .052, pz: -.042, rx: .09, ry: 1.06, rz: .15, hy: .022, hz: .050, hr: .28 }),
    K(a(1.20), { px: -.040, py: .060, pz: -.030, rx: .56, ry: .42, rz: -.16, hy: .030, hz: .030, hr: -.15 }),  // tilted up: the top of the receiver
    K(a(1.70), { px: -.095, py: .085, pz: -.055, rx: .10, ry: 1.12, rz: -.68, hy: -.010, hz: .060, hr: -.45 }),  // rolled over: the other side, the magazine showing
    K(a(1.95), { px: -.092, py: .083, pz: -.053, rx: .10, ry: 1.08, rz: -.64, hy: -.006, hz: .058, hr: -.42 }),
    K(a(2.20), { px: -.040, py: .030, pz: -.022, rx: .12, ry: .48, rz: -.14, hy: .010, hz: .025 }),
    K(a(2.80), { px: -.004, py: .006, pz: -.003, rx: .015, ry: .05, rz: .015 }),
  ];

  // ── SG-8 reload ── start 0.20 s (tilts sideways and a little down) · 0.35 s a shell: the hand drops out of sight, comes back with a shell and thumbs it in, the gun jolts · finish 0.20 s
  // The sheet's full eight shells are 3.2 s; the proportions are used on the SG-8's own reload time, which is unchanged. One shell at a time, counted as it lands; firing breaks it off.
  SHELL_RELOAD.sg8 = {
    lead: .0625, tail: .0625, where: 'mag',
    leadKeys: [[.9, { py: -.012, rx: -.06, rz: .52, hy: -.08 }]],
    dip: { py: -.014, rx: -.07, rz: .54, hy: -.27, hz: .02, hr: .35 },                  // the hand is below the screen, fetching
    rise: { py: .006, pz: .012, rx: .015, rz: .57, hy: -.015, hz: .062, hr: -.2 },      // back with the shell, pushed home: the gun jolts
    tailKeys: [[.30, { az: .038, py: .004, rx: .02, rz: .30, hz: -.04, hy: -.04 }], [.62, { az: 0, py: .018, rx: .08, rz: .14, hz: .03 }], [.90, { py: .004, rx: .015, rz: .02 }]],
    tailProps: [[.45, 'shell', null, 1, 'breech']],
  };

  // ── SG-8 inspect (2.6 s) ── 0.25 up toward the middle · 0.60 rolled about 65° to the left side · 1.10 held to show the skin · 1.50 rolled the other way · 2.10 an upward flick
  const b = t => t / 2.6;
  const sgInspect = [
    K(b(0.25), { px: -.065, py: .048, pz: -.020, rx: .08, ry: .20, rz: .22, hy: .012 }),
    K(b(0.60), { px: -.078, py: .056, pz: -.040, rx: .08, ry: .72, rz: 1.13, hy: .024, hz: .028, hr: .35 }),
    K(b(1.10), { px: -.080, py: .060, pz: -.042, rx: .10, ry: .76, rz: 1.10, hy: .018, hz: .036, hr: .30 }),
    K(b(1.50), { px: -.058, py: .052, pz: -.032, rx: .08, ry: -.22, rz: -1.05, hy: -.018, hz: .020, hr: -.45 }),
    K(b(1.85), { px: -.054, py: .048, pz: -.030, rx: .08, ry: -.18, rz: -.98, hy: -.010, hz: .018, hr: -.40 }),
    K(b(2.10), { px: -.030, py: .112, pz: -.020, rx: .46, ry: .05, rz: -.20, hy: .050, hz: -.012 }),   // the flick
    K(b(2.35), { px: -.008, py: .012, pz: -.006, rx: -.03, rz: .04, hy: -.006 }),
  ];

  _inspectTrackCache.ak20 = akInspect;      // straight into the cache: inspectTrackFor would otherwise vary a track per gun, and these are exact
  _inspectTrackCache.sg8 = sgInspect;
  // game.js reads this: these inspects play at their own length, with both hands, and without the shared roll on top.
  window.SHEET_INSPECT = { ak20: 3200, sg8: 2600 };
})();
