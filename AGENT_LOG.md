# World3D Agent Log

This file is a chronological, evidence-based record of the repository's development. Historical entries below were reconstructed from the Git commit history available on 16 December 2026. They describe repository changes, not verified identities of the people or automated agents that performed them.

## Historical reconstruction

### 2026-11-13 — Initial 3D world prototype

- The earliest available history contains the `WORLD 0.1 playable voxel exploration` prototype.
- Subsequent commits describe a transition from a small empty 300 km² plane toward a broader world structure, terrain and early civilization/world-simulation experiments.
- This is the earliest phase visible in the available Git history. The commit metadata alone does not establish who actually authored or executed each change.

### 2026-11-13 to 2026-11-14 — World and map experiments

- The history records experiments with procedural terrain, a globe, terrestrial-map presentation and MapLibre-related work.
- A later commit explicitly records removing the procedural globe and returning to a terrestrial map.
- These commits document exploratory directions; they do not prove that a complete planet model survived into the current application.

### 2026-11-15 — Editor rebuild and application restoration

- A large sequence of commits rebuilt and refined a 3D editor experience, including object transforms, materials, imported assets, fonts, translations and desktop-interface experiments.
- The history also records a native Python/Qt desktop-app direction.
- Later commits on the same date explicitly restore the original browser application, JavaScript editor, documentation and locale resources.
- These editor experiments are historical repository phases, not the current civilization simulation architecture.

### 2026-11-16 to 2026-11-20 — Earlier civilization prototype and removal phase

- The history records an earlier civilization simulation implementation, browser dashboard, Worker controls, persistence work, deterministic simulation tests and related features.
- Work in this phase included family, demographic, culture and historical-simulation behavior, as well as browser storage and test coverage.
- On 20 November, a sequence of commits explicitly removed the earlier `civilization/` implementation, related application files and the then-existing workflow. Other experimental desktop/editor assets were also removed.
- The removal is part of the repository history and should not be confused with the current simulation's present file layout.

### 2026-11-22 — Current deterministic simulation core

- Commit `d045e41` — **Add deterministic civilization simulation core** — marks the start of the current core-engine phase in the available history.
- The project moved toward a deterministic, browser-based historical simulation rather than a 3D editor or mission-based game.
- Commit messages and the current source tree show a modular engine, tests and a browser-facing application.

### 2026-11-23 to 2026-11-25 — Health, culture and family systems

- The history records an epidemic/outbreak lifecycle, disease-state handling and snapshot migrations.
- Emergent culture, cultural/religious affiliation changes, family guardianship and kinship rules were added and tested.
- These systems are declared at basic or limited scope in the current engine; they should not be presented as complete social-science models.

### 2026-11-26 to 2026-11-28 — Law, succession, migration and trade

- Commits record council-enacted inheritance and succession rules, family/settlement migration and deterministic trade between settlements.
- Justice-related commits explicitly distinguish implemented areas from unimplemented domains.
- Test stabilization and save-schema migration work accompanied these changes.

### 2026-11-29 — Worker runtime, persistence and geopolitics

- The history records a deterministic simulation clock, IndexedDB checkpoints, an exclusive world lease and a dedicated simulation Worker.
- A manual browser persistence smoke-test page and automated tests for checkpointing and offline recovery were added.
- Diplomacy, warfare, treaties, territorial control and cultural diffusion were integrated into the simulation and represented in the dashboard.
- Trade and geopolitical systems were tested and their declared capabilities refined.

### 2026-11-30 to 2026-12-03 — Justice, institutions and social systems

- Basic criminal justice and civil contracts/arbitration were integrated and connected to the annual simulation.
- The interface gained basic justice indicators and contract/dispute statistics.
- Council elections, succession, treaty expiry and territorial/geopolitical invariants received implementation and regression-test work.
- These features remain explicitly basic or partial where indicated by the engine's capability declarations.

### 2026-12-04 to 2026-12-15 — Persistence, clock and recovery hardening

- The commit history shows repeated hardening of checkpoint ownership, lease expiry/renewal, timestamp validation, elapsed-time overflow handling and offline catch-up safety.
- Calendar conversion for distant dates was optimized.
- Worker recovery was hardened so an invalid recovery interval does not replace an already loaded world.
- Latest historical code commit reviewed for this reconstruction: `653e144` — **Test invalid worker recovery preserves loaded world** (15 December 2026).

### Historical attribution note

- The commit records reviewed identify the GitHub account as `JonaDev2026` and the Git author/committer label as `xvb-lab`.
- Git author and committer fields are metadata; they do **not** establish which person, coding agent, automation, machine or client actually produced a commit.
- The historical log therefore attributes changes to repository commits and dates, not to a presumed agent identity.
- This reconstruction is based on the commit messages and available repository history. Commit messages are useful evidence of intent, but do not by themselves prove that a feature works. Current implementation and test status must be checked independently.

## Agent execution log

### 2026-12-16 — Documentation baseline created

**Objective**
- Add the requested English project overview and a durable agent-development journal.

**Work performed**
- Reviewed the current repository root and confirmed that neither `README.md` nor `AGENT_LOG.md` existed on `main` before this documentation change.
- Reviewed the current package manifest, browser entry page, simulation engine, clock, Worker and IndexedDB storage modules.
- Reviewed the available paginated Git commit history and reconstructed the historical phases above.
- Created `README.md` with the project vision, current code-level scope, architecture, local run instructions, test command, persistence model, limitations and roadmap.
- Created this `AGENT_LOG.md` with a separate historical reconstruction and a dated record of the documentation work.

**Files changed**
- `README.md` — added.
- `AGENT_LOG.md` — added.

**Verification**
- Repository contents and source files were fetched successfully from `JonaDev2026/world3d`, branch `main`.
- No automated tests were run as part of this documentation-only change.
- No browser verification was performed as part of this documentation-only change.
- The README deliberately distinguishes current code-level capabilities from planned planet generation, advanced technology, autonomous learning agents and the future multi-tab interface.

**Git**
- README commit: `9655974` — Add project README and current implementation guide.
- The agent log is being created in the following documentation commit.

**Outstanding work**
- Execute `npm test` in an environment with the repository available.
- Perform real-browser checks for Worker startup, IndexedDB persistence, offline catch-up and multi-tab lease behavior.
- Continue the planned procedural planet, evolving geographic map, deeper technology/research systems, local agent intelligence and professional multi-tab dashboard.
- Update this log after every meaningful implementation or verification run, recording actual outcomes rather than intended work.


### 2026-12-16 — Dashboard navigation, accessible map controls and system themes

**Objective**
- Begin the requested professional front-end revision of `index.html` without presenting planned planetary geography as an existing feature.

**Work performed**
- Reworked the application header into a clearer World3D identity and observation-dashboard title.
- Added section navigation for Overview, Map, Settlements, Diplomacy, Chronology and Model, reusing existing simulation panels rather than inventing unsupported data.
- Added interactive zoom, reset and pointer-drag controls to the existing settlement-coordinate map.
- Clarified in the map caption that the current map is a relative settlement view and that physical planetary geography is still under development.
- Added a responsive visual layer with a complete system-preference Light palette and refined Dark palette, focus states, reduced-motion handling and mobile navigation.

**Files changed**
- `index.html`
- `styles.css`
- `app.js`

**Verification**
- Reviewed the current source and existing rendering/data flow before editing.
- Confirmed the repository's official test command is `npm test`.
- Automated tests and real-browser checks were not run in this execution environment; the new navigation, pointer interactions and theme rendering therefore remain unverified at runtime.
- The map still visualizes only the real settlement coordinates and currently modeled trade/conflict overlays. No fictional continents, terrain or biome data were added.

