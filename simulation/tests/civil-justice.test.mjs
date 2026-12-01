import test from "node:test";
import assert from "node:assert/strict";
import {
  advanceCivilJustice,
  assertCivilJusticeInvariants,
  civilJusticeSummary,
  ensureCivilJustice,
  pendingCivilJusticeParticipants
} from "../civil-justice.mjs";

function makeWorld(seed = "civil-test") {
  const people = Array.from({ length: 6 }, (_, index) => ({
    id: index + 1,
    alive: true,
    settlementId: 1,
    wealth: index === 3 ? 20 : index === 4 ? 0.1 : 5 + index,
    needs: { food: index === 4 ? 30 : 10, water: 10, social: 20 },
    health: 90,
    culture: { cooperation: 1 },
    skills: { leadership: 1 }
  }));
  const settlement = {
    id: 1,
    name: "Insediamento di prova",
    governance: { councilMemberIds: [1, 2, 3], publicOrder: 0.8 }
  };
  const world = { seed, day: 366, nextIds: { event: 1 }, people, settlements: [settlement], events: [] };
  ensureCivilJustice(world, settlement);
  return { world, settlement, lender: people[3], borrower: people[4] };
}

test("il consiglio approva la norma civile e registra un prestito con trasferimento patrimoniale", () => {
  const { world, settlement, lender, borrower } = makeWorld();
  const totalBefore = lender.wealth + borrower.wealth;
  advanceCivilJustice(world, settlement, world.people);
  const state = settlement.governance.civilJustice;
  assert.equal(state.laws.length, 1);
  assert.equal(state.laws[0].active, true);
  assert.equal(state.contracts.length, 1);
  const contract = state.contracts[0];
  assert.equal(contract.lenderId, lender.id);
  assert.equal(contract.borrowerId, borrower.id);
  assert.ok(contract.consent.lender >= 0.55 && contract.consent.borrower >= 0.55);
  assert.ok(lender.wealth < 20 && borrower.wealth > 0.1);
  assert.ok(Math.abs((lender.wealth + borrower.wealth) - totalBefore) < 1e-9);
  assert.ok(world.events.some((event) => event.type === "legge_civile_approvata"));
  assert.ok(world.events.some((event) => event.type === "contratto_prestito"));
  assertCivilJusticeInvariants(world, settlement);
});

test("un mancato rimborso apre una controversia e la difficoltà economica consente una ristrutturazione", () => {
  const { world, settlement, lender, borrower } = makeWorld("civil-restructure");
  advanceCivilJustice(world, settlement, world.people);
  const state = settlement.governance.civilJustice;
  const contract = state.contracts[0];
  borrower.wealth = 1.1;
  borrower.needs.food = 92;
  world.day = contract.dueDay;
  advanceCivilJustice(world, settlement, world.people);
  assert.equal(contract.status, "in_disputa");
  assert.equal(civilJusticeSummary(settlement).pendingDisputes, 1);
  assert.ok(pendingCivilJusticeParticipants(settlement).includes(borrower.id));

  const lenderBefore = lender.wealth;
  const borrowerBefore = borrower.wealth;
  world.day = 1461;
  advanceCivilJustice(world, settlement, world.people);
  const dispute = state.disputes[0];
  assert.equal(dispute.status, "ristrutturata");
  assert.equal(contract.status, "active");
  assert.equal(contract.extensions, 1);
  assert.ok(contract.outstanding > 0 && contract.dueDay > world.day);
  assert.ok(lender.wealth > lenderBefore);
  assert.ok(borrower.wealth < borrowerBefore);
  assert.ok(Math.abs((lender.wealth - lenderBefore) - (borrowerBefore - borrower.wealth)) < 1e-9);
  assert.equal(civilJusticeSummary(settlement).pendingDisputes, 0);
  assert.equal(civilJusticeSummary(settlement).resolvedDisputes, 1);
  assertCivilJusticeInvariants(world, settlement);
});

test("l'arbitrato può disporre un rimborso parziale e lo stralcio senza creare o distruggere ricchezza trasferita", () => {
  const { world, settlement, lender, borrower } = makeWorld("civil-writeoff");
  advanceCivilJustice(world, settlement, world.people);
  const contract = settlement.governance.civilJustice.contracts[0];
  borrower.wealth = 0.2;
  borrower.needs.food = 10;
  world.day = contract.dueDay;
  advanceCivilJustice(world, settlement, world.people);
  assert.equal(contract.status, "in_disputa");

  const lenderBefore = lender.wealth;
  const borrowerBefore = borrower.wealth;
  world.day = 1461;
  advanceCivilJustice(world, settlement, world.people);
  const dispute = settlement.governance.civilJustice.disputes[0];
  assert.equal(dispute.status, "decisa");
  assert.equal(contract.status, "defaulted");
  assert.equal(contract.outstanding, 0);
  assert.ok(dispute.resolution.payment > 0);
  assert.ok(dispute.resolution.writtenOff > 0);
  assert.ok(Math.abs((lender.wealth - lenderBefore) - (borrowerBefore - borrower.wealth)) < 1e-9);
  assertCivilJusticeInvariants(world, settlement);
});

