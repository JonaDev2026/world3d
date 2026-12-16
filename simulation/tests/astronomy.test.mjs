import test from "node:test";
import assert from "node:assert/strict";
import {
  SOLAR_SYSTEM_BODIES,
  effectiveRadiatingTemperatureK,
  incidentStellarFlux,
  orbitalStateAtMeanAnomaly,
  solveKeplerEquation
} from "../astronomy.mjs";

test("il catalogo contiene gli otto pianeti e Plutone come pianeta nano", () => {
  assert.equal(SOLAR_SYSTEM_BODIES.length, 9);
  assert.deepEqual(SOLAR_SYSTEM_BODIES.map((entry) => entry.id), [
    "mercury", "venus", "earth", "mars", "jupiter", "saturn", "uranus", "neptune", "pluto"
  ]);
  assert.equal(SOLAR_SYSTEM_BODIES.at(-1).kind, "dwarf-planet");
  assert.ok(SOLAR_SYSTEM_BODIES.every((entry) => entry.semimajorAxisAu > 0
    && entry.eccentricity >= 0 && entry.eccentricity < 1
    && entry.siderealPeriodDays > 0 && entry.source.startsWith("https://")));
});

test("il risolutore soddisfa l'equazione di Keplero anche per orbite eccentriche", () => {
  for (const eccentricity of [0, 0.017, 0.206, 0.7, 0.9, 0.99]) {
    for (const meanAnomaly of [0, 0.2, 1.7, Math.PI, 5.8]) {
      const eccentricAnomaly = solveKeplerEquation(meanAnomaly, eccentricity);
      const normalizedMean = ((meanAnomaly % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
      const residual = eccentricAnomaly - eccentricity * Math.sin(eccentricAnomaly) - normalizedMean;
      assert.ok(Math.abs(residual) < 1e-11, `residuo ${residual} per e=${eccentricity}, M=${meanAnomaly}`);
    }
  }
});

test("un'orbita circolare mantiene raggio costante", () => {
  const orbit = { semimajorAxisAu: 2, eccentricity: 0, siderealPeriodDays: 100 };
  for (const meanAnomaly of [0, 0.5, Math.PI, 5.5]) {
    assert.ok(Math.abs(orbitalStateAtMeanAnomaly(orbit, meanAnomaly).distanceAu - 2) < 1e-12);
  }
});

test("l'orbita ellittica restituisce perielio e afelio corretti", () => {
  const orbit = { semimajorAxisAu: 1.5, eccentricity: 0.2, siderealPeriodDays: 500 };
  const perihelion = orbitalStateAtMeanAnomaly(orbit, 0);
  const aphelion = orbitalStateAtMeanAnomaly(orbit, Math.PI);
  assert.ok(Math.abs(perihelion.distanceAu - 1.2) < 1e-12);
  assert.ok(Math.abs(aphelion.distanceAu - 1.8) < 1e-12);
  assert.ok(Math.abs(perihelion.meanMotionRadPerDay - (2 * Math.PI / 500)) < 1e-12);
});

test("l'irraggiamento segue la legge dell'inverso del quadrato", () => {
  const atOneAu = incidentStellarFlux(1);
  assert.equal(atOneAu, 1361);
  assert.equal(incidentStellarFlux(2), atOneAu / 4);
  assert.equal(incidentStellarFlux(1, 2), atOneAu * 2);
});

test("la temperatura radiativa diminuisce con albedo maggiore e distanza maggiore", () => {
  const reference = effectiveRadiatingTemperatureK(1, 0.3);
  assert.ok(reference > 0);
  assert.ok(effectiveRadiatingTemperatureK(1, 0.6) < reference);
  assert.ok(effectiveRadiatingTemperatureK(2, 0.3) < reference);
});

test("gli input fisicamente non validi vengono rifiutati", () => {
  assert.throws(() => solveKeplerEquation(0, 1), RangeError);
  assert.throws(() => orbitalStateAtMeanAnomaly({ semimajorAxisAu: 1, eccentricity: 1, siderealPeriodDays: 1 }, 0), RangeError);
  assert.throws(() => incidentStellarFlux(0), RangeError);
  assert.throws(() => effectiveRadiatingTemperatureK(1, 1.1), RangeError);
});
