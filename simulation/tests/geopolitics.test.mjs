import test from "node:test";
import assert from "node:assert/strict";
import {
  assertWorldInvariants,
  calendarDate,
  createWorld,
  dayIndexFromDate,
  deserializeWorld,
  serializeWorld
} from "../engine.mjs";
import {
  advanceGeopolitics,
  assertGeopoliticsInvariants,
  ensureGeopolitics,
  geopoliticsView
} from "../geopolitics.mjs";

function makeTwoSettlements(seed = "diplomacy", firstPopulation = 30, secondPopulation = 10) {
  const world = createWorld({ seed, population: firstPopulation + secondPopulation });
  const first = world.settlements[0];
  const second = structuredClone(first);
  second.id = world.nextIds.settlement++;
  second.name = "Insediamento diplomatico";
  second.x = first.x + 12;
  second.y = first.y + 3;
  second.foundedDay = world.day;
  second.migrationCooldownUntil = 0;
  second.resources = { food: 10000, water: 10000, wood: 1000, stone: 500, tools: 100, treasury: 1000 };
  second.statistics = { ...first.statistics };
  first.resources = { food: 10000, water: 10000, wood: 1000, stone: 500, tools: 100, treasury: 1000 };
  for (let index = 0; index < world.people.length; index += 1) {
    const person = world.people[index];
    person.ageDays = 30 * 365;
    person.health = 100;
    person.partnerId = null;
    person.parentIds = [];
    person.childIds = [];
    person.guardianId = null;
    person.religionId = null;
    if (index >= firstPopulation) person.settlementId = second.id;
  }
  first.governance.councilMemberIds = world.people.slice(0, firstPopulation).slice(0, 3).map((person) => person.id);
  second.governance.councilMemberIds = world.people.slice(firstPopulation).slice(0, 3).map((person) => person.id);
  world.settlements.push(second);
  world.day = dayIndexFromDate({ year: 1, month: 1, day: 1 });
  assertWorldInvariants(world);
  return world;
}

function advanceToNextYear(world) {
  const date = calendarDate(world.day);
  const leap = date.year % 4 === 0 && (date.year % 100 !== 0 || date.year % 400 === 0);
  world.day += leap ? 366 : 365;
}

test("gli eventi diplomatici mantengono il calendario efficiente nelle epoche remote", () => {
  const world = makeTwoSettlements("remote-geopolitics-calendar");
  world.day = dayIndexFromDate({ year: 1_000_000, month: 1, day: 1 });
  advanceGeopolitics(world);
  const contact = world.events.find((event) => event.type === "contatto_diplomatico");
  assert.ok(contact);
  assert.deepEqual(contact.date, {
    year: 1_000_000, month: 1, day: 1, dayOfYear: 0, dayIndex: world.day
  });
  assertGeopoliticsInvariants(world);
  assertWorldInvariants(world);
});

test("i contatti diplomatici nascono solo tra insediamenti raggiungibili", () => {
  const world = makeTwoSettlements();
  advanceGeopolitics(world);
  assert.equal(world.diplomacy.relations.length, 1);
  assert.equal(world.events.filter((event) => event.type === "contatto_diplomatico").length, 1);
  world.settlements[1].x = world.settlements[0].x + 70;
  advanceToNextYear(world);
  advanceGeopolitics(world);
  assert.equal(world.diplomacy.relations.length, 1);
  assertGeopoliticsInvariants(world);
  assertWorldInvariants(world);
});

test("relazioni positive possono produrre patti di non aggressione e cooperazione", () => {
  const world = makeTwoSettlements("treaties");
  world.tradeRoutes.push({
    id: world.nextIds.route++, settlementIds: [1, 2], openedDay: world.day, lastTradeDay: world.day,
    distance: 13, tradeCount: 1, totalValue: 1, totalGoods: 1, status: "active"
  });
  advanceGeopolitics(world);
  const relation = world.diplomacy.relations[0];
  relation.score = 90;
  advanceToNextYear(world);
  advanceGeopolitics(world);
  assert.ok(world.diplomacy.treaties.some((treaty) => treaty.kind === "non_aggressione" && treaty.status === "active"));
  assert.ok(world.diplomacy.treaties.some((treaty) => treaty.kind === "cooperazione_commerciale" && treaty.status === "active"));
  assert.ok(world.diplomacy.treaties.some((treaty) => treaty.kind === "alleanza_difensiva" && treaty.status === "active"));
  assertGeopoliticsInvariants(world);
  assertWorldInvariants(world);
});

