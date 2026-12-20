/**
 * Validation boundary for versioned, synchronized JPL Horizons vector snapshots.
 * This module does not fetch data and never substitutes approximate positions.
 */

const HORIZONS_API = "https://ssd.jpl.nasa.gov/api/horizons.api";
const REQUIRED_FRAME = Object.freeze({ origin: "500@10", reference: "ICRF", plane: "equatorial", timeScale: "TDB" });

function finiteVector(value, length, label) {
  if (!Array.isArray(value) || value.length !== length || !value.every(Number.isFinite)) {
    throw new TypeError(`${label} must contain exactly ${length} finite numbers`);
  }
  return Object.freeze([...value]);
}

/** Validate and freeze a complete single-epoch heliocentric vector snapshot. */
export function validateEphemerisSnapshot(snapshot, { requiredBodies = [] } = {}) {
  if (!snapshot || typeof snapshot !== "object" || Array.isArray(snapshot)) {
    throw new TypeError("An ephemeris snapshot object is required");
  }
  if (snapshot.schemaVersion !== 1) throw new RangeError("Unsupported ephemeris snapshot schemaVersion");
  if (snapshot.source?.provider !== "NASA/JPL Horizons" || snapshot.source?.api !== HORIZONS_API) {
    throw new TypeError("Snapshot source must identify the NASA/JPL Horizons API");
  }
  if (typeof snapshot.source.query !== "string" || snapshot.source.query.trim().length === 0) {
    throw new TypeError("The original Horizons query must be recorded");
  }
  if (typeof snapshot.generatedAt !== "string" || !Number.isFinite(Date.parse(snapshot.generatedAt))) {
    throw new TypeError("generatedAt must be an ISO timestamp");
  }
  if (!snapshot.epoch || !Number.isFinite(snapshot.epoch.jdTdb) || typeof snapshot.epoch.isoUtc !== "string"
      || !Number.isFinite(Date.parse(snapshot.epoch.isoUtc))) {
    throw new TypeError("A valid common epoch (JD TDB and UTC representation) is required");
  }
  const utcJulianDate = Date.parse(snapshot.epoch.isoUtc) / 86_400_000 + 2_440_587.5;
  if (Math.abs(utcJulianDate - snapshot.epoch.jdTdb) > 0.002) {
    throw new RangeError("epoch.jdTdb and epoch.isoUtc do not describe the same instant within the TDB-UTC tolerance");
  }
  for (const [key, expected] of Object.entries(REQUIRED_FRAME)) {
    if (snapshot.frame?.[key] !== expected) throw new RangeError(`Unsupported or missing frame.${key}; expected ${expected}`);
  }
  if (snapshot.units?.position !== "km" || snapshot.units?.velocity !== "km/s") {
    throw new RangeError("Vector units must be km and km/s");
  }
  if (!Array.isArray(snapshot.bodies) || snapshot.bodies.length === 0) {
    throw new TypeError("At least one body vector is required");
  }
  const ids = new Set();
  const bodies = snapshot.bodies.map((body) => {
    if (!body || typeof body.id !== "string" || !body.id.trim()) throw new TypeError("Every body requires a stable id");
    if (ids.has(body.id)) throw new RangeError(`Duplicate body id: ${body.id}`);
    ids.add(body.id);
    if (typeof body.target !== "string" || !body.target.trim()) throw new TypeError(`${body.id} requires a Horizons target identifier`);
    return Object.freeze({
      id: body.id,
      target: body.target,
      positionKm: finiteVector(body.positionKm, 3, `${body.id}.positionKm`),
      velocityKmS: finiteVector(body.velocityKmS, 3, `${body.id}.velocityKmS`)
    });
  });
  for (const id of requiredBodies) if (!ids.has(id)) throw new RangeError(`Required body missing from common-epoch snapshot: ${id}`);

  return Object.freeze({
    schemaVersion: 1,
    source: Object.freeze({ provider: snapshot.source.provider, api: snapshot.source.api, query: snapshot.source.query }),
    generatedAt: new Date(snapshot.generatedAt).toISOString(),
    epoch: Object.freeze({ jdTdb: snapshot.epoch.jdTdb, isoUtc: new Date(snapshot.epoch.isoUtc).toISOString() }),
    frame: REQUIRED_FRAME,
    units: Object.freeze({ position: "km", velocity: "km/s" }),
    bodies: Object.freeze(bodies)
  });
}

export { HORIZONS_API, REQUIRED_FRAME };
