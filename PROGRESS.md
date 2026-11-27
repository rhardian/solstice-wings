# Solstice Wings — v4 Top 1–10 Progress Tracker

**Bounty:** Make the best flight game (`best-flight-game-20261126-0057`)  
**Account:** `@rhardian` · **Repo:** `https://github.com/rhardian/solstice-wings`  
**Round 3 Cutoff:** `2026-11-27 19:57 WIB` (`12:57:00Z`) · **Final Cutoff:** `2026-11-28 07:57 WIB` (`00:57:00Z`)

## Submission & Rank History
| Version | Commit | Submission ID | Round | Rank | Field | Notes |
|---|---|---|---|---|---|---|
| v1 | `d21298ae` | `01a216e2-922f-723a-805d-168f65394554` | — | — | — | Initial complete 3D WebGL flight build |
| v2 | `6a6153a8` | `01a21761-5bef-7494-95c8-c01df450034f` | Round 1 | **#61** | 6,258 | Fixed Stage 1 Gate 4/5 clearance & continuous ring detection |
| v3 | `f11315ea` | `01a2182c-6466-737b-8be1-6220eb43a2d6` | Round 2 | **#30** | 13,681 | +31 ranks; 3D cockpit, 3 airframes, volumetric sky clouds, CVN-42 island |
| **v4** | *(committing now)* | *(submitting now)* | **Round 3** | **Target: Top 1–10** | — | Cinema VFX/PBR overhaul, 6 sorties, thermal physics, moving-map MFD & terrain radar |

---

## v4 Upgrade Checklist

### Phase 1 — Kit Sync & Audit
- [x] Update competition kit tarball from Level 53 → **Level 58** (`best-flight-game-20261126-0057-kit`)
- [x] Verify `vendor/makefun-game.ts` SHA-256 matches kit byte-for-byte
- [x] Visual pixel audit of all 4 v3 screenshots & identify every defect holding back Top 1–5

### Phase 2 — VFX, Terrain, Water, Sky & Landmarks Overhaul
- [x] `game/src/effects.js` — Replaced ALL blocky `DodecahedronGeometry` smoke/sparks with feathered radial-gradient `THREE.Sprite` particles + curved tapered alpha-fading vapor ribbons + taut carrier arresting V-cable + parachute shroud lines
- [x] `game/src/terrain.js` — Upgraded `256×256` mesh + isotropic detail albedo & bump textures + coastal paved road corridor
- [x] `game/src/skyShader.js` — Sculpted multi-lobe cumulus cloud banks, backlit GLSL clouds, storm lightning shimmer & angled rain streaks
- [x] `game/src/waterShader.js` — Distance-antialiased multi-octave Gerstner ripples, coastal turquoise reefs & sunlit sparkle ribbon
- [x] `game/src/landmarks.js` — Cleared tree-free Runway Protection Zone (fixed Shot 2 threshold trees!), 3-tier color-varied instanced pine forests, steel-bumped CVN-42 deck + JBDs + IFLOLS meatball + bridge mullions + 2 escort jets + tow tractor cab + harbor pier, sailboats & Caldera volcanic steam plume

### Phase 3 — Aircraft PBR, Flown-Looking 3D Cockpit & Aviation HUD
- [x] `game/src/aircraftModel.js` — Paired riveted panel-seam bump map, flush-hinged flaps/ailerons, wing-root fillets, retractable arresting tailhook & nose taxi headlight
- [x] `game/src/cockpitInterior.js` — Matte bumped glareshield, sleek canopy frame + live 3-light AoA indexer pod, glass reflection sheen on 4 machined 3D dials, live moving-map runway MFD & physical switches
- [x] `game/src/hudCanvas.js` — Pre-sampled terrain coastline Tactical Nav Radar, relative wind-direction arrow, dual-axis ILS GS + LOC diamonds & volcanic thermal lift cue

### Phase 4 — 6 Sorties, Thermal Physics & Hero Framing
- [x] `game/src/config.js`, `aerodynamics.js`, `missions.js`, `uiOverlay.js`, `main.js`, `styles.css` — Expanded to **6 distinct sorties** (*Caldera Ring Run*, *Alpine Storm Relief*, *Dawn Patrol Intercept*, *Volcanic Thermal Climb*, *Bingo Flameout Glide*, *Archipelago Free Flight*) + real Caldera volcanic thermal updraft lift physics + alpine glacier camp tents & billowing flare signal smoke
- [x] `game/src/shotDirector.js` — Refined all 4 hero compositions (Shot 1 crisp wingtip-to-ring clearance; Shot 2 tree-free RWY 09 PAPI final + full MFD; Shot 3 storm rain + Albatross C-12 + camp flare & crate; Shot 4 gleaming CVN-42 trap with soft tire smoke, sparks & taut arresting cable)

### Phase 5 — Verification, Contact Sheet Audit & Playtest
- [x] Syntax-checked all `game/src/*.js` (`ALL_JS_SYNTAX_OK`) & verified 6-sortie UI/spawn clearances (`cards: 6`, `pills: 3`, `fitsViewport: true`, `launched: true`)
- [x] Captured all 4 real-Chrome screenshots (`1280×800`, 128–164 KiB, `ERRORS COUNT: 0`, `EXTERNAL REQUESTS COUNT: 0`)
- [x] Visually verified all 4 full-res screenshots AND exact `768×480` + 3-up `dossier-view/v1` contact sheet
- [x] Verified dual-run byte-for-byte determinism of `node main.ts` (`DOSSIER_DETERMINISTIC=True`)

### Phase 6 — Push, Bundle, Check & Submit v4 (Round 3)
- [ ] Fix cosmetic GitHub About description (`$500 in USDC.`) cleanly via Node
- [ ] Commit & push v4 to `https://github.com/rhardian/solstice-wings`
- [ ] Bundle Antigravity transcript with Level 58 kit (`makefun bundle`) & pass `makefun check` with **0 failed**
- [ ] Submit v4 via `makefun submit` & verify `finished`, `error: null`, `flags: []` before `19:57 WIB`