test("ostilità e rimostranze sufficienti avviano un'invasione registrata", () => {
  const world = makeTwoSettlements("war-start");
  advanceGeopolitics(world);
  const relation = world.diplomacy.relations[0];
  relation.score = -100;
  relation.grievances = 100;
  advanceToNextYear(world);
  advanceGeopolitics(world);
  assert.equal(world.diplomacy.wars.length, 1);
  assert.equal(world.diplomacy.wars[0].status, "active");
  assert.ok(world.events.some((event) => event.type === "invasione"));
  assertGeopoliticsInvariants(world);
  assertWorldInvariants(world);
});

test("le battaglie registrano feriti, costi e conquista territoriale", () => {
  const world = makeTwoSettlements("battle-and-occupation", 30, 8);
  const attacker = world.settlements[0], defender = world.settlements[1];
  attacker.resources.tools = 10000;
  attacker.resources.treasury = 10000;
  attacker.technologies = ["metallurgia"];
  defender.resources.tools = 0;
  defender.resources.treasury = 0;
  for (const person of world.people) person.skills.leadership = person.settlementId === attacker.id ? 1 : 0;
  advanceGeopolitics(world);
  const relation = world.diplomacy.relations[0];
  relation.score = -100;
  relation.grievances = 100;
  advanceToNextYear(world);
  advanceGeopolitics(world);
  for (let year = 0; year < 10 && world.diplomacy.territorialControl.length === 0
      && world.diplomacy.wars.some((war) => war.status === "active"); year += 1) {
    advanceToNextYear(world);
    advanceGeopolitics(world);
  }
  assert.ok(world.events.some((event) => event.type === "battaglia"));
  assert.ok(world.events.some((event) => event.type === "territorio_occupato"));
  assert.equal(world.diplomacy.territorialControl[0].controllerSettlementId, attacker.id);
  assert.equal(world.diplomacy.territorialControl[0].settlementId, defender.id);
  assert.equal(world.diplomacy.wars[0].status, "ended");
  assertGeopoliticsInvariants(world);
  assertWorldInvariants(world);
  assert.equal(geopoliticsView(world).summary.occupiedSettlements, 1);
});

test("lo stato diplomatico si inizializza dai vecchi checkpoint e resta deterministico", () => {
  const first = makeTwoSettlements("checkpoint");
  const second = makeTwoSettlements("checkpoint");
  ensureGeopolitics(first);
  ensureGeopolitics(second);
  advanceGeopolitics(first);
  advanceGeopolitics(second);
  for (let year = 0; year < 8; year += 1) {
    advanceToNextYear(first);
    advanceToNextYear(second);
    advanceGeopolitics(first);
    advanceGeopolitics(second);
  }
  assert.equal(JSON.stringify(first.diplomacy), JSON.stringify(second.diplomacy));
  assert.equal(JSON.stringify(first.events), JSON.stringify(second.events));
  const restored = deserializeWorld(serializeWorld(first));
  assert.equal(ensureGeopolitics(restored).relations.length, first.diplomacy.relations.length);
  assertGeopoliticsInvariants(restored);
  assertWorldInvariants(restored);

  const legacy = createWorld({ seed: "pre-diplomacy", population: 12 });
  const oldSnapshot = JSON.parse(serializeWorld(legacy));
  delete oldSnapshot.diplomacy;
  const migrated = deserializeWorld(JSON.stringify(oldSnapshot));
  assert.equal(ensureGeopolitics(migrated).relations.length, 0);
});

