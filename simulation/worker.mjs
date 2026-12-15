import {
  SIMULATION_CAPABILITIES,
  advanceDays,
  calendarDate,
  createWorld,
  deserializeWorld,
  historySince,
  serializeWorld,
  worldSummary
} from "./engine.mjs";
import {
  assertGeopoliticsInvariants,
  ensureGeopolitics,
  geopoliticsView
} from "./geopolitics.mjs";

let world = null;
const queue = [];
let processing = false;

function send(message) {
  self.postMessage(message);
}

function buildView() {
  const living = world.people.filter((person) => person.alive);
  const peopleById = new Map(world.people.map((person) => [person.id, person]));
  const populationBySettlement = new Map();
  for (const person of living) {
    const entry = populationBySettlement.get(person.settlementId) ?? { population: 0, adults: 0, minors: 0, infected: 0 };
    entry.population += 1;
    if (person.ageDays >= 18 * 365.2425) entry.adults += 1;
    else entry.minors += 1;
    if (person.infection) entry.infected += 1;
    populationBySettlement.set(person.settlementId, entry);
  }
  const diplomacy = geopoliticsView(world);
  const controlBySettlement = new Map(diplomacy.territorialControl.map((entry) => [entry.settlementId, entry.controllerSettlementId]));
  return {
    summary: {
      ...worldSummary(world),
      diplomaticRelations: diplomacy.summary.relations,
      activeTreaties: diplomacy.summary.activeTreaties,
      activeWars: diplomacy.summary.activeWars,
      occupiedSettlements: diplomacy.summary.occupiedSettlements
    },
    settlements: world.settlements.map((settlement) => ({
      id: settlement.id,
      name: settlement.name,
      x: settlement.x,
      y: settlement.y,
      foundedDay: settlement.foundedDay,
      controlledBySettlementId: controlBySettlement.get(settlement.id) ?? null,
      population: populationBySettlement.get(settlement.id) ?? { population: 0, adults: 0, minors: 0, infected: 0 },
      resources: { ...settlement.resources },
      fields: settlement.fields,
      knowledge: settlement.knowledge,
      technologies: [...settlement.technologies],
      activeOutbreaks: [...settlement.health.activeOutbreaks],
      politics: {
        electionCount: settlement.governance.politics.electionCount,
        lastElectionDay: settlement.governance.politics.lastElectionDay,
        nextElectionDay: settlement.governance.politics.nextElectionDay,
        nextElectionDate: calendarDate(settlement.governance.politics.nextElectionDay),
        lastTurnout: settlement.governance.politics.records.at(-1)?.turnout ?? null,
        councilMemberNames: settlement.governance.councilMemberIds
          .map((id) => peopleById.get(id)?.name).filter(Boolean)
      },
      tradeImported: settlement.statistics.tradeImported,
      tradeExported: settlement.statistics.tradeExported
    })),
    tradeRoutes: world.tradeRoutes.map((route) => ({
      id: route.id,
      settlementIds: [...route.settlementIds],
      status: route.status,
      tradeCount: route.tradeCount,
      totalValue: route.totalValue
    })),
    diplomacy,
    events: historySince(world, 0, 100),
    capabilities: Object.freeze({ ...SIMULATION_CAPABILITIES, diplomacyAndWar: "basic", diplomacyWarAndMigration: "partial" })
  };
}
async function advanceInChunks(days, phase, requestId = null) {
  if (!Number.isSafeInteger(days) || days < 0 || days > 3_650_000) {
    throw new RangeError("Intervallo di avanzamento non valido");
  }
  let completed = 0;
  while (completed < days) {
    const date = calendarDate(world.day);
    const daysInYear = date.year % 4 === 0 && (date.year % 100 !== 0 || date.year % 400 === 0) ? 366 : 365;
    const chunk = Math.min(30, days - completed, daysInYear - date.dayOfYear);
    advanceDays(world, chunk);
    completed += chunk;
    assertGeopoliticsInvariants(world);
    send({ type: "progress", phase, requestId, completed, total: days, day: world.day });
    if (completed < days) await new Promise((resolve) => setTimeout(resolve, 0));
  }
}
async function handle(message) {
  if (message.type === "init") {
    const elapsedDays = message.elapsedDays ?? 0;
    if (!Number.isSafeInteger(elapsedDays) || elapsedDays < 0 || elapsedDays > 3_650_000) {
      throw new RangeError("Intervallo di recupero non valido");
    }
    const nextWorld = message.snapshot ? deserializeWorld(message.snapshot)
      : createWorld({ seed: message.seed ?? "world3d", population: message.population ?? 48 });
    ensureGeopolitics(nextWorld);
    assertGeopoliticsInvariants(nextWorld);
    world = nextWorld;
    if (elapsedDays > 0) await advanceInChunks(elapsedDays, "recupero");
    send({ type: "ready", recoveredDays: elapsedDays, view: buildView() });
    return;
  }
  if (!world) throw new Error("Il motore non è stato inizializzato");
  if (message.type === "advance") {
    await advanceInChunks(message.days, "avanzamento", message.requestId ?? null);
    send({ type: "advanced", requestId: message.requestId ?? null, view: buildView() });
    return;
  }
  if (message.type === "snapshot") {
    send({ type: "snapshot", requestId: message.requestId, serialized: serializeWorld(world) });
    return;
  }
  throw new Error(`Comando sconosciuto: ${message.type}`);
}

async function processQueue() {
  if (processing) return;
  processing = true;
  while (queue.length) {
    const message = queue.shift();
    try {
      await handle(message);
    } catch (error) {
      send({ type: "error", requestId: message.requestId ?? null, message: error?.message ?? String(error) });
    }
  }
  processing = false;
}

self.onmessage = (event) => {
  queue.push(event.data);
  void processQueue();
};
