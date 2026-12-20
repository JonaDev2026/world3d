import test from "node:test";
import assert from "node:assert/strict";
import { validateEphemerisSnapshot, HORIZONS_API } from "../ephemeris-snapshot.mjs";

const valid = () => ({
  schemaVersion: 1,
  source: { provider: "NASA/JPL Horizons", api: HORIZONS_API, query: "EPHEM_TYPE=V; CENTER=500@10; REF_PLANE=FRAME; TIME_TYPE=TDB" },
  generatedAt: "2026-12-20T09:00:00Z",
  epoch: { jdTdb: 2461394.5, isoUtc: "2026-12-20T00:00:00Z" },
  frame: { origin: "500@10", reference: "ICRF", plane: "equatorial", timeScale: "TDB" },
  units: { position: "km", velocity: "km/s" },
  bodies: [
    { id: "earth", target: "399", positionKm: [1, 2, 3], velocityKmS: [4, 5, 6] },
    { id: "moon", target: "301", positionKm: [7, 8, 9], velocityKmS: [1, 2, 3] }
  ]
});

test("accepts and freezes a complete common-epoch Horizons snapshot", () => {
  const result = validateEphemerisSnapshot(valid(), { requiredBodies: ["earth", "moon"] });
  assert.equal(result.bodies.length, 2);
  assert.equal(result.frame.origin, "500@10");
  assert.equal(Object.isFrozen(result.bodies[0].positionKm), true);
});

test("rejects unsupported schema, source, frame and units", () => {
  for (const mutate of [
    (s) => { s.schemaVersion = 2; },
    (s) => { s.source.api = "https://example.invalid"; },
    (s) => { s.frame.timeScale = "UTC"; },
    (s) => { s.units.position = "AU"; }
  ]) {
    const sample = valid(); mutate(sample);
    assert.throws(() => validateEphemerisSnapshot(sample));
  }
});

test("rejects missing required bodies, duplicates and malformed vectors", () => {
  assert.throws(() => validateEphemerisSnapshot(valid(), { requiredBodies: ["mars"] }), /Required body missing/);
  const duplicate = valid(); duplicate.bodies.push({ ...duplicate.bodies[0] });
  assert.throws(() => validateEphemerisSnapshot(duplicate), /Duplicate body/);
  const malformed = valid(); malformed.bodies[0].positionKm = [1, 2, Infinity];
  assert.throws(() => validateEphemerisSnapshot(malformed), /finite numbers/);
});

test("rejects invalid epoch and incomplete provenance", () => {
  const noEpoch = valid(); noEpoch.epoch.jdTdb = NaN;
  assert.throws(() => validateEphemerisSnapshot(noEpoch), /common epoch/);
  const noQuery = valid(); noQuery.source.query = "  ";
  assert.throws(() => validateEphemerisSnapshot(noQuery), /original Horizons query/);
  const mismatchedEpoch = valid(); mismatchedEpoch.epoch.jdTdb += 1;
  assert.throws(() => validateEphemerisSnapshot(mismatchedEpoch), /same instant/);
});