test("le invarianti rifiutano relazioni diplomatiche duplicate", () => {
  const world = makeTwoSettlements("geopolitics-invariants");
  advanceGeopolitics(world);
  world.diplomacy.relations.push({ ...world.diplomacy.relations[0], id: 99 });
  world.diplomacy.nextIds.relation = 100;
  assert.throws(() => assertGeopoliticsInvariants(world), /Relazione diplomatica duplicata/);
});

test("i trattati scadono nel giorno esatto anche fuori dal rinnovo annuale", () => {
  const world = makeTwoSettlements("exact-treaty-expiry");
  advanceGeopolitics(world);
  const relation = world.diplomacy.relations[0];
  relation.score = 90;
  advanceToNextYear(world);
  advanceGeopolitics(world);
  const alliance = world.diplomacy.treaties.find((treaty) =>
    treaty.kind === "alleanza_difensiva" && treaty.status === "active");
  assert.ok(alliance);
  alliance.expiresDay = world.day + 1;

  world.day += 1;
  advanceGeopolitics(world);
  assert.equal(alliance.status, "expired");
  assert.equal(relation.status, "friendly");
  assert.equal(world.events.filter((event) =>
    event.type === "trattato_scaduto" && event.effects.some((effect) => effect.treatyId === alliance.id)).length, 1);

  world.day += 1;
  advanceGeopolitics(world);
  assert.equal(world.events.filter((event) =>
    event.type === "trattato_scaduto" && event.effects.some((effect) => effect.treatyId === alliance.id)).length, 1);
  assertGeopoliticsInvariants(world);
  assertWorldInvariants(world);
});

test("commercio e cooperazione diffondono lentamente tratti e credenze tra comunità", () => {
  const world = makeTwoSettlements("cultural-diffusion", 20, 20);
  const first = world.settlements[0], second = world.settlements[1];
  const firstResidents = world.people.filter((person) => person.settlementId === first.id);
  const secondResidents = world.people.filter((person) => person.settlementId === second.id);
  for (const person of firstResidents) {
    Object.assign(person.culture, {
      cooperation: 0.1, curiosity: 0.12, spirituality: 0.14, tradition: 0.16,
      beliefVector: [0.1, 0.12, 0.14]
    });
  }
  for (const person of secondResidents) {
    Object.assign(person.culture, {
      cooperation: 0.9, curiosity: 0.88, spirituality: 0.86, tradition: 0.84,
      beliefVector: [0.9, 0.88, 0.86]
    });
  }
  world.tradeRoutes.push({
    id: world.nextIds.route++, settlementIds: [first.id, second.id],
    openedDay: world.day, lastTradeDay: world.day, distance: 13,
    tradeCount: 1, totalValue: 1, totalGoods: 1, status: "active"
  });

  advanceGeopolitics(world);
  const eventsBeforeExchange = world.events.length;
  advanceToNextYear(world);
  advanceGeopolitics(world);

  const firstMean = firstResidents.reduce((sum, person) => sum + person.culture.cooperation, 0) / firstResidents.length;
  const secondMean = secondResidents.reduce((sum, person) => sum + person.culture.cooperation, 0) / secondResidents.length;
  const firstBelief = firstResidents.reduce((sum, person) => sum + person.culture.beliefVector[0], 0) / firstResidents.length;
  const secondBelief = secondResidents.reduce((sum, person) => sum + person.culture.beliefVector[0], 0) / secondResidents.length;
  const event = world.events.find((item) => item.type === "diffusione_culturale");

  assert.ok(firstMean > 0.1 && secondMean < 0.9);
  assert.ok(firstBelief > 0.1 && secondBelief < 0.9);
  assert.ok(event);
  assert.ok(event.personIds.length > 0);
  assert.ok(event.effects[0].distanzaDopo < event.effects[0].distanzaPrima);
  assert.ok(world.events.length > eventsBeforeExchange);
  assertWorldInvariants(world);
  const checkpoint = serializeWorld(world);
  advanceGeopolitics(world);
  assert.equal(serializeWorld(world), checkpoint);
});

