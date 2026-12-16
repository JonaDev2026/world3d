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
