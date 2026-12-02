import test from "node:test";
import assert from "node:assert/strict";
import {
  advanceCriminalJustice,
  ensureCriminalJustice
} from "../criminal-justice.mjs";
import {
  advanceDays,
  assertWorldInvariants,
  createWorld,
  deserializeWorld,
  serializeWorld,
  worldSummary
} from "../engine.mjs";

function configureCouncil(world, cooperation, leadership) {
  const settlement = world.settlements[0];
  const residents = world.people.filter((person) => person.alive && person.settlementId === settlement.id);
  const eligibleResidents = residents.filter((person) => person.ageDays >= 18 * 365.2425);
  settlement.governance.councilMemberIds = eligibleResidents.slice(0, 3).map((person) => person.id);
  for (const id of settlement.governance.councilMemberIds) {
    const member = residents.find((person) => person.id === id);
    member.culture.cooperation = cooperation;
    member.skills.leadership = leadership;
  }
  return { settlement, residents };
}

function createHighPressureWorld(seed) {
  const world = createWorld({ seed, population: 16 });
  world.day = 366;
  const { settlement, residents } = configureCouncil(world, 1, 1);
  settlement.governance.publicOrder = 0.1;
  for (const person of residents) {
    person.needs.food = 95;
    person.needs.water = 95;
    person.wealth = 10;
  }
  residents[0].wealth = 0;
  residents[0].culture.cooperation = 0;
  residents[1].wealth = 100;
  const state = ensureCriminalJustice(world, settlement);
  state.rngState = 1;
  return { world, settlement, residents, state };
}

test("il consiglio approva la norma penale con una maggioranza favorevole", () => {
  const world = createWorld({ seed: "criminal-law", population: 16 });
  world.day = 366;
  const { settlement, residents } = configureCouncil(world, 1, 1);
  for (const person of residents) {
    person.needs.food = 10;
    person.needs.water = 10;
    person.wealth = 5;
  }
  advanceCriminalJustice(world, settlement, residents);
  const law = settlement.governance.criminalJustice.laws.find((item) => item.code === "furto_e_restituzione");
  assert.ok(law?.active);
  assert.ok(law.votes.every((vote) => vote.inFavor));
  assert.ok(world.events.some((event) => event.type === "legge_penale_approvata"));
  assert.equal(worldSummary(world).criminalCasesPending, 0);
  assertWorldInvariants(world);
});

test("un furto patrimoniale produce un procedimento e una restituzione senza creare denaro", () => {
  const { world, settlement, residents, state } = createHighPressureWorld("criminal-theft");
  const wealthBefore = residents.reduce((sum, person) => sum + person.wealth, 0);
  advanceCriminalJustice(world, settlement, residents);
  const justiceCase = state.cases[0];
  assert.ok(justiceCase);
  assert.equal(justiceCase.offenderId, residents[0].id);
  assert.equal(justiceCase.victimId, residents[1].id);
  assert.equal(justiceCase.status, "condannato");
  assert.ok(justiceCase.resolution.restitution > 0);
  assert.equal(residents.reduce((sum, person) => sum + person.wealth, 0), wealthBefore);
  assert.ok(world.events.some((event) => event.type === "procedimento_penale_aperto"));
  assert.ok(world.events.some((event) => event.type === "sentenza_penale"));
  assert.equal(worldSummary(world).criminalCasesResolved, 1);
  assertWorldInvariants(world);
});

test("senza maggioranza legislativa il procedimento resta pendente e viene definito dopo l'approvazione", () => {
  const { world, settlement, residents, state } = createHighPressureWorld("criminal-pending");
  for (const id of settlement.governance.councilMemberIds) {
    const member = residents.find((person) => person.id === id);
    member.culture.cooperation = 0;
    member.skills.leadership = 0;
  }
  advanceCriminalJustice(world, settlement, residents);
  assert.equal(state.laws.length, 0);
  assert.equal(state.cases.length, 1);
  assert.equal(state.cases[0].status, "in_attesa_di_legge");

  for (const id of settlement.governance.councilMemberIds) {
    const member = residents.find((person) => person.id === id);
    member.culture.cooperation = 1;
    member.skills.leadership = 1;
  }
  for (const person of residents) {
    person.needs.food = 10;
    person.needs.water = 10;
  }
  world.day = 731;
  advanceCriminalJustice(world, settlement, residents);
  assert.equal(state.cases[0].status, "condannato");
  assert.equal(worldSummary(world).criminalCasesPending, 0);
  assertWorldInvariants(world);
});

test("l'avanzamento annuale del motore richiama la giustizia penale", () => {
  const world = createWorld({ seed: "criminal-engine-hook", population: 4 });
  const settlement = world.settlements[0];
  const residents = world.people.filter((person) => person.alive && person.settlementId === settlement.id);
  const leader = residents.find((person) => person.ageDays >= 18 * 365.2425);
  assert.ok(leader, "il test richiede almeno un consigliere adulto");
  settlement.governance.councilMemberIds = [leader.id];
  for (const person of residents) {
    person.needs.food = 100;
    person.needs.water = 100;
    person.skills.gathering = 0;
    person.wealth = 10;
  }
  leader.culture.cooperation = 1;
  leader.skills.leadership = 1;
  residents[2].wealth = 0;
  residents[2].culture.cooperation = 0;
  residents[3].wealth = 100;
  residents[3].culture.cooperation = 1;
  settlement.resources.food = 0;
  settlement.resources.water = 0;
  ensureCriminalJustice(world, settlement).rngState = 1;
  world.day = 366;

  advanceDays(world, 1);

  const state = settlement.governance.criminalJustice;
  assert.equal(state.lastProcessedYear, 1);
  assert.equal(state.cases.length, 1);
  assert.equal(state.cases[0].status, "condannato");
  assert.ok(world.events.some((event) => event.type === "sentenza_penale"));
  assertWorldInvariants(world);
});

test("l'elaborazione annuale è idempotente e il checkpoint conserva il generatore penale", () => {
  const first = createHighPressureWorld("criminal-checkpoint");
  const second = createHighPressureWorld("criminal-checkpoint");
  advanceCriminalJustice(first.world, first.settlement, first.residents);
  advanceCriminalJustice(second.world, second.settlement, second.residents);
  const checkpoint = serializeWorld(first.world);
  assert.equal(serializeWorld(second.world), checkpoint);
  advanceCriminalJustice(first.world, first.settlement, first.residents);
  assert.equal(serializeWorld(first.world), checkpoint);
  const restored = deserializeWorld(checkpoint);
  assert.equal(serializeWorld(restored), checkpoint);
  assertWorldInvariants(restored);
});

test("uno snapshot dello schema 7 viene migrato allo schema corrente", () => {
  const world = createWorld({ seed: "criminal-migration", population: 12 });
  const legacy = JSON.parse(serializeWorld(world));
  legacy.schemaVersion = 7;
  for (const settlement of legacy.settlements) delete settlement.governance.criminalJustice;
  const restored = deserializeWorld(JSON.stringify(legacy));
  assert.equal(restored.schemaVersion, 10);
  assert.equal(restored.settlements[0].governance.criminalJustice.nextCaseId, 1);
  assertWorldInvariants(restored);
});
