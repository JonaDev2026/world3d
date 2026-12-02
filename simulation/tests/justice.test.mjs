import test from "node:test";
import assert from "node:assert/strict";
import {
  SIMULATION_CAPABILITIES,
  advanceDays,
  assertWorldInvariants,
  createWorld,
  deserializeWorld,
  historySince,
  serializeWorld,
  worldSummary
} from "../engine.mjs";

function makePair(world, firstId = 1, secondId = 2) {
  const first = world.people.find((person) => person.id === firstId);
  const second = world.people.find((person) => person.id === secondId);
  if (first.partnerId !== null) world.people.find((person) => person.id === first.partnerId).partnerId = null;
  if (second.partnerId !== null) world.people.find((person) => person.id === second.partnerId).partnerId = null;
  first.partnerId = second.id;
  second.partnerId = first.id;
  return [first, second];
}

function supportSuccessionLaw(world) {
  const settlement = world.settlements[0];
  for (const id of settlement.governance.councilMemberIds) {
    const member = world.people.find((person) => person.id === id);
    member.culture.cooperation = 1;
    member.skills.leadership = 1;
  }
  settlement.resources.food = 100000;
  settlement.resources.water = 100000;
  for (const person of world.people) person.health = 100;
}

test("il consiglio approva la norma successoria con una maggioranza favorevole", () => {
  const world = createWorld({ seed: "law-vote", population: 16 });
  supportSuccessionLaw(world);
  world.day = 366;
  advanceDays(world, 1);

  const law = world.settlements[0].governance.laws.find((item) => item.code === "successione_familiare");
  assert.ok(law);
  assert.equal(law.active, true);
  assert.ok(law.votes.length > 0);
  assert.ok(law.votes.every((vote) => vote.inFavor));
  assert.ok(historySince(world, 0).some((event) => event.type === "legge_approvata"));
  assert.equal(SIMULATION_CAPABILITIES.lawsAndJustice, "basic");
  assertWorldInvariants(world);
});

test("la successione distribuisce il patrimonio agli eredi accertati", () => {
  const world = createWorld({ seed: "inheritance-distribution", population: 16 });
  const settlement = world.settlements[0];
  supportSuccessionLaw(world);
  const [deceased, partner] = makePair(world);
  const previousWealth = partner.wealth;
  world.day = 366;
  advanceDays(world, 1);
  deceased.wealth = 12;
  deceased.health = 0;
  advanceDays(world, 1);

  const justiceCase = settlement.governance.justiceCases.find((item) => item.deceasedPersonId === deceased.id);
  assert.ok(justiceCase);
  assert.equal(justiceCase.status, "risolta");
  assert.ok(justiceCase.resolution.recipientIds.includes(partner.id));
  assert.ok(partner.wealth > previousWealth);
  assert.equal(deceased.wealth, 0);
  assert.ok(historySince(world, 366).some((event) =>
    event.type === "sentenza_successoria" && event.personIds.includes(deceased.id)));
  assert.equal(worldSummary(world).resolvedJusticeCases, 1);
  assertWorldInvariants(world);
});

test("le cause successorie restano sospese e vengono definite dopo l'approvazione della norma", () => {
  const world = createWorld({ seed: "pending-inheritance", population: 16 });
  const settlement = world.settlements[0];
  supportSuccessionLaw(world);
  const [deceased] = makePair(world);
  deceased.wealth = 9;
  deceased.health = 0;
  advanceDays(world, 1);

  const justiceCase = settlement.governance.justiceCases.find((item) => item.deceasedPersonId === deceased.id);
  assert.ok(justiceCase);
  assert.equal(justiceCase.status, "in_attesa_di_norma");
  assert.equal(worldSummary(world).pendingJusticeCases, 1);

  world.day = 366;
  advanceDays(world, 1);
  assert.equal(justiceCase.status, "risolta");
  assert.equal(worldSummary(world).pendingJusticeCases, 0);
  assert.equal(worldSummary(world).resolvedJusticeCases, 1);
  assertWorldInvariants(world);
});

test("senza eredi la sentenza trasferisce il patrimonio al fondo comunitario", () => {
  const world = createWorld({ seed: "unclaimed-estate", population: 16 });
  const settlement = world.settlements[0];
  supportSuccessionLaw(world);
  world.day = 366;
  advanceDays(world, 1);

  const deceased = world.people[0];
  if (deceased.partnerId !== null) {
    world.people.find((person) => person.id === deceased.partnerId).partnerId = null;
    deceased.partnerId = null;
  }
  assert.equal(deceased.childIds.length, 0);
  const treasuryBefore = settlement.resources.treasury;
  deceased.wealth = 6.988;
  deceased.health = 0;
  advanceDays(world, 1);

  const justiceCase = settlement.governance.justiceCases.find((item) => item.deceasedPersonId === deceased.id);
  assert.equal(justiceCase.status, "risolta");
  assert.deepEqual(justiceCase.resolution.recipientIds, []);
  assert.equal(justiceCase.resolution.transferredToCommunity, 7);
  assert.ok(settlement.resources.treasury >= treasuryBefore + 7);
  assertWorldInvariants(world);
});

test("uno snapshot dello schema 4 viene migrato allo schema 8", () => {
  const world = createWorld({ seed: "justice-migration", population: 12 });
  const legacy = JSON.parse(serializeWorld(world));
  legacy.schemaVersion = 4;
  delete legacy.nextIds.case;

  const restored = deserializeWorld(JSON.stringify(legacy));
  assert.equal(restored.schemaVersion, 10);
  assert.equal(restored.nextIds.case, 1);
  assert.deepEqual(restored.settlements[0].governance.justiceCases, []);
  assertWorldInvariants(restored);
});

test("una maggioranza contraria impedisce l'approvazione della norma", () => {
  const world = createWorld({ seed: "law-rejected", population: 16 });
  const settlement = world.settlements[0];
  for (const id of settlement.governance.councilMemberIds) {
    const member = world.people.find((person) => person.id === id);
    member.culture.cooperation = 0;
    member.skills.leadership = 0;
  }
  settlement.resources.food = 100000;
  settlement.resources.water = 100000;
  world.day = 366;
  advanceDays(world, 1);
  assert.equal(settlement.governance.laws.length, 0);
  assert.equal(historySince(world, 366).some((event) => event.type === "legge_approvata"), false);
  assertWorldInvariants(world);
});

test("un checkpoint conserva le cause sospese e risolve le stesse successioni", () => {
  const whole = createWorld({ seed: "justice-checkpoint", population: 16 });
  const split = createWorld({ seed: "justice-checkpoint", population: 16 });
  for (const world of [whole, split]) {
    supportSuccessionLaw(world);
    const [deceased] = makePair(world);
    deceased.wealth = 8;
    deceased.health = 0;
    advanceDays(world, 1);
    world.day = 366;
  }

  const restored = deserializeWorld(serializeWorld(split));
  advanceDays(whole, 1);
  advanceDays(restored, 1);
  assert.equal(serializeWorld(restored), serializeWorld(whole));
  assert.equal(worldSummary(restored).pendingJusticeCases, 0);
  assert.equal(worldSummary(restored).resolvedJusticeCases, 1);
  assertWorldInvariants(restored);
});