test("la sola vicinanza diplomatica non altera la cultura senza scambi o trattati cooperativi", () => {
  const world = makeTwoSettlements("cultural-no-exchange", 12, 12);
  for (const person of world.people) {
    const firstCommunity = person.settlementId === world.settlements[0].id;
    Object.assign(person.culture, {
      cooperation: firstCommunity ? 0.1 : 0.9,
      curiosity: firstCommunity ? 0.2 : 0.8,
      spirituality: firstCommunity ? 0.3 : 0.7,
      tradition: firstCommunity ? 0.4 : 0.6,
      beliefVector: firstCommunity ? [0.1, 0.2, 0.3] : [0.9, 0.8, 0.7]
    });
  }
  const before = JSON.stringify(world.people.map((person) => person.culture));
  advanceGeopolitics(world);
  advanceToNextYear(world);
  advanceGeopolitics(world);
  assert.equal(JSON.stringify(world.people.map((person) => person.culture)), before);
  assert.ok(!world.events.some((event) => event.type === "diffusione_culturale"));
  assertWorldInvariants(world);
});

test("la diffusione culturale resta deterministica dopo un checkpoint", () => {
  const prepare = () => {
    const world = makeTwoSettlements("cultural-checkpoint", 16, 16);
    for (const person of world.people) {
      const firstCommunity = person.settlementId === world.settlements[0].id;
      Object.assign(person.culture, {
        cooperation: firstCommunity ? 0.08 : 0.92,
        curiosity: firstCommunity ? 0.16 : 0.84,
        spirituality: firstCommunity ? 0.24 : 0.76,
        tradition: firstCommunity ? 0.32 : 0.68,
        beliefVector: firstCommunity ? [0.1, 0.2, 0.3] : [0.9, 0.8, 0.7]
      });
    }
    world.tradeRoutes.push({
      id: world.nextIds.route++, settlementIds: [1, 2],
      openedDay: world.day, lastTradeDay: world.day, distance: 13,
      tradeCount: 1, totalValue: 1, totalGoods: 1, status: "active"
    });
    advanceGeopolitics(world);
    advanceToNextYear(world);
    advanceGeopolitics(world);
    return world;
  };
  const whole = prepare();
  const split = prepare();
  assert.equal(serializeWorld(whole), serializeWorld(split));
  const restored = deserializeWorld(serializeWorld(split));
  advanceToNextYear(whole);
  advanceToNextYear(restored);
  advanceGeopolitics(whole);
  advanceGeopolitics(restored);
  assert.equal(serializeWorld(restored), serializeWorld(whole));
  assertWorldInvariants(restored);
});

test("le invarianti rifiutano trattati marcati attivi dopo la scadenza", () => {
  const world = makeTwoSettlements("expired-active-treaty");
  const relation = {
    id: world.diplomacy.nextIds.relation++,
    settlementIds: [1, 2], score: 50, trust: 0.8, grievances: 0,
    status: "friendly", distance: 13, contactDay: world.day, lastUpdatedDay: world.day
  };
  world.diplomacy.relations.push(relation);
  world.diplomacy.treaties.push({
    id: world.diplomacy.nextIds.treaty++, settlementIds: [1, 2],
    kind: "non_aggressione", signedDay: world.day, expiresDay: world.day + 10, status: "active"
  });
  world.day += 10;
  assert.throws(() => assertGeopoliticsInvariants(world), /Trattato attivo già scaduto/);
});

test("il controllo territoriale deve derivare da una conquista conclusa coerente", () => {
  const world = makeTwoSettlements("invalid-occupation");
  world.diplomacy.wars.push({
    id: world.diplomacy.nextIds.war++, aggressorId: 1, defenderId: 2,
    settlementIds: [1, 2], declaredDay: world.day, lastBattleDay: world.day,
    status: "ended", outcome: "logoramento", winnerId: null, endedDay: world.day,
    battles: 10, attackerProgress: 1, defenderProgress: 1
  });
  world.diplomacy.territorialControl.push({
    settlementId: 2, controllerSettlementId: 1, sinceDay: world.day, warId: 1
  });
  assert.throws(() => assertGeopoliticsInvariants(world), /Controllo territoriale non giustificato/);
});
