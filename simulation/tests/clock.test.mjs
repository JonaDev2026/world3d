import test from "node:test";
import assert from "node:assert/strict";
import { DAY_DURATION_MS, accumulateElapsed, calculateCatchUp } from "../clock.mjs";

test("il recupero converte il tempo trascorso in giorni interi e resto", () => {
  assert.deepEqual(calculateCatchUp(1000, 31_500), {
    days: 3, remainderMs: 500, elapsedMs: 30_500
  });
});

test("il recupero non avanza il mondo se l'orologio torna indietro", () => {
  assert.deepEqual(calculateCatchUp(5000, 1000), { days: 0, remainderMs: 0, elapsedMs: 0 });
});

test("il resto viene conservato tra più intervalli", () => {
  const first = accumulateElapsed(7000, 4000);
  assert.deepEqual(first, { days: 1, remainderMs: 1000 });
  assert.deepEqual(accumulateElapsed(first.remainderMs, 9000), { days: 1, remainderMs: 0 });
});

test("la durata del giorno è configurabile senza perdere precisione", () => {
  assert.deepEqual(calculateCatchUp(0, 25_000, 5000), { days: 5, remainderMs: 0, elapsedMs: 25_000 });
  assert.equal(DAY_DURATION_MS, 10_000);
});

test("input temporali non validi vengono rifiutati", () => {
  assert.throws(() => calculateCatchUp(Number.NaN, 1000), /finito/);
  assert.throws(() => calculateCatchUp(-1, 1000), /non possono essere negativi/);
  assert.throws(() => calculateCatchUp(0, -1), /non possono essere negativi/);
  assert.throws(() => accumulateElapsed(-1, 1000), /normalizzato/);
  assert.throws(() => accumulateElapsed(0, -1), /negativo/);
  assert.throws(() => accumulateElapsed(0, 1, 0), /positiva/);
});

test("un recupero eccessivo viene rifiutato invece di troncare silenziosamente il tempo", () => {
  assert.throws(() => calculateCatchUp(0, 10_000 * 3_650_001), /limite di sicurezza/);
});


test("l'accumulo rifiuta la somma di intervalli finiti che causa overflow", () => {
  assert.throws(() => accumulateElapsed(Number.MAX_VALUE / 2, Number.MAX_VALUE / 2), /limite numerico/);
  assert.throws(() => accumulateElapsed(1, Number.MAX_VALUE), /limite numerico/);
});
