# Planetary, Life and Civilization Model

**Status:** research specification with a first, isolated orbital-mechanics implementation. This document distinguishes implemented code from research goals. It is not a claim that World3D currently simulates planetary climates, abiogenesis or biological evolution.

## Research objective

World3D is being developed as a reproducible, multi-scale laboratory for exploring how astronomical conditions, planetary environments, possible biospheres and societies interact over time. Its distinguishing research direction is the explicit coupling of these scales in one experiment framework, with causal histories, alternative scenarios and uncertainty visible to the user.

The project does not claim that life beyond Earth has been detected or that its origin can currently be predicted. Non-terrestrial life experiments are conditional hypotheses, not discoveries or forecasts.

## Model layers

The intended architecture is modular. Each layer owns its variables, units, numerical method, timescale, evidence class and validation tests.

1. **Stellar and orbital dynamics** — stellar luminosity and activity; orbital elements; rotation; axial tilt; orbital and rotational forcing; eventually multi-body dynamics and satellite systems.
2. **Planetary interior and surface** — mass, radius, gravity, composition, heat flow, tectonics, volcanism, magnetic environment, impact history, oceans and surface reservoirs.
3. **Atmosphere and climate** — atmospheric mass and composition, radiative balance, greenhouse effects, circulation, clouds, seasons, hydrology, ice and long-term climate feedbacks.
4. **Prebiotic chemistry** — feedstock availability, reaction networks, energy gradients, solvents, catalytic surfaces and compartment formation. This layer explores candidate pathways; it must not treat abiogenesis as guaranteed.
5. **Evolutionary biology** — replicating systems, heredity, mutation, selection, drift, population dynamics, ecological interactions, multicellularity and possible complex life. Biological complexity is not an inevitable destination.
6. **Ecosystems and biosphere** — primary production, nutrient cycles, food webs, biogeochemical feedbacks, biodiversity, extinction and recovery.
7. **Civilizations and technology** — where applicable, populations, settlements, institutions, resource use, knowledge, energy systems, environmental impacts and space activity.
8. **Experiments and uncertainty** — reproducible seeds, parameter ensembles, branching interventions, sensitivity analysis, uncertainty ranges and causal event histories.

The layers will not all run at the same timestep. Orbital, geological, climatic, ecological and social processes operate on different timescales. Coupling must use explicit exchange variables and documented temporal aggregation rather than forcing every process into one artificial clock.

## Implemented foundation

The first astronomy module is `simulation/astronomy.mjs`.

| Capability | Current implementation | Units / assumptions |
|---|---|---|
| Solar System reference catalogue | Mercury through Neptune plus Pluto | Approximate reference values |
| Elliptical orbit solver | Numerical solution of Kepler's equation | Radians; bound ellipses, 0 <= e < 1 |
| Orbital state | Distance and anomalies from a supplied mean anomaly | AU; caller supplies phase |
| Stellar irradiance | Inverse-square flux scaled by stellar luminosity relative to the Sun | W m^-2 |
| Effective radiating temperature | Idealized blackbody energy-balance estimate | K; uniform redistribution, no greenhouse or internal heat |

The catalogue uses approximate mean heliocentric distances as semimajor-axis approximations, together with reference eccentricities and sidereal periods from the NASA/NSSDC Planetary Fact Sheet. Those values are not a synchronized ephemeris. The module deliberately requires the caller to supply mean anomaly; it does not invent a shared epoch or claim to return precise present-day planetary positions.

The effective radiating temperature is not a surface-temperature prediction. It assumes a spherical body, uniform redistribution of absorbed stellar energy, a supplied Bond albedo, no greenhouse effect, no internal heat and no atmospheric dynamics. It is a transparent baseline for later energy-balance models.

## Data provenance and evidence classes

Candidate public sources include:

