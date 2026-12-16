/**
 * Deterministic two-body orbital mechanics and first-order stellar forcing.
 *
 * Scope: idealized heliocentric Kepler orbits, not a high-precision ephemeris.
 * Orbital elements are approximate reference values from the NASA/NSSDC
 * Planetary Fact Sheet. The caller supplies mean anomaly, so this module does
 * not pretend that all bodies share a real, synchronized epoch.
 *
 * Sources:
 * - https://nssdc.gsfc.nasa.gov/planetary/factsheet/
 * - https://nssdc.gsfc.nasa.gov/planetary/factsheet/fact_notes.html
 * - https://nssdc.gsfc.nasa.gov/planetary/factsheet/planetfact_notes.html
 */

export const ASTRONOMICAL_UNIT_KM = 149_597_870.7;
export const SOLAR_FLUX_AT_1_AU_W_M2 = 1361;
export const STEFAN_BOLTZMANN_W_M2_K4 = 5.670374419e-8;
export const SOLAR_LUMINOSITY_W = 3.828e26;

const FACT_SHEET_SOURCE = "https://nssdc.gsfc.nasa.gov/planetary/factsheet/";

const body = (id, name, meanDistanceMillionKm, eccentricity, siderealPeriodDays, kind = "planet") =>
  Object.freeze({
    id,
    name,
    kind,
    semimajorAxisAu: meanDistanceMillionKm * 1_000_000 / ASTRONOMICAL_UNIT_KM,
    eccentricity,
    siderealPeriodDays,
    source: FACT_SHEET_SOURCE
  });

/**
 * Approximate reference catalogue. "Mean distance" in the source is used as
 * the semimajor-axis approximation; values are not a precision ephemeris.
 */
export const SOLAR_SYSTEM_BODIES = Object.freeze([
  body("mercury", "Mercury", 57.9, 0.206, 88.0),
  body("venus", "Venus", 108.2, 0.007, 224.7),
  body("earth", "Earth", 149.6, 0.017, 365.2),
  body("mars", "Mars", 228.0, 0.094, 687.0),
  body("jupiter", "Jupiter", 778.5, 0.049, 4331),
  body("saturn", "Saturn", 1432.0, 0.052, 10747),
  body("uranus", "Uranus", 2867.0, 0.047, 30589),
  body("neptune", "Neptune", 4515.0, 0.010, 59800),
  body("pluto", "Pluto", 5906.4, 0.244, 90560, "dwarf-planet")
]);

function assertFinite(value, label) {
  if (!Number.isFinite(value)) throw new TypeError(`${label} must be a finite number`);
}

function assertOrbit(orbit) {
  if (!orbit || typeof orbit !== "object") throw new TypeError("An orbital body is required");
  assertFinite(orbit.semimajorAxisAu, "semimajorAxisAu");
  assertFinite(orbit.eccentricity, "eccentricity");
  assertFinite(orbit.siderealPeriodDays, "siderealPeriodDays");
  if (orbit.semimajorAxisAu <= 0) throw new RangeError("semimajorAxisAu must be positive");
  if (orbit.eccentricity < 0 || orbit.eccentricity >= 1) {
    throw new RangeError("Only bound elliptical orbits (0 <= eccentricity < 1) are supported");
  }
  if (orbit.siderealPeriodDays <= 0) throw new RangeError("siderealPeriodDays must be positive");
}

/**
 * Solve Kepler's equation M = E - e sin(E) for an elliptical orbit.
 * Angles are in radians.
 */
export function solveKeplerEquation(meanAnomalyRad, eccentricity, tolerance = 1e-13) {
  assertFinite(meanAnomalyRad, "meanAnomalyRad");
  assertFinite(eccentricity, "eccentricity");
  assertFinite(tolerance, "tolerance");
  if (eccentricity < 0 || eccentricity >= 1) {
    throw new RangeError("eccentricity must satisfy 0 <= e < 1");
  }
  if (tolerance <= 0) throw new RangeError("tolerance must be positive");

  const twoPi = 2 * Math.PI;
  const mean = ((meanAnomalyRad % twoPi) + twoPi) % twoPi;
  let eccentricAnomaly = eccentricity < 0.8 ? mean : Math.PI;

  for (let iteration = 0; iteration < 64; iteration += 1) {
    const residual = eccentricAnomaly - eccentricity * Math.sin(eccentricAnomaly) - mean;
    const derivative = 1 - eccentricity * Math.cos(eccentricAnomaly);
    const correction = residual / derivative;
    eccentricAnomaly -= correction;
    if (Math.abs(correction) <= tolerance) {
      return ((eccentricAnomaly % twoPi) + twoPi) % twoPi;
    }
  }

  throw new Error("Kepler solver did not converge");
}

/**
 * Return the two-body orbital state for a supplied mean anomaly.
 * The angle reference is periapsis (M = 0); no real-world epoch is implied.
 */
export function orbitalStateAtMeanAnomaly(orbit, meanAnomalyRad) {
  assertOrbit(orbit);
  const eccentricAnomalyRad = solveKeplerEquation(meanAnomalyRad, orbit.eccentricity);
  const { semimajorAxisAu: a, eccentricity: e, siderealPeriodDays } = orbit;
  const distanceAu = a * (1 - e * Math.cos(eccentricAnomalyRad));
  const rawTrueAnomalyRad = 2 * Math.atan2(
    Math.sqrt(1 + e) * Math.sin(eccentricAnomalyRad / 2),
    Math.sqrt(1 - e) * Math.cos(eccentricAnomalyRad / 2)
  );
  const trueAnomalyRad = (rawTrueAnomalyRad + 2 * Math.PI) % (2 * Math.PI);

  return Object.freeze({
    meanAnomalyRad: ((meanAnomalyRad % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI),
    eccentricAnomalyRad,
    trueAnomalyRad,
    distanceAu,
    meanMotionRadPerDay: (2 * Math.PI) / siderealPeriodDays
  });
}

/** Stellar irradiance at distance, scaled to solar luminosity. */
export function incidentStellarFlux(distanceAu, stellarLuminositySolar = 1) {
  assertFinite(distanceAu, "distanceAu");
  assertFinite(stellarLuminositySolar, "stellarLuminositySolar");
  if (distanceAu <= 0) throw new RangeError("distanceAu must be positive");
  if (stellarLuminositySolar <= 0) throw new RangeError("stellarLuminositySolar must be positive");
  return SOLAR_FLUX_AT_1_AU_W_M2 * stellarLuminositySolar / (distanceAu ** 2);
}

/**
 * Idealized effective radiating temperature in kelvin.
 * Assumptions: spherical body, uniform redistribution, Bond albedo supplied,
 * no greenhouse effect, no internal heat and no atmospheric dynamics.
 * This is not a predicted surface temperature.
 */
export function effectiveRadiatingTemperatureK(distanceAu, bondAlbedo, stellarLuminositySolar = 1) {
  assertFinite(bondAlbedo, "bondAlbedo");
  if (bondAlbedo < 0 || bondAlbedo > 1) {
    throw new RangeError("bondAlbedo must be between 0 and 1");
  }
  const absorbedMeanFlux = incidentStellarFlux(distanceAu, stellarLuminositySolar)
    * (1 - bondAlbedo) / 4;
  return (absorbedMeanFlux / STEFAN_BOLTZMANN_W_M2_K4) ** 0.25;
}
