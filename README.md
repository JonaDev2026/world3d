# World3D

## Live application

**Open World3D:** https://jonadev2026.github.io/world3d/

GitHub Pages serves this static application directly from the repository. It is not an always-on computation server. The older deterministic civilization engine remains available as a separate experimental subsystem.

**World3D is an experimental Solar System observatory and multi-scale simulation project.** Its long-term goal is to connect stellar and orbital conditions, planetary environments, possible biospheres and (where applicable) civilizations through reproducible models and traceable causal histories. The repository also contains an earlier deterministic civilization engine.

> **Project status:** experimental prototype. The main page now includes the first interactive Solar System observatory map and reference cards for the Sun, eight planets and Pluto. Its orbital layout is explicitly schematic: marker phases are illustrative, radial spacing is logarithmic, and it does **not** show current ephemeris positions. The astronomy calculations remain a separate mathematical foundation; high-precision synchronized positions, moons and coupled planetary environments are not yet implemented.

## Scientific overview

Read the [World3D scientific framework](science.html) for the research questions, implemented methods, evidence classes, validation status and current limitations.

## Vision

World3D is intended to become a public observatory of the real Solar System. The Sun, planets and major moons will have individual pages or tabs, but they will share one synchronized system state. A change in stellar luminosity, orbital geometry or planetary environment should propagate through documented physical dependencies rather than appear as an isolated animation.

The public website should primarily display versioned data and histories published by the project. Visitors should not need to run the scientific simulation locally. During the GitHub Pages phase, the site remains static: persistent computation and data publication require a separately authorized scheduled process or, later, a dedicated server. No always-on server or automated ephemeris publication pipeline is currently implemented. A manual Node.js acquisition client now exists for creating a local Horizons snapshot; it has not yet been validated against a live response or published as application data.

Observed measurements, numerical model outputs and hypothetical scenarios must remain visibly distinct. External generative AI is not a scientific authority or a runtime requirement; model behavior must be deterministic where reproducibility is claimed.

## Current implementation

The engine currently declares the following capabilities. The labels **basic** and **partial** are intentional: they indicate limited implementations rather than complete, realistic models.

| Area | Current code-level scope |
|---|---|
| Determinism and time | Seeded deterministic randomness; calendar beginning at Year 0 |
| Astronomy foundation | Approximate Solar System reference catalogue, elliptical Kepler solver, inverse-square stellar irradiance and idealized effective radiating temperature; not yet coupled to the civilization engine |
| Public observatory UI | Interactive schematic heliocentric map, selectable Sun/planet/dwarf-planet cards, zoom controls and responsive layout; marker phases are illustrative, not live ephemerides |
| Population | Individual aging, births, deaths and reciprocal partnerships |
| Families | Basic guardianship, inheritance and family migration |
| Daily life | Basic needs, work decisions, skills and resource use |
| Production | Basic agriculture, production, consumption and economy |
| Settlements | Multiple settlements at a basic level |
| Trade | Basic trade between settlements |
| Health | Disease transmission and outbreak lifecycle |
| Research | A small, basic technology/research model |
| Culture and religion | Emergent culture/religion at a basic level; affiliation changes |
| Politics | Partial institutions, basic representation and council elections |
| Law | Basic criminal justice, civil disputes and succession/inheritance rules |
| Geopolitics | Basic diplomacy, treaties, wars, territorial control and migration |
| History | Structured historical events and JSON world snapshots |
| Browser runtime | Dedicated simulation Worker, IndexedDB checkpoints and basic offline catch-up |

The engine exposes these declarations through `SIMULATION_CAPABILITIES` in `simulation/engine.mjs`. They describe the current declared scope; they are not a claim that every real-world interaction has been exhaustively validated.

### Important current limitations