- [NASA/NSSDC Planetary Fact Sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/) and its [method notes](https://nssdc.gsfc.nasa.gov/planetary/factsheet/fact_notes.html) for reference physical and orbital parameters.
- [NASA Planetary Data System](https://pds.nasa.gov/) and [NASA Planetary Data discovery](https://planetary.data.nasa.gov/find-data) for mission observations, laboratory products and planetary datasets.
- [NASA Exoplanet Archive](https://exoplanetarchive.ipac.caltech.edu/) for vetted exoplanet and host-star parameters with links to the underlying literature.
- [NOAA Paleoclimatology](https://www.ncei.noaa.gov/products/paleoclimatology) for terrestrial proxy records and paleoclimate reconstructions.

Every imported dataset must record its source, version or retrieval date, licence/usage conditions, units, coordinate/time reference, uncertainty and transformation steps. A source link alone is not validation.

World3D will label statements and inputs using explicit evidence classes:

- **Observed:** direct measurements or archived mission observations.
- **Reconstructed:** estimates inferred from proxy records or inverse models.
- **Inferred:** scientifically motivated parameters not directly measured for the target world.
- **Hypothetical:** conditional scenario assumptions used for an experiment.
- **Fictional:** creative content with no claim of empirical support.

These categories must remain visible in model documentation and, where useful, in the interface.

## Validation programme

The astronomy foundation should be checked against analytical limits and independent reference calculations. Future coupled layers require their own tests before integration:

- dimensional and unit consistency;
- deterministic replay for a fixed seed, parameter set and intervention sequence;
- conservation or explicit accounting of energy, mass, water and limiting nutrients where the model claims to track them;
- physical bounds and numerical stability;
- comparison with Solar System observations and well-characterized terrestrial records;
- sensitivity analysis and parameter identifiability;
- ensemble uncertainty rather than a single unsupported future;
- long-duration and cross-timescale stability tests.

Passing software tests establishes that code behaves as specified; it does not establish that the scientific model accurately represents nature. Calibration, independent comparison and uncertainty analysis are separate requirements.

## Public Solar System observatory — first interface milestone

The main page now contains an interactive, responsive heliocentric diagram and selectable reference cards for the Sun, Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune and Pluto. The interface reuses the approximate orbital catalogue above for semimajor-axis, eccentricity and sidereal-period facts.

**Important scientific limitation:** this first map is a visual scaffold, not a live ephemeris. Its marker phases are fixed illustrative values, all periapsis directions are aligned for diagram clarity, and radial spacing is logarithmic. The graphic is not to scale and must not be used to infer current positions, conjunctions, distances or gravitational configurations. The interface labels this limitation directly.

### Path to synchronized positions

The intended reference source for precise Solar System state vectors is NASA/JPL Horizons. Its API can return Cartesian position and velocity vectors with a defined center, reference plane, coordinate system and epoch. Every published state must retain the epoch, time scale, origin, reference frame, units, retrieval time, source/API version and target identifiers.

The Horizons API documentation explicitly states that its APIs must not be embedded directly in websites under NASA's CORS policy. Therefore, the public browser must not call Horizons directly. The compliant GitHub Pages phase should consume versioned ephemeris snapshots generated outside the visitor's browser (for example by an authorized scheduled cloud process). A future dedicated server can provide a controlled server-side refresh path. Until that pipeline exists, the map remains explicitly schematic.

References:
- [NASA/JPL Horizons API documentation](https://ssd-api.jpl.nasa.gov/doc/horizons.html)
- [NASA/JPL API documentation and usage policy](https://ssd-api.jpl.nasa.gov/doc/index.php)
- [JPL Horizons system manual](https://ssd.jpl.nasa.gov/horizons/manual.html)

The current interface includes the Sun and major planets only. Major moons (including Earth's Moon, Europa, Titan and Enceladus) require their own parent-relative ephemerides and will be added only with documented reference frames and synchronized epochs.

## Explicit non-goals and current gaps

The current repository does **not** yet implement:

- an N-body Solar System integrator or high-precision ephemerides;
- orbital evolution, resonances, tidal heating or satellite orbital systems;
- a planetary interior, tectonics, magnetic field or impact model;
- atmospheric chemistry, greenhouse dynamics, a general circulation model or hydrological cycle;
- a procedural planetary surface or geographic/climate map;
- prebiotic reaction networks or a model of abiogenesis;
- genetics, microbial evolution, animal evolution, ecosystems or biosphere feedbacks;
- calibrated planetary habitability predictions;
- integration of astronomical or environmental forcing into the existing civilization engine.

These are research and engineering goals, not hidden capabilities. They should be implemented incrementally, documented and tested before the interface presents them as available.

## Initial references

1. NASA/NSSDC, [Planetary Fact Sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/).
2. NASA/NSSDC, [Notes on the Fact Sheets](https://nssdc.gsfc.nasa.gov/planetary/factsheet/fact_notes.html).
3. NASA, [Planetary Data System](https://pds.nasa.gov/).
4. NASA Exoplanet Science Institute, [NASA Exoplanet Archive](https://exoplanetarchive.ipac.caltech.edu/).
5. NOAA National Centers for Environmental Information, [Paleoclimatology](https://www.ncei.noaa.gov/products/paleoclimatology).


## Versioned ephemeris snapshot contract — initial implementation

The repository now contains `simulation/ephemeris-snapshot.mjs`, a validation boundary for a future pre-generated Horizons dataset. It is a validation boundary; a separate manual acquisition client and CLI have since been added. No ephemeris snapshot is currently published or consumed by the observatory UI.

Schema version 1 requires:

- provenance identifying the NASA/JPL Horizons API endpoint and preserving the original query string;
- a generation timestamp and one shared epoch expressed as Julian Date TDB plus an ISO UTC representation;
- the heliocentric origin `500@10`, ICRF reference frame selected with Horizons `REF_PLANE=FRAME`, and TDB output epoch;
- Cartesian positions in kilometres and velocities in kilometres per second;
- stable local body IDs, Horizons target IDs, and finite three-component vectors;
- unique body IDs and an optional required-body list, so an incomplete system snapshot can be rejected rather than silently mixed with another epoch.

The validator checks that the UTC timestamp and Julian Date are consistent within 0.002 day, allowing for the TDB–UTC offset while rejecting gross epoch mismatches. It returns a frozen normalized object. This tolerance is a defensive consistency check, not an estimate of ephemeris accuracy. The schema does not yet retain Horizons uncertainty columns, covariance, response hashes or reviewed redistribution/licence metadata. The acquisition client records each exact request URL inside the provenance query field, but the live response signature/version is not yet parsed or verified.

The selected vector convention is Sun-centred (`500@10`) in the ICRF reference frame with a TDB epoch. In Horizons, `REF_PLANE=FRAME` selects the reference frame; it must not be described as the ecliptic plane. Parent-relative moon vectors and non-heliocentric frames are not accepted by this first schema. They require a deliberate schema extension rather than implicit frame mixing. The schema must be reconciled with the exact Horizons response configuration before any real snapshot is published.

Four Node tests exercise valid acceptance/freezing, schema/source/frame/unit rejection, missing and duplicate bodies, malformed vectors, missing provenance and epoch mismatch. These snapshot-contract tests were run independently on 2026-12-21.

## Manual Horizons acquisition client — added 2026-12-24

`simulation/horizons-client.mjs` now builds explicit Horizons vector requests and validates a common-epoch snapshot for Mercury through Neptune and Pluto. `tools/fetch-horizons-snapshot.mjs` provides a manual Node.js command-line entry point. The request uses:
- target IDs `199, 299, 399, 499, 599, 699, 799, 899, 999`;
- Sun-centred origin `500@10`;
- `EPHEM_TYPE=VECTORS`, `VEC_TABLE=2`, `VEC_CORR=NONE`;
- `REF_PLANE=FRAME`, `REF_SYSTEM=ICRF`;
- a UTC calendar input (`TIME_TYPE=UT`) and returned Julian Date TDB;
- `KM-S` output units and CSV vector rows.

Each target is requested separately at the same UTC instant. The client rejects failed requests, incomplete vector blocks, duplicate local IDs and inconsistent returned TDB epochs. It records the exact request URLs and refuses to silently substitute the approximate Kepler model. The CLI writes with exclusive-create semantics so an existing dataset is not overwritten.

**Verification status:** the client and CLI are implemented, and mocked-response regression tests have been added. This execution could not obtain a working GitHub checkout because DNS resolution for `github.com` failed; the full test suite and the new targeted tests were therefore not executed. No live Horizons request was completed. The response CSV assumptions, source signature/version, actual vector values, timing tolerance, accuracy and applicable redistribution terms remain unverified. No snapshot has been generated or published. The public observatory must continue to label its map as schematic.

The API documentation defines `REF_PLANE=FRAME` and `REF_SYSTEM=ICRF` as explicit vector settings and documents TLIST calendar/JD input, TDB/UT time types and KM-S units ([NASA/JPL Horizons API v1.3](https://ssd-api.jpl.nasa.gov/doc/horizons.html)). This is the request contract used by the client, not evidence that a live acquisition has succeeded. The newly added acquisition-client tests have not yet been executed; the full repository test suite and browser integration were not run in this execution.


## JPL Horizons source and usage conditions — checked 2026-12-23

The current [Horizons API documentation](https://ssd-api.jpl.nasa.gov/doc/horizons.html) identifies API version 1.3 (June 2025). The [Horizons system manual](https://ssd.jpl.nasa.gov/horizons/manual.html) identifies system version 4.98e (25 August 2026). The API supports vector, element and observer ephemerides; a vector request must explicitly specify its target, centre, epoch/time scale, reference plane/frame and output units. A response signature/version must be checked before parsing.

The [NASA/JPL API documentation and usage policy](https://ssd-api.jpl.nasa.gov/doc/index.php) states that these APIs must not be embedded directly in websites under NASA's CORS policy. It also warns that output formats can change, availability is best-effort, and no API is guaranteed to remain available indefinitely. Accordingly, the GitHub Pages application must consume project-published, versioned snapshots rather than issue direct browser requests to Horizons. Retrieval and snapshot generation belong in an authorized non-browser process; no GitHub Actions workflow or public backend is assumed by this specification.

The cited API policy is an access/usage policy, not a blanket data-redistribution licence. World3D does not infer a licence from the fact that the API is publicly accessible. Before publishing a derived or redistributed dataset, record and review the applicable source terms and any dataset-specific attribution or redistribution conditions. Preserve the API response signature/version, exact request parameters, retrieval timestamp, target identifiers, epoch, frame, units, transformations and uncertainty information where supplied. If any of these cannot be established, do not label the snapshot verified or current.

**Source register entry:** NASA/JPL Solar System Dynamics, *Horizons API documentation*, version 1.3 (June 2025), https://ssd-api.jpl.nasa.gov/doc/horizons.html — API request/response contract and ephemeris output types; NASA/JPL, *Horizons System manual*, version 4.98e (25 August 2026), https://ssd.jpl.nasa.gov/horizons/manual.html — system scope and scientific usage; NASA/JPL, *SSD/CNEOS API documentation and usage policy*, https://ssd-api.jpl.nasa.gov/doc/index.php — API availability, version checking and website-embedding constraints.


## Horizons JSON response integrity — 2026-12-27

The manual acquisition client now requests format=json rather than parsing the text wrapper directly. The JSON contract exposes signature.version, signature.source, the result text and an optional API-level error field. The client accepts only the documented API version 1.3 and source string NASA/JPL Horizons API, rejects a populated error field, and then parses exactly one vector row between $$SOE and $$EOE. A changed API version is a hard failure, not a reason to guess at a new layout.

This is source-contract hardening only. No live response has been inspected in this execution, so actual response compatibility and vector values remain unverified. The documented JSON response contract is described in the [NASA/JPL Horizons API documentation, Data Output section](https://ssd-api.jpl.nasa.gov/doc/horizons.html#data-output). API version 1.3 is the documentation version (June 2025), not a version independently confirmed from a live response. Public API access does not itself establish redistribution permission for a derived dataset.