**Git**
- Changes committed directly to `main` in the following sequence: `58c19a0` (HTML structure), `537fab8` (responsive themes and styling), `40a91ff` (navigation and map interactions), and `db2ba50` (main-grid navigation wiring). `5fec2b0` records this work in the agent log.

**Outstanding work**
- Run the full test suite and browser checks at desktop/mobile sizes under both system color schemes.
- Validate pointer/touch map interactions and ensure map labels remain legible at all zoom levels.
- Continue toward deterministic physical geography only when it is implemented in the simulation model and can be represented from actual world data.


### 2026-12-16 — First planetary astronomy implementation

**Objective**
- Turn the expanded planetary-science direction into a concrete, testable code foundation without pretending that the repository already contains a complete planetary, climate or life simulator.

**Work performed**
- Added `simulation/astronomy.mjs` with an approximate Solar System reference catalogue (Mercury through Neptune and Pluto), a numerical Kepler-equation solver for bound elliptical orbits, orbital distance from a caller-supplied mean anomaly, inverse-square stellar irradiance and an idealized effective radiating-temperature calculation.
- Kept the orbital phase explicit. The module does not invent a shared epoch or claim to be a precision ephemeris.
- Documented units, assumptions, evidence classes, validation requirements and unimplemented research layers in `docs/SCIENTIFIC_MODEL.md`.
- Updated `README.md` to distinguish the new isolated astronomy foundation from the still-unimplemented coupled planetary, climate, prebiotic chemistry and biological systems.
- Added `simulation/tests/astronomy.test.mjs` covering catalogue integrity, Kepler equation residuals, circular and elliptical orbit limits, inverse-square irradiance, radiative-temperature behavior and invalid inputs.
- A preliminary landscape search found at least one existing related planetary-life sandbox, [Habitat Sim](https://github.com/matt-bat/habitat-sim). World3D must not claim that planetary habitability and evolution sandboxes are unprecedented. Its intended differentiator is the eventual reproducible coupling of star/system dynamics, planetary environments, biospheres and civilizations across multiple worlds, with causal histories and scenario branching. That differentiator is a direction, not a completed capability.

**Files changed**
- `simulation/astronomy.mjs` — added.
- `simulation/tests/astronomy.test.mjs` — added.
- `docs/SCIENTIFIC_MODEL.md` — added.
- `README.md` — updated.

**Verification**
- Reviewed the module, assumptions, data provenance and added test cases.
- `npm test` was **not run** in this execution. The new tests are committed but their execution result is unknown.
- No browser integration or UI integration was performed.
- The astronomy module is currently isolated and is not yet connected to the existing civilization engine.
- The orbital catalogue uses approximate mean heliocentric distances as semimajor-axis approximations and reference eccentricities/periods from NASA/NSSDC. It is not a high-precision ephemeris.
- Effective radiating temperature is a simplified blackbody estimate, not a surface-temperature or habitability prediction.

**Git**
- `124ff6d` — Add deterministic Kepler orbit and stellar forcing foundation.
- `889f046` — Test Kepler orbits and planetary stellar forcing.
- `c376906` — Normalize true anomaly to a positive angular range.
- `3ee478d` — Document planetary and life-science model foundations.
- `4615319` — Document astronomy foundation and expanded scientific roadmap.

**Outstanding work**
- Run the full `npm test` suite in a Node.js checkout and correct any failures before further integration.
- Add independent numerical cross-checks against trusted orbital reference calculations.
- Design and test the shared planetary-system state and data contracts before coupling astronomy to climate, geography or civilization.
- Add real Solar System ephemeris/epoch handling only from an authoritative source; do not infer synchronized phases from the simplified catalogue.
- Continue with one validated vertical slice at a time: planetary energy balance, then environmental state, then ecological hypotheses, then civilization coupling.


### 2026-12-16 — First interactive Solar System observatory map

**Objective**
- Begin the shift from the settlement-only map toward the requested public Solar System observatory, while keeping illustrative geometry distinct from real-time astronomical positions.

**Work performed**
- Added `simulation/solar-observatory.mjs`, reusing the existing approximate NASA/NSSDC-derived reference catalogue and exposing selectable Sun/planet/dwarf-planet details.
- Added a dark-space heliocentric diagram with orbit ellipses, selectable body markers, logarithmic radial spacing and zoom controls. The map is responsive and remains available independently of the older civilization simulation's IndexedDB startup.
- Updated the main page identity and added a dedicated Solar System panel ahead of the legacy civilization dashboard.
- Added focused tests for the observatory catalogue, body lookup and SVG map fragment.
- Updated the README and scientific model to state that the current map is schematic and not a synchronized ephemeris.
- Reviewed NASA/JPL Horizons API documentation. The API provides vector ephemerides but NASA's API usage policy says the APIs must not be embedded directly in websites; the planned Pages implementation therefore needs externally generated, versioned snapshots rather than direct browser requests.

**Files changed**
- `index.html`
- `styles.css`
- `app.js`
- `simulation/solar-observatory.mjs` — added.
- `simulation/tests/solar-observatory.test.mjs` — added.
- `README.md`
- `docs/SCIENTIFIC_MODEL.md`

**Verification**
- Static source review confirms the new panel is independent of the legacy civilization simulation startup and the map uses the shared orbital reference catalogue.
- Added four Node test cases, but `npm test` has **not** been executed in this environment.
- No real-browser rendering, keyboard, touch, theme or responsive checks have been performed.
- No live ephemeris data is connected. Planet markers are deliberately illustrative and are not current positions.
- No workflow, repository settings, external service, secret or permission was changed.

**Outstanding work**
- Execute `npm test` and perform real browser checks at desktop/mobile sizes in Dark and Light themes.
- Verify visual map selection and zoom behavior, including keyboard accessibility.
- Implement a synchronized JPL Horizons snapshot pipeline only through a permitted server-side or scheduled process; never call the Horizons API directly from the public browser.
- Add parent-relative ephemerides and pages for major moons after the planetary snapshot format is validated.
- Replace the schematic marker positions only when a complete, time-stamped, frame-consistent ephemeris dataset is available.


## 2026-12-16 — Browser maintenance controls

- Added a maintenance panel with a versioned application reload, cleanup of this site's Cache Storage/service-worker registrations, interface reset, and an explicitly confirmed civilization-checkpoint reset.
- Routine refresh and cache cleanup do not delete IndexedDB. Destructive reset is limited to the local `world3d-civilization` database, requires this tab's exclusive lease, refuses to proceed during a save, and reports blocked deletion rather than claiming success.
- Astronomical data and published repository history are outside the reset path.
- Static source checks passed for all four controls, versioned asset loading, cache cleanup scope, lease protection, explicit reset confirmation and save-in-progress protection. A local clone and runtime test attempt was blocked because this environment could not resolve `github.com`; therefore `node --check`, browser interaction tests and the full `npm test` suite remain unverified. Runtime behavior is not yet certified.


### 2026-12-17 — Scientific overview page and ephemeris-status clarification

**Objective**
- Publish a concise research-style scientific overview and ensure the dashboard does not imply that real-time ephemerides are already being supplied.

**Work performed**
- Added `science.html`, a responsive scientific project note covering research questions, the implemented Keplerian/stellar-forcing foundation, Earth and civilization scope, evidence classes, reproducibility, validation gaps and authoritative source resources.
- Linked the page from the dashboard and README.
- Replaced the ambiguous dashboard status “real ephemerides in integration” with an explicit statement that displayed positions are schematic and no live ephemeris feed is active.
- Updated the brand caption to identify the Solar System observatory rather than presenting the legacy civilization subsystem as the whole product.

**Files changed**
- `science.html` — added.
- `index.html` — navigation and honest ephemeris status.
- `README.md` — scientific overview link.
- `AGENT_LOG.md` — this entry.

**Verification**
- Fetched the current `main` versions of the dashboard, stylesheet, astronomy module, astronomy tests, README and scientific model specification before editing.
- Reviewed the existing CSS: authored text declarations inspected in the retrieved stylesheet are at least 14 CSS px; Solar System SVG labels are explicitly styled at 14 CSS px. No browser/device emulation was available in this run.
- Existing astronomy test cases were inspected but not executed. Node.js test execution and real-browser checks remain unverified.
- The new page uses the existing theme tokens and system `prefers-color-scheme` stylesheet. Its article-specific text is at least 14 CSS px.
- No ephemeris dataset was fetched or fabricated. The diagram remains explicitly schematic.

**Git**
- Scientific overview page, dashboard clarification and README link were committed to `main` in the sequence reported by the repository after each write. No workflow or repository setting was changed.

**Limitations and next steps**
- Execute the complete `npm test` suite in a Node.js checkout.
- Verify desktop/mobile rendering and both color schemes in a real browser, including SVG label legibility.
- Implement a versioned, synchronized Horizons snapshot pipeline only through an authorized non-browser process; until then do not display live coordinates.
- Continue the coupled physical model only after establishing frame/epoch contracts and independent numerical validation.


### 2026-12-18 — Repository review and README formatting repair

**Objective**
- Reconstruct the current Solar System observatory state from `main`, check the accessibility baseline and correct a documentation defect without changing scientific data or application behavior.

**Work performed**
- Confirmed that the only matching branch is `main` and reviewed the latest commit history, including the 17 December scientific overview and ephemeris-status commits.
- Re-read the current dashboard, astronomy module, observatory renderer, astronomy tests, scientific model specification, stylesheet, README and prior agent log.
- Confirmed from the current source that the astronomy implementation remains a caller-phased Keplerian two-body approximation and that the diagram still uses fixed illustrative phases. No synchronized ephemeris dataset or live feed is present.
- Inspected all authored `font-size` declarations in the fetched `styles.css`: the smallest explicit CSS pixel declaration is 14px; no smaller px/pt declarations were found. The Solar System SVG label rules remain 14px. This is a source inspection only, not a rendered accessibility test.
- Repaired literal escaped newline sequences in `README.md` that had collapsed several Markdown sections and tables onto malformed lines. Clarified that GitHub Pages is static hosting and that no always-on server or automated ephemeris publication pipeline is implemented.

**Files changed**
- `README.md` — repaired Markdown line breaks and clarified static-hosting limits.

**Verification**
- GitHub repository reads and the README update completed successfully on `main`.
- CSS font-size source scan: no explicit px/pt values below 14px found.
- `npm test` was not run: this execution had repository API access but no checked-out working tree/Node test runtime. No test result is claimed.
- No real browser, mobile viewport, keyboard, reduced-motion or Light/Dark runtime verification was available.
- No code, dataset, workflow, repository setting, service or credential was changed.

**Git**
- `7cefeb3` — Repair README formatting and clarify static hosting limits.
- Push is implicit in the successful direct `main` contents commit; no separate local Git push was performed.

**Limitations and next steps**
- Run the full Node test suite from a real checkout and test the dashboard and research page in desktop/mobile browsers under both system color schemes.
- Fix any further Markdown or scientific documentation drift discovered during a full local review.
- Design and validate a versioned JPL Horizons snapshot contract before publishing coordinates; until a coherent snapshot exists, keep all displayed orbital phases explicitly schematic.
- Extend the body catalogue to major moons only alongside parent-relative orbital metadata and a documented reference frame/epoch strategy.


## 2026-12-18 — First interactive settlement-terrain view

**Objective**
- Replace the settlement-map experience's points-only presentation with a more immersive local-terrain view without presenting invented geography as observed data.

**Work performed**
- Added an isometric canvas terrain view for the selected settlement, with deterministic terrain variation, relief shading, a river corridor, vegetation, roads and a settlement building cluster.
- Added settlement selection and quarter-turn rotation controls. The existing strategic settlement/route/conflict map remains available above it.
- Explicitly labelled the new terrain as procedural and not georeferenced. It is illustrative simulation scaffolding, not measured geographic data.
- The view is seeded from the settlement identity and world seed when available, so it remains stable across redraws.

**Files changed**
- `index.html` — added the settlement-terrain explorer and legend.
- `app.js` — connected terrain rendering to simulation updates.
- `styles.css` — added responsive terrain-view styling.
- `simulation/settlement-terrain.mjs` — added deterministic terrain generation, isometric rendering, settlement selection and rotation.

**Verification and limitations**
- Files were committed sequentially to `main` through the GitHub contents API.
- No local checkout, Node runtime or browser renderer was available in this execution; automated tests and visual browser checks were not run.
- This is an interactive isometric 2D canvas rendering, not a WebGL 3D engine. It does not yet include authoritative DEM/topographic, hydrographic, land-cover or building-footprint datasets.
- The Solar System view remains the existing schematic SVG diagram; no real-time ephemeris or 3D planetary rendering is claimed.

**Next steps**
- Add a WebGL renderer with orbit camera, terrain mesh, lighting and level-of-detail while preserving the accessible 2D fallback.
- Define geospatial coordinates and a versioned geographic-data contract before loading real elevation, water, biomes and settlement footprints.
- Connect buildings, roads, vegetation, animals and environmental changes to actual simulation entities rather than the current illustrative layer.


### 2026-12-19 — Observatory baseline audit and test-environment check

**Objective**
- Re-establish the repository state from `main` and identify the next verified engineering step under the Solar System observatory directive.

**Work performed**
- Confirmed that `main` is the only matching branch returned by the repository branch search.
- Reviewed the latest ten available commits. The current head before this entry was `f925019` (18 December 2026), following the settlement-terrain implementation and its documentation.
- Re-read the current package manifest, dashboard, stylesheet, Solar System renderer, astronomy model and tests, scientific overview, model specification, README and agent log.
- Confirmed that the astronomy engine still requires a caller-supplied mean anomaly and uses approximate two-body Keplerian elements. The SVG observatory still uses fixed illustrative phases; it is not an epoch-synchronized ephemeris display.
- Confirmed that the interface stylesheet contains a system `prefers-color-scheme: light` palette and reduced-motion rules. All explicit CSS pixel/point font-size declarations found by source scan are at least 14px, and the current SVG label rules specify 14px. This source-level check does not establish rendered physical size after SVG scaling or browser zoom.
- Confirmed that the settlement-terrain canvas remains explicitly procedural and not georeferenced, as recorded in the previous entry.

**Verification**
- GitHub repository reads and branch/commit-history queries succeeded.
- Attempted to obtain a shallow checkout of `main` to run the declared `npm test` suite. The environment could not resolve `github.com` (DNS/network failure), so checkout failed before any test command could execute.
- Consequently, no Node test result, browser rendering result, mobile viewport result, runtime theme result or deployment result is claimed.
- No repository source or application behavior was changed in this audit.

**Git**
- Previous head reviewed: `f92501994a4d236baaecc2a1291265ee7bfb19f6`.
- This entry is the only file change in the present commit.

**Limitations and next steps**
- Run `npm test` from a working checkout when repository access and Node.js are available.
- Perform real browser checks at desktop and mobile dimensions, under both system themes, including keyboard focus and SVG/canvas label legibility.
- The highest-value astronomy increment remains a validated, versioned, common-epoch ephemeris snapshot contract and tests; do not replace illustrative phases with guessed coordinates.
- Keep the Solar System and settlement maps labelled as schematic/procedural until their data and rendering pipelines are genuinely grounded.


### 2026-12-20 — Initial synchronized ephemeris snapshot contract

**Objective**
- Establish a strict, testable data boundary for future real Solar System state vectors without fabricating coordinates or changing the schematic observatory.

**Work performed**
- Reconfirmed the repository is public, the default branch is `main`, and the branch head before this work was `cf3023608c608d2d1b170121e41d3ac758100e20`.
- Re-read the current astronomy module and its tests, package manifest, README, scientific model specification and the latest agent-log entry.
- Added a schema-versioned validator for JPL Horizons vector snapshots. It requires a single Sun-centred (`500@10`) ICRF/equatorial frame, TDB epoch, positions in km, velocities in km/s, recorded query provenance and generation time.
- Added checks for finite three-dimensional vectors, unique body identifiers, required-body completeness and approximate consistency between Julian Date TDB and the UTC timestamp (0.002-day guard tolerance).
- The module is validation-only: it does not fetch Horizons, publish a dataset, calculate positions or alter the existing schematic UI.
- Added regression tests and documented the contract and its current omissions.

**Files changed**
- `simulation/ephemeris-snapshot.mjs` — new validation boundary.
- `simulation/tests/ephemeris-snapshot.test.mjs` — new contract tests.
- `docs/SCIENTIFIC_MODEL.md` — contract, frame and limitations documented.
- `README.md` — architecture and test coverage updated.

**Verification**
- Ran the new test file with Node.js v22.16.0 in an isolated temporary working directory: 4 tests passed, 0 failed.
- The test fixtures are synthetic contract fixtures, not real ephemeris coordinates.
- The full `npm test` suite was not run because no complete repository checkout was available in the runtime.
- No real browser, live Horizons request, data accuracy comparison or GitHub Pages deployment check was performed.

**Git**
- `ea6fe2f` — Add strict Horizons snapshot validation boundary.
- `24f67cd` — Test synchronized ephemeris snapshot contract.
- `28c8dc7` — Validate UTC and TDB epoch consistency.
- `3ff1047` — Cover epoch consistency in snapshot tests.
- Documentation updates are being committed separately after the source/test commits.

**Limitations and next steps**
- Reconcile the schema with an actual, saved Horizons response and document exact query parameters, Horizons target IDs, source version, retrieval conditions, accuracy/uncertainty fields and applicable usage terms.
- Add integrity metadata and a snapshot file only after real source data has been retrieved and validated; do not generate placeholder vectors.
- Add parent-relative moon support through an explicit schema version/frames design.
- Integrate snapshot loading into the UI only after a real dataset and fallback behavior exist.
- Run the full repository test suite and browser checks from a complete checkout.

### 2026-12-21 — Ephemeris snapshot contract regression check

**Objective**
- Independently verify the newly added common-epoch snapshot validator and its regression tests before extending the astronomy data pipeline.

**Work performed**
- Re-read the current main versions of the snapshot validator and its test file.
- Reconstructed the exact two files in an isolated temporary directory using the retrieved repository contents.
- Checked the UTC-to-Julian-Date calculation for the test epoch (2026-12-20T00:00:00Z); the fixture's JD value of 2461394.5 is consistent with that UTC date within the documented TDB–UTC guard tolerance.
- Executed the four snapshot contract tests with Node.js v22.16.0.

**Verification**
- node --test simulation/tests/ephemeris-snapshot.test.mjs: 4 passed, 0 failed.
- Covered acceptance/freezing, schema/source/frame/unit rejection, required-body completeness, duplicate IDs, malformed vectors, missing provenance and mismatched epochs.
- This was a targeted isolated test run against the exact retrieved module and test contents. The full repository checkout was not available, so npm test and the rest of the test suite were not run.
- No live Horizons request, real ephemeris data validation, browser test or GitHub Pages deployment test was performed.

**Git**
- No application or scientific-model source changes were needed.
- This entry records the verification only.

**Limitations and next steps**
- The validator remains a contract boundary, not a data acquisition or ephemeris computation pipeline.
- Obtain and archive a real, reproducible Horizons response with exact target/query parameters, time scale, reference plane, frame, units and provenance before integrating any vectors into the UI.
- Add integrity checks and production metadata, then extend the schema deliberately for planet-centred moon states.
- Run the full repository suite and desktop/mobile browser checks from a complete checkout.
### 2026-12-21 — README architecture table repair

**Objective**
- Correct a Markdown formatting defect introduced while documenting the ephemeris snapshot module.

**Work performed**
- Re-inspected the architecture table in README.md and found a literal escaped newline joining the astronomy and ephemeris module rows.
- Replaced the escaped sequence with a real Markdown line break; no implementation or scientific claims were changed.

**Verification**
- Re-fetched README.md after the commit and confirmed the two modules occupy separate table rows.
- This was a source-level Markdown check; no rendered-site/browser check was available.

**Git**
- 255cb42 — Repair ephemeris architecture table formatting.
### 2026-12-22 — Observatory repository re-audit and execution-environment check

**Objective**
- Reconstruct the current main state from repository contents and identify a safe next step for the Solar System observatory.

**Work performed**
- Confirmed main at 5df8989d2ab2a27ba028053577d727fe390476aa (21 December 2026, 09:54:53 UTC); reviewed the preceding commits and current repository tree.
- Re-read the astronomy model, observatory renderer, ephemeris snapshot validator and tests, package manifest, dashboard, stylesheet, scientific model and README.
- Confirmed the Horizons module is still a validation-only schema-v1 boundary: it neither retrieves nor calculates ephemerides. Its current frame contract is heliocentric, ICRF/equatorial, TDB, with km and km/s vectors.
- Confirmed the current Solar System renderer still uses fixed illustrative orbital phases and logarithmic display spacing. It does not display synchronized current positions or 3D planetary surfaces.
- Confirmed the README describes GitHub Pages as static hosting and distinguishes the existing civilization engine from the observatory work.
- Inspected stylesheet source for explicit font-size declarations, the system light-theme media query and reduced-motion handling. Source inspection alone does not prove rendered sizes or contrast at browser zoom and mobile dimensions.

**Verification and limitations**
- GitHub repository, branch, tree and file reads succeeded. The latest main head was independently confirmed from the branch endpoint and recent commit list.
- Attempted a fresh shallow clone to run the declared Node.js test suite. DNS resolution for github.com failed in this execution environment before checkout; no test command could run.
- No source files or application behavior were changed. No browser, Pages deployment, live Horizons request or real-data accuracy check was performed.

**Git**
- Reviewed head: 5df8989d2ab2a27ba028053577d727fe390476aa.
- No commit created in this audit.

**Next steps**
- Obtain and verify an actual Horizons response before publishing any ephemeris snapshot; retain exact query parameters, target identifiers, frame, time scale, units, retrieval timestamp and source terms.
- Extend the data contract deliberately for planet-centred satellite vectors rather than mixing heliocentric and planet-centred coordinates.
- Run npm test and real desktop/mobile browser checks when a working checkout and browser runtime are available.

### 2026-12-23 — JPL Horizons source-policy review and observatory audit

**Objective**
- Check the current authoritative ephemeris-source constraints and keep the scientific publication aligned with them.

**Work performed**
- Reconstructed `main` from the current commit history and re-read the dashboard, README, scientific model, research page, astronomy catalogue, observatory renderer, terrain renderer, ephemeris validator and tests.
- Confirmed the Horizons snapshot module remains a validation-only schema-v1 boundary. No ephemeris dataset is published or consumed by the UI; the orbital diagram still uses fixed illustrative phases.
- Reviewed NASA/JPL Horizons API documentation v1.3 (June 2025), system manual v4.98e (25 August 2026), and the API usage policy. Updated README, `science.html` and `docs/SCIENTIFIC_MODEL.md` to document the no-direct-website-embedding restriction, response-version checks, best-effort availability, format-change warning and separate review of redistribution terms.
- Source-scanned `styles.css` and `science.html`: no explicit CSS px/pt font size below 14px was found. SVG and canvas labels inspected are authored at 14px or larger. This is not a rendered accessibility test.

**Verification and limitations**
- GitHub repository reads and documentation commits succeeded.
- A shallow clone failed before checkout because this runtime could not resolve `github.com`; therefore `npm test` could not run.
- The web reader could not open a direct Horizons API response. No ephemeris coordinates were downloaded or fabricated.
- No real-browser, mobile, theme-runtime or GitHub Pages deployment test was performed. The exact retrieved snapshot validator and test files were reconstructed in an isolated temporary directory and rerun with `node --test simulation/tests/ephemeris-snapshot.test.mjs`: 4 passed, 0 failed. This targeted run is not the full repository suite.

**Git**
- `06a9615` — Document current JPL Horizons API constraints.
- `4a8c7ec` — Clarify Horizons data policy in scientific overview.
- `6a59a27` — Document Horizons API integration constraints.
- These documentation-only commits are on `main` in the authorized repository. No workflows, settings, credentials, services or deployment configuration were changed.

**Next steps**
- Implement a reproducible non-browser Horizons acquisition/validation tool and obtain a real common-epoch response before publishing vector data.
- Extend production provenance and integrity metadata, and define explicit parent-relative satellite frames before adding major moons.
- Run the full Node suite and real desktop/mobile browser checks from a working checkout.


### 2026-12-24 — Manual JPL Horizons acquisition path and ICRF frame correction

**Objective**
- Move the ephemeris work beyond a validation-only schema by adding a reproducible, non-browser acquisition path while keeping all public map labels honest until real data are verified.

**Repository inspection**
- Re-read the current `main` versions of `AGENT_LOG.md`, `README.md`, `package.json`, `simulation/astronomy.mjs`, `simulation/ephemeris-snapshot.mjs`, the snapshot and astronomy tests, `docs/SCIENTIFIC_MODEL.md`, `science.html` and `index.html`.
- Reviewed the recent commit list and confirmed the repository changes were being applied to the requested `main` ref.
- Reconfirmed that the public orbital map still uses illustrative phases and that no snapshot is yet consumed by the UI.
- Reviewed the NASA/JPL Horizons API v1.3 documentation (June 2025), including the explicit vector controls for `REF_PLANE`, `REF_SYSTEM`, `TIME_TYPE`, `TLIST`, `OUT_UNITS` and `VEC_TABLE`. The current JPL manual identifies version 4.98e dated 25 August 2026.

**Work performed**
- Added `simulation/horizons-client.mjs`, a dependency-free acquisition client for Mercury through Neptune and Pluto. It issues separate sequential requests for one explicitly supplied UTC instant, requires the returned Julian Date TDB to agree across all targets, parses Cartesian position/velocity rows and passes the result through the existing snapshot validator.
- The request explicitly uses target identifiers 199, 299, 399, 499, 599, 699, 799, 899 and 999; Sun-centred origin `500@10`; `REF_PLANE=FRAME`; `REF_SYSTEM=ICRF`; `TIME_TYPE=UT`; `TLIST_TYPE=CAL`; `VEC_TABLE=2`; `VEC_CORR=NONE`; and `KM-S` units. Exact request URLs are retained in the snapshot provenance field.
- Corrected the snapshot contract's plane label from the inaccurate word `equatorial` to the Horizons setting `FRAME`. This avoids conflating the ICRF reference frame with an ecliptic plane.
- Added `tools/fetch-horizons-snapshot.mjs`, a manual Node.js CLI requiring an explicit UTC epoch. It writes a local snapshot using exclusive-create semantics and refuses to overwrite an existing output file.
- Added four mocked-response tests for request parameters, CSV vector parsing, common-epoch snapshot creation, HTTP failures, inconsistent epochs and duplicate targets.
- Updated `README.md`, `docs/SCIENTIFIC_MODEL.md` and `science.html` to describe the new manual tool, the corrected frame convention and the fact that no live response or public snapshot has yet been verified.

**Files changed**
- `simulation/horizons-client.mjs` — added.
- `tools/fetch-horizons-snapshot.mjs` — added.
- `simulation/tests/horizons-client.test.mjs` — added.
- `simulation/ephemeris-snapshot.mjs` — corrected frame metadata.
- `simulation/tests/ephemeris-snapshot.test.mjs` — corrected fixture.
- `README.md`, `docs/SCIENTIFIC_MODEL.md`, `science.html` — updated status and instructions.

**Verification and limitations**
- GitHub source reads and writes succeeded. The latest repository commits were re-read after the changes.
- Attempted a fresh shallow clone from GitHub to execute Node tests; the environment could not resolve `github.com` (DNS failure) before checkout. Therefore neither `npm test` nor the new targeted tests were executed in this run.
- No live Horizons request was completed. The response CSV layout and request settings are based on the published API contract but remain unverified against an actual saved response. The client's parser does not yet verify a response signature/API build identifier, retain raw response bodies or uncertainty/covariance data, or establish redistribution rights.
- No ephemeris snapshot was generated or published; the map remains explicitly schematic. No browser, mobile, theme-runtime or GitHub Pages deployment test was performed.
- The TDB/UTC comparison tolerance in schema v1 is a coarse consistency guard, not an accuracy estimate. No scientific accuracy or calibration claim is made.

**Git**
- Main implementation commits include `86090a2` (Horizons client), `8858133` and `aa3d08d` (ICRF frame contract and fixture), `9b7dec0` and `feee8de` (mocked acquisition tests), and `ac4e695` (CLI).
- Documentation/status commits include `f15f36b`, `d45ad1a`, `5001e6c`, `04a2947` and `1c8f06c`. Additional small follow-up commits corrected regular-expression escaping and request quoting.
- All changes were committed to `main` in this repository. No workflow, repository setting, credential, external service or deployment configuration was changed.

**Next steps**
- Run the full suite and the targeted client tests from a working checkout.
- Obtain and archive a real Horizons response, verify its response signature/version and parse behavior, compare the resulting vectors against an independent reference and record the actual source conditions.
- Extend provenance/integrity metadata and assess applicable redistribution terms before publishing a dataset.
- Add parent-relative satellite states only after a separate, explicit multi-origin frame schema is designed.
- Keep the dashboard schematic until a validated snapshot is actually available and integrated.


### 2026-12-24 — Dashboard typography and theme source audit

- Re-fetched `styles.css`, `index.html`, `simulation/solar-observatory.mjs` and `simulation/settlement-terrain.mjs` from `main`.
- Scanned all 63 explicit CSS `font-size` declarations: none contains a pixel size below 14px. Solar-map SVG label classes declare 14px; settlement canvas labels declare 14px or 20px.
- Confirmed the stylesheet contains a system light-scheme override, a dark base token palette and a reduced-motion media query. The HTML entry remains Italian.
- This is a source inspection only. It does not establish computed sizes, contrast, overflow, focus behavior or rendering at browser zoom/mobile breakpoints. No browser runtime was available.

- **Provenance wording follow-up:** commit `7664d4b` labels the Horizons v1.3 value as the documented API version (June 2025), not a version verified from a live response. The live response signature remains unverified.

- **README command follow-up:** commit `5e5f90c` adds the explicit `node tools/fetch-horizons-snapshot.mjs --epoch=...` usage and records the local default output path and live-response/redistribution caveats.

### 2026-12-25 — Horizons acquisition contract audit

**Objective**
- Recheck the latest ephemeris acquisition implementation against the current published JPL API contract before attempting any data publication.

**Work performed**
- Re-read the current main versions of the acquisition client, snapshot validator, CLI, related tests, astronomy catalogue, observatory renderer, stylesheet, README, scientific model and recent agent log.
- Reviewed the JPL Horizons API documentation (API 1.3, June 2025) and current system manual (version 4.98e, 25 August 2026).
- Confirmed the documented vector controls used by the client: EPHEM_TYPE=VECTORS, REF_PLANE=FRAME, REF_SYSTEM=ICRF, TIME_TYPE=UT, TLIST_TYPE=CAL, VEC_TABLE=2, VEC_CORR=NONE and OUT_UNITS=KM-S.
- Identified one remaining acquisition-hardening issue: the current text-response parser extracts the $$SOE block but does not check the leading API VERSION and API SOURCE header. JPL explicitly instructs clients to check the API version and notes that HTTP 200 can still contain a Horizons-level input error. This must be addressed before trusting downloaded snapshots.
- Reconfirmed that the public observatory still uses illustrative fixed orbital phases; no real ephemeris dataset is published or consumed by the interface.

**Verification and limitations**
- GitHub reads from the authorized repository and main succeeded.
- Attempted a fresh shallow clone to run npm test; the execution environment could not resolve github.com (DNS failure) before checkout. No test command or browser test was run.
- No live Horizons request or response was obtained. No coordinates were generated, changed or published.
- The CSS audit from 24 December remains source-level only; computed typography, contrast, responsive overflow and runtime theme behavior have not been verified in a browser.

**Git**
- No application source changes and no commit was made in this audit.

**Next steps**
- Add strict API text-header/version validation and regression fixtures, then run the targeted acquisition tests and full Node suite from a working checkout.
- Obtain and inspect a real Horizons response before creating any public snapshot.
- Continue with body-centred satellite frames only after defining a separate multi-origin schema.


### 2026-12-26 — Horizons text-response contract review

**Objective**
- Verify the outstanding response-header hardening requirement against the current published NASA/JPL Horizons API documentation.

**Work performed**
- Re-inspected the current `main` branch, recent commits, repository tree, `simulation/horizons-client.mjs`, its focused tests, the manual acquisition CLI, README and recent project log.
- Confirmed that the acquisition client still requests text output and currently extracts the `$$SOE` / `$$EOE` block without validating the leading `API VERSION` and `API SOURCE` lines.
- Checked the JPL API documentation (API 1.3, June 2025). Its text-format contract explicitly places these two lines at the start of the response, says the API version must be checked, and warns that Horizons-level errors may be appended after an otherwise normal output block. The documentation also demonstrates that HTTP 200 alone is not sufficient evidence of a valid ephemeris.
- Confirmed that the current acquisition client has no committed real-response fixture and that the repository does not yet publish a Horizons snapshot to the application.

**Verification and limitations**
- GitHub repository metadata, `main` branch head, recent commit history, recursive tree and relevant source files were read successfully.
- Attempted a fresh shallow clone to run the focused and full Node test suites. The environment again failed DNS resolution for `github.com` before checkout; no Node test command or browser test could be run.
- The JPL documentation was reachable and reviewed: https://ssd-api.jpl.nasa.gov/doc/horizons.html (API 1.3, June 2025; text response contract and error-handling notes).
- No live Horizons request was made, no coordinates or snapshot were generated, and no application data or deployment was changed.

**Git**
- No source changes and no commit were made. The repository remains on `main`; no workflow, setting, credential or external service was touched.

**Next steps**
- Add strict text-header validation for the documented API version and source, reject trailing Horizons error reports, and add fixtures for valid headers, missing/changed headers and post-table errors.
- Prefer a JSON response if it can be adopted without weakening vector parsing: the documented JSON `signature.version` and `signature.source` fields are more robust to validate than free-form text headers.
- Execute the focused and full Node suites from a working checkout, then obtain a real response and verify parser behavior before considering any public ephemeris snapshot.


### 2026-12-27 — Horizons JSON response integrity hardening

**Objective**
- Close the response-integrity gap identified in the 25–26 December audits before any ephemeris snapshot can be trusted.

**Work performed**
- Rechecked the current main branch and read the acquisition client, snapshot validator, CLI, focused tests, scientific model and existing log.
- Reviewed the NASA/JPL Horizons API documentation. Its JSON response provides signature.version, signature.source and an optional error field; the documentation explicitly recommends checking the version because output formats may change.
- Changed acquisition from text to JSON and added strict checks for documented API version 1.3, exact API source, API-level errors, result text and complete vector table.
- Added regression cases for malformed JSON, missing/wrong API signature, explicit API errors, incomplete table blocks and trailing diagnostic text. The mocked fetch path checks the JSON Accept header.

**Files changed**
- simulation/horizons-client.mjs
- simulation/tests/horizons-client.test.mjs
- docs/SCIENTIFIC_MODEL.md
- AGENT_LOG.md

**Verification and limitations**
- Changes were prepared against the exact current source files and the documented JSON response contract.
- No local checkout or Node runtime was available in this execution; focused tests and npm test were not executed. Test pass status is unknown.
- No live Horizons request was made. Actual response compatibility, vector epoch agreement, data accuracy and redistribution conditions remain unverified. No snapshot was generated or published; the dashboard remains schematic.

**Git**
- Commits on main: client `be2084f`, focused tests `069da06`, scientific-model documentation `5ae4062`, agent log `4dc58d2`, and a follow-up delimiter correction `612be3f`. The final file reads confirmed the JSON request/signature checks and the literal `$SOE` / `$EOE` delimiters.

**Next steps**
- Run the focused and full Node suites in a working checkout.
- Obtain one real JSON response and inspect its signature, error field and vector table before attempting the complete nine-body acquisition.
- Preserve the no-live-data status until a complete snapshot has been validated and independently checked.

- **Post-write correction:** a source reread caught a JavaScript replacement-string escaping issue that had reduced the two `$$` table markers to `$`. Corrected both delimiters in commit `612be3f` and re-fetched the file to confirm the literal markers. A fresh shallow clone was attempted for runtime verification but DNS resolution for `github.com` failed; no tests were run.


### 2026-12-28 — Repository audit and Horizons integration checkpoint

**Objective**
- Reconstruct the current state from main, verify the latest ephemeris-acquisition work and identify the next safe engineering step.

**Work performed**
- Confirmed that main points to ed5d626be04075143c51b90ebc2e578b6c7e9e16 (28 December audit).
- Re-read the current README, dashboard entry, astronomy model, schematic observatory renderer, ephemeris snapshot validator, Horizons acquisition client, focused test files, scientific overview and model specification.
- Reviewed the recent commit chain: 4dc58d2 introduced JSON response-integrity hardening, 612be3f corrected the literal $$SOE / $$EOE delimiters, and ed5d626 recorded the correction and verification boundary.
- Rechecked the official [JPL Horizons API documentation](https://ssd-api.jpl.nasa.gov/doc/horizons.html) and [Horizons manual](https://ssd.jpl.nasa.gov/horizons/manual.html). The API documentation identifies version 1.3 (June 2025); the current manual identifies Horizons 4.98e (25 August 2026), describes the underlying DE440/DE441 reference ephemerides and explains that precision varies with object and epoch.

**Verification and limitations**
- GitHub reads confirmed the main ref and the source contents listed above.
- Attempted a fresh shallow clone of this repository to execute npm test; the attempt failed before checkout because this environment could not resolve github.com through DNS. No Node tests ran, and no browser test was possible.
- Static source review confirms the acquisition client requests JSON, checks the API signature/version, parses a single vector row per target, and rejects inconsistent returned TDB epochs. The snapshot validator enforces the declared frame and units. These are source observations, not runtime verification.
- No live Horizons response was obtained. No ephemeris snapshot was generated or published. The public observatory map remains schematic and must not be described as live or as using current JPL positions.
- The current acquisition target list covers the Sun-centred reference set of eight planets plus Pluto; the requested moon catalogue and synchronized satellite vectors are not yet integrated.
- The client and validator remain untested against an actual service response in this environment. No claim of scientific validation is made.

**Files changed**
- None in application code. This audit entry is the only repository change.

**Git**
- Append-only log commit on main.

**Next steps**
- Restore a working Node checkout and run the focused Horizons tests followed by the full npm test suite.
- Obtain and inspect a real, small Horizons JSON response before attempting a full body set; verify exact epoch/time-scale handling and parser compatibility.
- Expand the acquisition catalogue to selected major moons only after their target identifiers and coverage are checked against JPL documentation.
- Keep the dashboard's no-live-ephemeris status until a complete common-epoch snapshot has passed validation and is actually consumed by the renderer.


### 2026-12-29 — Main-branch and ephemeris pipeline audit

**Objective**
- Reconstruct the current repository state and check the outstanding path from JPL Horizons acquisition to a trustworthy public observatory display.

**Work performed**
- Confirmed the repository default branch is `main` and inspected its current head, recursive tree and recent commit history. The current head is `5008239406a404f3e799e3f19fc873ecbe3fe750` (28 December 2026, “Record 28 December ephemeris integration audit”), whose parent is `ed5d626be04075143c51b90ebc2e578b6c7e9e16`.
- Re-read the current Horizons acquisition client, snapshot validator, acquisition CLI, focused tests, approximate astronomy model, schematic observatory renderer, dashboard and package test command.
- Confirmed the acquisition path requests one UTC input instant per target, asks Horizons for ICRF Cartesian vectors in km and km/s relative to the Sun, checks the documented JSON API signature, and rejects inconsistent returned TDB epochs. The schema validator requires a single common epoch and explicit provenance.
- Confirmed the acquisition target list currently contains the Sun-centred eight-planet set plus Pluto. It does not yet include a synchronized major-moon catalogue.
- Confirmed no generated `data/ephemeris/horizons-planets.json` snapshot is present in the repository tree and the dashboard renderer still uses fixed schematic orbital phases. The application therefore does not consume JPL vectors and must continue to label the map as schematic, not live.
- Performed a source-level scan of all 63 CSS `font-size` declarations: the smallest declared value is 14px. This does not establish computed sizes for SVG/canvas labels or prove responsive layout and theme behavior in a browser.
- Reviewed the official JPL [Horizons API documentation](https://ssd-api.jpl.nasa.gov/doc/horizons.html), which documents API version 1.3 (June 2025), and the [Horizons manual](https://ssd.jpl.nasa.gov/horizons/manual.html), which identifies version 4.98e (25 August 2026) and describes the ephemeris reference-frame and uncertainty limitations.

**Verification and limitations**
- GitHub repository metadata, branch head, recent commits, recursive tree and the relevant source files were retrieved successfully.
- Attempted a fresh shallow clone to run `npm test`; the attempt failed before checkout because this environment could not resolve `github.com` through DNS. No Node test command or browser test ran. Runtime test status remains unknown.
- No live Horizons request was completed, no real response was inspected, and no snapshot was generated or published. The acquisition client remains unverified against a live response in this environment.
- No changes were made to application code, deployment configuration, workflows, repository settings or external services.

**Git**
- This entry is an append-only audit record. No application commit was made during this run.

**Next steps**
- Restore a working Node checkout and run the focused Horizons/snapshot tests followed by the full `npm test` suite.
- Obtain and inspect a real, small Horizons response before acquiring the complete planetary set; verify the exact returned epoch and parser behavior.
- Only after a real snapshot passes validation, connect the renderer to that snapshot while retaining an explicit stale/offline state and a clearly separated approximate fallback.
- Expand the satellite catalogue with separately documented body-centred frames rather than mixing incompatible origins in the existing heliocentric snapshot schema.

### 2026-12-30 — Solar-system data pipeline and interface audit

**Objective**
- Reconstruct the current main state and reassess the next dependency blocking trustworthy real-system positions.

**Work performed**
- Confirmed the repository is public, the default branch is main, and the current head is 4dbe393d2a8b9e5c37596d9d118622b8b8d6c367 (29 December 2026, “Log 29 December ephemeris pipeline audit”).
- Inspected the recursive repository tree and re-read package.json, simulation/astronomy.mjs, simulation/horizons-client.mjs, simulation/ephemeris-snapshot.mjs, the acquisition CLI, the two focused ephemeris test files, simulation/solar-observatory.mjs, index.html, and styles.css.
- Confirmed the acquisition client is a manual, dependency-free fetch path for nine Sun-centred targets (eight planets plus Pluto), requesting ICRF Cartesian position/velocity vectors in km and km/s and requiring a common returned TDB epoch. The validator records source/query, generation time, epoch, frame and units.
- Confirmed the repository tree still contains no data/ephemeris/horizons-planets.json snapshot. The dashboard continues to render fixed orbital phases and explicitly labels the map “Posizioni schematiche · nessuna effemeride live”. No current coordinates are being represented as live.
- Confirmed the approximate Kepler module remains explicitly documented as an idealized two-body model, with caller-supplied mean anomaly and no common real-world epoch. It is not an N-body integration or precision ephemeris.
- Rechecked the official JPL Horizons API documentation (https://ssd-api.jpl.nasa.gov/doc/horizons.html), which documents API version 1.3 (June 2025), JSON response signatures, vector output and query parameters. The JPL Horizons manual (https://ssd.jpl.nasa.gov/horizons/manual.html) describes reference frames and ephemeris uncertainty limitations.
- Scanned the CSS font-size declarations: the smallest declared size is 14px. The existing stylesheet includes system-preference light-theme tokens and a reduced-motion rule; SVG labels in the solar-system renderer declare 14px. These are source-level findings only, not computed browser measurements.

**Verification and limitations**
- GitHub repository metadata, current main tree, recent commit history and the inspected source files were retrieved successfully.
- package.json defines npm test as node --test simulation/tests/*.test.mjs. This execution environment did not provide a checked-out working tree/Node runtime for running that command; no test suite was executed in this audit.
- No real Horizons response was acquired or inspected, and no snapshot was generated. The nine-target client remains unverified against the live service in this run.
- No browser session was available for computed typography, contrast, keyboard interaction, responsive overflow or runtime light/dark theme checks.
- The current ephemeris schema is Sun-centred. It cannot yet represent body-centred satellite vectors in the same snapshot without an explicit multi-origin schema and matching-frame handling. Major moons are not in the acquisition target catalogue.
- No scientific validation or calibration claim is made.

**Git**
- Only this append-only audit entry was added. No application code, dataset, workflow, repository setting, deployment configuration or external service was changed.
- Commit: recorded by the GitHub write operation for this log update.

**Next steps**
- Run the focused and full Node suites in a working checkout.
- Obtain and inspect a real small Horizons JSON response, then verify the exact returned epoch and parser behavior before generating a planetary snapshot.
- Design and test a separate, explicit body-centred frame model for selected major moons before expanding the acquisition catalogue.
- Keep the dashboard’s schematic/no-live status until a complete, validated snapshot is actually consumed by the renderer.


### 2026-12-31 — Repository and Horizons readiness check

**Objective**
- Reconstruct the latest main-branch state and determine whether the JPL acquisition path can now be verified end to end.

**Work performed**
- Re-read the current branch metadata, latest commit, recursive tree, package manifest, acquisition client, snapshot validator, acquisition CLI, focused tests, approximate orbital model, dashboard and stylesheet.
- Confirmed main is at `5fe162fe9d582edb3c6da4e31b7c28f1d0975bdc`; the preceding commit is dated 30 December 2026 and records a pipeline audit. The repository still contains the nine-target Sun-centred acquisition client (eight planets plus Pluto), the versioned snapshot validator and focused tests.
- Confirmed the repository tree still has no published `data/ephemeris/horizons-planets.json` snapshot. The dashboard continues to state that its positions are schematic and not live. No claim of current measured positions is warranted.
- Rechecked the official JPL documentation. The Horizons API documentation identifies API version 1.3 (June 2025); the current manual identifies version 4.98e (25 August 2026), describes ICRF/DE440-441 conventions and emphasizes that printed numerical precision is not equivalent to physical certainty.

**Verification and limitations**
- GitHub metadata, main branch, recent commit history, recursive tree and source files were retrieved successfully.
- Attempted to open a specifically parameterized live Horizons vector request for Earth at the current UTC instant. The web retrieval environment rejected the API URL as inaccessible; no Horizons response was obtained and no vector was parsed.
- No working checkout or Node runtime was available through the repository connector. The focused tests and `npm test` were therefore not executed. No browser session was available for layout, theme, keyboard or computed-font verification.
- No source code, data snapshot, workflow, repository setting, deployment setting or external service was changed. The previous explicit no-live-data status remains correct.

**Git**
- Append-only audit entry only. No application commit was made in this run.

**Next steps**
- Run the existing Node test suite in a working checkout.
- Obtain a real Horizons JSON response through a working direct network client and verify its epoch/parser compatibility before publishing any snapshot.
- Keep the renderer explicitly schematic until a validated, synchronized snapshot is consumed by the application.


### 2027-01-01 — Solar System observatory state and source recheck

**Objective**
- Reconstruct the latest main-branch state and retry the outstanding verification of the JPL Horizons acquisition path.

**Work performed**
- Confirmed the repository is public and its default branch is `main`. The latest commit returned by the repository's descending commit search is `08c9aa58e48a8beee1d050eb39610b981c0b81c2` (31 December 2026), which appends the previous readiness audit.
- Re-read `AGENT_LOG.md`, `README.md`, `docs/SCIENTIFIC_MODEL.md`, `index.html`, `styles.css`, `simulation/horizons-client.mjs`, `simulation/ephemeris-snapshot.mjs`, and the package manifest.
- Confirmed the current architecture still has a manual, sequential Horizons acquisition client for Mercury through Neptune and Pluto, a strict common-epoch heliocentric snapshot validator, and a CLI. The snapshot is not published or consumed by the browser renderer; the observatory continues to show schematic positions.
- Confirmed the acquisition client requires a Horizons JSON signature/version, parses a single vector row per target, checks common TDB Julian Date values, and records the request URLs and frame/unit metadata. These checks are visible in source but are not a substitute for a real-response test.
- Rechecked the official [JPL Horizons API documentation](https://ssd-api.jpl.nasa.gov/doc/horizons.html), which documents API version 1.3 (June 2025), and the [JPL Horizons manual](https://ssd.jpl.nasa.gov/horizons/manual.html), currently identifying version 4.98e (25 August 2026). JPL documents vector output and configurable coordinate origins/reference frames; the chosen snapshot contract remains Sun-centred ICRF vectors in km and km/s at one TDB epoch.
- Rechecked the [NASA Solar System facts](https://science.nasa.gov/solar-system/solar-system-facts/) for broad catalogue context. The present code catalogue remains narrower than the full system: it does not yet include synchronized natural satellites or a comprehensive dwarf-planet population.

**Verification and limitations**
- GitHub repository and file reads succeeded. The latest commit's full diff confirms that the 31 December commit changed only this log.
- Retried a specifically parameterized live JPL Horizons vector request for Earth at the current run's UTC instant through the available web retrieval path. The endpoint was reported inaccessible; no response body or vector was obtained.
- No working checkout or Node runtime was available through the repository connector. Neither focused tests nor `npm test` were executed. No browser session was available for runtime desktop/mobile, keyboard, theme, overflow or computed-font checks.
- No published ephemeris snapshot was found in the inspected project documentation/state. The live application must therefore continue to label the orbital display as schematic and must not imply current measured positions.
- The previous CSS minimum-14px finding remains a source-level audit only; computed SVG/canvas sizes and responsive layout have not been verified in a browser.
- No application code, dataset, workflow, repository setting, deployment setting or external service was changed. No scientific validation or calibration claim is made.

**Git**
- This is an append-only audit entry. No application code commit was made during this run.

**Next steps**
- Obtain a working Node checkout/runtime and run the focused Horizons/snapshot tests followed by the complete `npm test` suite.
- Obtain a real Horizons response through a direct network client and verify its parser and common-epoch handling before generating any snapshot.
- Design an explicit multi-origin schema and tests for selected major moons; do not mix parent-relative vectors into the current Sun-centred frame.
- Preserve the dashboard's schematic/no-live status until a complete validated snapshot is consumed by the renderer.

### 2027-01-02 — Solar System observatory audit and Horizons retry

**Objective**
- Reconstruct the current main-branch state, verify the current source/documentation boundary, and retry the outstanding live Horizons response check.

**Work performed**
- Confirmed that the repository branch search returns `main`. The current head is `bf52d2a684aee4c8bed2455a35a253c30305b08d`, dated 1 January 2027; its diff is an append-only update to this log.
- Re-read `index.html`, `README.md`, `AGENT_LOG.md`, `docs/SCIENTIFIC_MODEL.md`, `simulation/astronomy.mjs`, `simulation/solar-observatory.mjs`, `simulation/ephemeris-snapshot.mjs`, `simulation/horizons-client.mjs`, `tools/fetch-horizons-snapshot.mjs`, `styles.css`, `science.html` and `package.json`.
- Confirmed the Kepler module remains an approximate two-body calculation driven by caller-supplied mean anomaly. It has no shared real-world epoch and is not an N-body integrator or precision ephemeris.
- Confirmed the manual Horizons client still requests nine heliocentric targets (Mercury through Neptune and Pluto), checks the JSON signature and one vector row per target, and requires a common returned TDB epoch. The snapshot contract uses Sun-centred origin `500@10`, ICRF frame, and km / km/s units.
- Confirmed the application source still labels its map positions schematic and explicitly says there is no live ephemeris. The repository documentation states that no snapshot is published or consumed by the renderer.
- Rechecked the source-level CSS declarations: the smallest numeric `font-size` declaration found in `styles.css` is 14px; the smallest declaration found in `science.html` is also 14px. This is a source scan, not computed browser verification; SVG/canvas effective text size, overflow and mobile layout remain unverified.
- Rechecked the official [NASA/JPL Horizons API documentation](https://ssd-api.jpl.nasa.gov/doc/horizons.html), which documents API version 1.3 (June 2025), and the [Horizons manual](https://ssd.jpl.nasa.gov/horizons/manual.html), which currently identifies version 4.98e (25 August 2026). The API documentation specifies vector output, time scales, reference frames and output units.

**Verification and limitations**
- GitHub branch, commit and file reads succeeded.
- Retried a specifically parameterized Earth vector request for 2027-01-02 09:44:37 UTC using the current client settings. The available web retrieval path returned an inaccessible-endpoint error; no response body, vector or parser compatibility was verified.
- `package.json` declares `npm test` as `node --test simulation/tests/*.test.mjs`. No checked-out working tree or Node execution environment was available through the GitHub connector, so neither focused tests nor the full suite were run.
- No browser runtime was available. Desktop/mobile rendering, computed minimum font sizes, SVG/canvas labels, keyboard navigation, reduced motion, theme switching and persistence were not browser-tested.
- No published ephemeris snapshot was identified in the inspected documentation/state. The current map must remain schematic; no current positions may be claimed.
- No code, dataset, workflow, repository setting, Pages setting or external service was changed. No scientific validation or calibration claim is made.

**Git**
- Append-only audit entry committed to `main` as a log-only change. No application-code commit or push of an untested feature was made.

**Next steps**
- Obtain a working Node checkout/runtime and run the focused Horizons/snapshot tests followed by the full `npm test` suite.
- Verify a real Horizons JSON response through a direct network client before generating any snapshot.
- Design an explicit multi-origin schema and tests for selected major moons before adding parent-relative satellite states.
- Preserve the schematic/no-live status until a complete validated snapshot is consumed by the renderer.
