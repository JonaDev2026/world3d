import test from "node:test";
import assert from "node:assert/strict";
import {
  advanceDays,
  assertWorldInvariants,
  createWorld,
  deserializeWorld,
  serializeWorld,
  worldSummary
} from "../engine.mjs";
import { pendingCivilJusticeParticipants } from "../civil-justice.mjs";

function prepareWorld(seed) {
  const world = createWorld({ seed, population: 24 });
  const settlement = world.settlements[0];
  settlement.resources.food = 1_000_000;
  settlement.resources.water = 1_000_000;
  for (const id of settlement.governance.councilMemberIds) {
    const person = world.people.find((candidate) => candidate.id === id);
    person.culture.cooperation = 1;
    person.skills.leadership = 1;
  }
  const ordered = [...world.people].sort((a, b) => a.wealth - b.wealth || a.id - b.id);
  ordered[0].wealth = 0;
  ordered[0].culture.cooperation = 1;
  ordered[0].culture.curiosity = 1;
  ordered.at(-1).wealth = 50;
  ordered.at(-1).culture.cooperation = 1;
  ordered.at(-1).skills.leadership = 1;
  return world;
}

test("la creazione del mondo inizializza il registro civile e le invarianti lo verificano", () => {
  const world = createWorld({ seed: "civil-engine-init", population: 12 });
  assert.equal(world.schemaVersion, 10);
  assert.equal(world.settlements[0].governance.civilJustice.schemaVersion, 1);
  assert.equal(worldSummary(world).civilDisputesPending, 0);
  assertWorldInvariants(world);
});

test("l'avanzamento annuale integra legge e contratti nel motore principale", () => {
  const world = prepareWorld("civil-engine-annual");
  advanceDays(world, 367);
  const state = world.settlements[0].governance.civilJustice;
  assert.equal(state.lastProcessedYear, 1);
  assert.equal(state.laws.length, 1);
  assert.equal(state.contracts.length, 1);
  assert.equal(worldSummary(world).civilContractsActive, 1);
  assert.ok(pendingCivilJusticeParticipants(world.settlements[0]).length === 2);
  assertWorldInvariants(world);
});

test("la simulazione resta deterministica attraverso salvataggio e ripristino", () => {
  const whole = prepareWorld("civil-engine-checkpoint");
  const split = prepareWorld("civil-engine-checkpoint");
  advanceDays(whole, 367);
  advanceDays(split, 367);
  const restored = deserializeWorld(serializeWorld(split));
  advanceDays(whole, 1_100);
  advanceDays(restored, 1_100);
  assert.equal(serializeWorld(restored), serializeWorld(whole));
  assertWorldInvariants(restored);
});

test("i checkpoint schema 8 vengono migrati aggiungendo i registri civili vuoti", () => {
  const world = createWorld({ seed: "civil-engine-migration", population: 12 });
  const legacy = JSON.parse(serializeWorld(world));
  legacy.schemaVersion = 8;
  for (const settlement of legacy.settlements) delete settlement.governance.civilJustice;
  const restored = deserializeWorld(JSON.stringify(legacy));
  assert.equal(restored.schemaVersion, 10);
  assert.deepEqual(restored.settlements[0].governance.civilJustice.contracts, []);
  assert.deepEqual(restored.settlements[0].governance.civilJustice.disputes, []);
  assertWorldInvariants(restored);
});
