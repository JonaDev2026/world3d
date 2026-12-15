import test from "node:test";
import assert from "node:assert/strict";
import { createWorld, advanceDays, calendarDate, serializeWorld } from "../engine.mjs";
import { assertGeopoliticsInvariants, ensureGeopolitics } from "../geopolitics.mjs";

function advanceExpected(world, days) {
  ensureGeopolitics(world);
  let completed = 0;
  while (completed < days) {
    const date = calendarDate(world.day);
    const daysInYear = date.year % 4 === 0 && (date.year % 100 !== 0 || date.year % 400 === 0) ? 366 : 365;
    const chunk = Math.min(30, days - completed, daysInYear - date.dayOfYear);
    advanceDays(world, chunk);
    completed += chunk;
    assertGeopoliticsInvariants(world);
  }
}

const listeners = new Set();
globalThis.self = globalThis;
globalThis.postMessage = (message) => {
  for (const listener of listeners) listener(message);
};
await import("../worker.mjs");

function dispatch(expectedType, data) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      listeners.delete(listener);
      reject(new Error(`Timeout in attesa di ${expectedType}`));
    }, 15_000);
    const listener = (message) => {
      if (message.type === "error" && expectedType !== "error") {
        clearTimeout(timeout);
        listeners.delete(listener);
        reject(new Error(message.message));
        return;
      }
      if (message.type === expectedType
          && (message.requestId ?? null) === (data.requestId ?? null)) {
        clearTimeout(timeout);
        listeners.delete(listener);
        resolve(message);
      }
    };
    listeners.add(listener);
    self.onmessage({ data });
  });
}

test("il Worker avanza a blocchi, crea checkpoint e recupera giorni offline in modo deterministico", async () => {
  const seed = "worker-deterministic-checkpoint";
  const ready = await dispatch("ready", { type: "init", seed, population: 24 });
  assert.equal(ready.view.summary.day, 0);
  assert.equal(ready.view.capabilities.diplomacyAndWar, "basic");
  assert.equal(ready.view.capabilities.councilElections, true);
  assert.ok(ready.view.settlements[0].politics.nextElectionDay > ready.view.summary.day);
  assert.equal(ready.view.diplomacy.summary.relations, 0);

  const advanced = await dispatch("advanced", { type: "advance", days: 65, requestId: 1 });
  assert.equal(advanced.view.summary.day, 65);
  const snapshot = await dispatch("snapshot", { type: "snapshot", requestId: 2 });

  const expected = createWorld({ seed, population: 24 });
  advanceExpected(expected, 65);
  assert.equal(snapshot.serialized, serializeWorld(expected));

  const restored = await dispatch("ready", {
    type: "init", snapshot: snapshot.serialized, elapsedDays: 5
  });
  assert.equal(restored.recoveredDays, 5);
  assert.equal(restored.view.summary.day, 70);
  const restoredSnapshot = await dispatch("snapshot", { type: "snapshot", requestId: 3 });
  advanceExpected(expected, 5);
  assert.equal(restoredSnapshot.serialized, serializeWorld(expected));
});

test("un intervallo di recupero oltre il limite viene rifiutato senza corrompere il mondo", async () => {
  const ready = await dispatch("ready", { type: "init", seed: "worker-limit", population: 12 });
  assert.equal(ready.view.summary.day, 0);
  const error = await dispatch("error", { type: "advance", days: 3_650_001, requestId: 4 });
  assert.match(error.message, /non valido/);
  const snapshot = await dispatch("snapshot", { type: "snapshot", requestId: 5 });
  assert.equal(JSON.parse(snapshot.serialized).day, 0);
});


test("un recupero non valido non sostituisce il mondo già caricato nel Worker", async () => {
  const ready = await dispatch("ready", { type: "init", seed: "worker-init-guard", population: 12 });
  const before = await dispatch("snapshot", { type: "snapshot", requestId: 6 });
  assert.equal(ready.view.summary.day, 0);

  const error = await dispatch("error", {
    type: "init", snapshot: before.serialized, elapsedDays: 1.5
  });
  assert.match(error.message, /recupero non valido/);

  const after = await dispatch("snapshot", { type: "snapshot", requestId: 7 });
  assert.equal(after.serialized, before.serialized);
});