- The new astronomy module is an isolated first foundation: it is not an N-body ephemeris, climate model or integrated planetary simulation.
- There is no complete procedural planet or continent generator in the current implementation.
- Settlement coordinates and the existing interface do not amount to a geographic world model with terrain, rivers, climate and biomes.
- The current page is a browser dashboard, not a 3D world renderer.
- The current technology model is small and basic. A broad, emergent scientific and industrial history remains future work.
- Local decision rules exist, but a sophisticated population of learning, memory-bearing autonomous AI agents is not yet established as a complete feature.
- The current UI does not yet provide the requested professional, data-rich multi-tab observatory.
- Browser persistence and offline catch-up are declared basic capabilities and must continue to be tested in real browsers and across long-running sessions.

## Architecture

The project is a dependency-light JavaScript ES-module application.

| Path | Responsibility |
|---|---|
| `index.html` | Browser entry page and application structure |
| `app.js` | Browser interface and application controller |
| `styles.css` | Dashboard styling |
| `simulation/engine.mjs` | Core world state, deterministic simulation, calendar, summaries, history, serialization and invariants |
| `simulation/astronomy.mjs` | Initial two-body Kepler mechanics, Solar System reference parameters and idealized stellar energy calculations |
| `simulation/ephemeris-snapshot.mjs` | Strict validation boundary for versioned, common-epoch JPL Horizons vector snapshots |
| `simulation/horizons-client.mjs` | Manual, sequential JPL Horizons vector acquisition for the eight planets and Pluto; no browser requests or scheduling |
| `tools/fetch-horizons-snapshot.mjs` | CLI to write a validated local snapshot without overwriting an existing file |
| `simulation/worker.mjs` | Dedicated Worker that advances the world and builds UI-facing views |
| `simulation/clock.mjs` | Simulation time accumulation and bounded offline catch-up |
| `simulation/browser-store.mjs` | IndexedDB checkpoints and exclusive world lease |
| `simulation/kinship.mjs` | Family relationships and guardianship |
| `simulation/politics.mjs` | Political representation and council elections |
| `simulation/geopolitics.mjs` | Relations, treaties, conflict and territorial control |
| `simulation/civil-justice.mjs` | Basic civil contracts and disputes |
| `simulation/criminal-justice.mjs` | Basic criminal cases and justice |
| `simulation/tests/` | Automated Node.js tests and a manual browser smoke-test page |
| `docs/SCIENTIFIC_MODEL.md` | Scientific scope, evidence classes, implemented foundations, limitations and validation programme |

The engine uses seeded randomness to make simulation runs reproducible for a given initial state and sequence of actions. The Worker keeps simulation work separate from the main browser UI thread. IndexedDB stores local checkpoints; the current storage design is browser-local, not cloud synchronization.

## Scientific model

The planetary and life-science research direction, the first observatory interface and the exact scope and limitations of the astronomy implementation are documented in [docs/SCIENTIFIC_MODEL.md](docs/SCIENTIFIC_MODEL.md). The current JPL Horizons API policy rules out direct website embedding and warns about response-version and availability changes; the intended Pages architecture is therefore based on externally generated, versioned snapshots. A manual acquisition client and CLI are implemented, but no live request has yet been verified and no ephemeris dataset is published or consumed by the UI. The current orbital module is a mathematical foundation only: it does not yet provide synchronized ephemerides, planetary climate, life or habitability.

## Requirements

- A modern browser with JavaScript ES modules, Web Workers and IndexedDB.
- Node.js with support for ES modules and the built-in `node:test` test runner.
- No third-party npm package is currently declared in `package.json`.

## Run locally

Serve the repository over HTTP so that browser modules and Workers load correctly. From the repository root:

```bash
python3 -m http.server 8000
```

Then open:

```text
http://localhost:8000/
```

On first launch, the current interface allows you to choose a deterministic seed and an initial population (between 4 and 5,000 people). The calendar starts at Year 0. The current simulation is designed around one simulated day per 10 seconds, with bounded catch-up when the browser is reopened.

To stop the local server, press `Ctrl+C` in the terminal where it is running.

## Acquire a local Horizons snapshot

The optional Node.js tool requests the eight planets and Pluto sequentially from NASA/JPL Horizons for one explicitly supplied UTC instant. It requests geometric state vectors relative to the Sun centre, in the ICRF frame, with positions in km and velocities in km/s. All returned rows must agree on one Julian Date TDB epoch. The tool writes only to a new file and refuses to overwrite an existing output. It does not update the public site, schedule refreshes or call Horizons from the browser.