test("la stessa evoluzione civile è deterministica dopo un checkpoint", () => {
  const first = makeWorld("civil-checkpoint");
  const second = makeWorld("civil-checkpoint");
  for (const setup of [first, second]) advanceCivilJustice(setup.world, setup.settlement, setup.world.people);
  for (const setup of [first, second]) {
    const contract = setup.settlement.governance.civilJustice.contracts[0];
    setup.borrower.wealth = 0.1;
    setup.borrower.needs.food = 90;
    setup.world.day = contract.dueDay;
    advanceCivilJustice(setup.world, setup.settlement, setup.world.people);
  }
  const restored = JSON.parse(JSON.stringify(second.world));
  const restoredSettlement = restored.settlements[0];
  restored.day = 1461;
  first.world.day = 1461;
  advanceCivilJustice(first.world, first.settlement, first.world.people);
  advanceCivilJustice(restored, restoredSettlement, restored.people);
  assert.equal(JSON.stringify(restored), JSON.stringify(first.world));
  assertCivilJusticeInvariants(restored, restoredSettlement);
});

test("la maggioranza contraria impedisce l'approvazione della norma e la creazione di prestiti", () => {
  const { world, settlement } = makeWorld("civil-rejected");
  for (const person of world.people.slice(0, 3)) {
    person.culture.cooperation = 0;
    person.skills.leadership = 0;
  }
  advanceCivilJustice(world, settlement, world.people);
  assert.equal(settlement.governance.civilJustice.laws.length, 0);
  assert.equal(settlement.governance.civilJustice.contracts.length, 0);
  assertCivilJusticeInvariants(world, settlement);
});

test("le invarianti rifiutano un contratto con una parte inesistente", () => {
  const { world, settlement } = makeWorld("civil-invariants");
  advanceCivilJustice(world, settlement, world.people);
  settlement.governance.civilJustice.contracts[0].borrowerId = 999;
  assert.throws(() => assertCivilJusticeInvariants(world, settlement), /Contratto civile duplicato o non valido/);
});


test("la memoria di una ristrutturazione resta valida dopo la successiva estinzione del contratto", () => {
  const { world, settlement, borrower } = makeWorld("civil-repeat-default");
  advanceCivilJustice(world, settlement, world.people);
  const state = settlement.governance.civilJustice;
  const contract = state.contracts[0];
  borrower.wealth = 1.1;
  borrower.needs.food = 92;
  world.day = contract.dueDay;
  advanceCivilJustice(world, settlement, world.people);
  world.day = 1461;
  advanceCivilJustice(world, settlement, world.people);
  assert.equal(state.disputes[0].status, "ristrutturata");

  borrower.wealth = 0.1;
  borrower.needs.food = 10;
  world.day = 1827;
  advanceCivilJustice(world, settlement, world.people);
  assert.equal(state.disputes[1].status, "pendente");
  world.day = 2192;
  advanceCivilJustice(world, settlement, world.people);
  assert.equal(state.disputes[1].status, "decisa");
  assert.equal(contract.status, "defaulted");
  assert.equal(state.disputes[0].status, "ristrutturata");
  assertCivilJusticeInvariants(world, settlement);
});


test("la giustizia civile mantiene invarianti e idempotenza durante decenni di contratti", () => {
  const { world, settlement, borrower } = makeWorld("civil-long-run");
  const startOfYear = (year) => 365 * year + Math.floor((year + 3) / 4)
    - Math.floor((year + 99) / 100) + Math.floor((year + 399) / 400);
  for (let year = 1; year <= 30; year += 1) {
    world.day = startOfYear(year);
    for (const person of world.people) person.wealth += 0.45;
    borrower.needs.food = year % 3 === 0 ? 90 : 10;
    advanceCivilJustice(world, settlement, world.people);
    const snapshot = JSON.stringify(settlement.governance.civilJustice);
    advanceCivilJustice(world, settlement, world.people);
    assert.equal(JSON.stringify(settlement.governance.civilJustice), snapshot);
    assertCivilJusticeInvariants(world, settlement);
  }
  assert.ok(settlement.governance.civilJustice.contracts.length > 0);
});