After reviewing the source terms and when network access is available, run:

```bash
node tools/fetch-horizons-snapshot.mjs --epoch=2026-12-24T00:00:00.000Z
```

The default output is `data/ephemeris/horizons-planets.json`. Use `--out=path` to choose another new path. This acquisition path is currently covered by mocked-response tests only; the live Horizons response format, source version signature, actual vectors and redistribution conditions still require verification before publication.

## Run tests

From the repository root:

```bash
npm test
```

This runs:

```bash
node --test simulation/tests/*.test.mjs
```

The test suite covers engine behavior and invariants, calendar calculations, Worker messaging, browser storage, migrations, trade, politics, geopolitics, justice, the ephemeris snapshot contract and mocked Horizons acquisition-client behavior. A manual browser persistence smoke-test page is available at `simulation/tests/browser-smoke.html`; open it through the local HTTP server when performing browser checks.

A passing Node.js test suite does not replace real-browser checks of IndexedDB, Worker startup, offline recovery, multi-tab locking, rendering and long-duration stability. Record which checks were actually run and their results.

## Persistence and data

- World checkpoints are stored in the browser's IndexedDB database named `world3d-civilization`.
- Data is local to the browser profile and origin. It is not automatically shared across devices or browsers.
- The application uses a lease mechanism to coordinate access to the active world across tabs.
- The clock supports bounded offline catch-up. The configured simulation rate and safety limits are implemented in `simulation/clock.mjs`.
- The engine includes versioned world serialization and migration logic. Treat save-format changes carefully and add migration tests.

Clearing the browser's site data may remove the local world save. Back up or export data only through a feature that is explicitly implemented and tested; do not assume cloud backup exists.

## Development principles

1. Keep the simulation deterministic and testable wherever practical.
2. Model causal interactions: geography and climate should affect settlement, food and migration; technology should have prerequisites and measurable effects; conflict should affect population, resources and institutions.
3. Do not display invented statistics. Every UI value, chart and map layer must come from actual simulation state.
4. Distinguish implemented, basic, partial, planned and unverified functionality.
5. Keep the runtime independent of external AI APIs. Optional future integrations must never be required for the world to advance.
6. Preserve save compatibility with explicit schema migrations and regression tests.
7. Prefer small, reviewable commits and verify the full test suite after meaningful changes.

## Roadmap

The following are project goals, not claims about the current implementation:

- A coupled Solar System and planetary model covering stars, orbital dynamics, planetary interiors, atmospheres, climate, oceans, geology and tides.
- A seeded procedural planet with continents, oceans, elevation, rivers, lakes, climate, seasons, biomes and geographically distributed resources.
- Research-grade, explicitly hypothetical prebiotic chemistry, microbial evolution, animal/ecosystem dynamics and biosphere feedbacks, with evidence classes and uncertainty visible.
- A map that displays real simulation state and evolves as exploration, settlement, agriculture, infrastructure, trade, borders, migration and conflict change the world.
- A professional multi-tab interface for the world overview, map, population, settlements, economy, politics, culture, technology, health, diplomacy, justice, history and diagnostics.
- A deeper and more diverse technology system in which discovery, prerequisites, knowledge transfer, specialization and adoption have tangible effects.
- Local autonomous agents with differentiated knowledge, memory, learning, planning, cooperation, competition and adaptation.
- Long-duration and real-browser verification of simulation stability, persistence, offline recovery and performance.

## Project history and maintenance

The Git history records several distinct experimental phases, including early 3D/voxel and map prototypes, browser and native-editor work, an earlier civilization prototype, a removal/reset phase, and the current deterministic civilization simulation rebuilt from November 2026 onward. The `AGENT_LOG.md` file records the evidence-based reconstruction timeline and subsequent agent work.

The agent must keep `README.md` accurate as the code changes and must never describe a planned feature as implemented.
