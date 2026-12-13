const MONTH_LENGTHS_COMMON = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const MONTH_LENGTHS_LEAP = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

function isLeapYear(year) {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

function daysBeforeYear(year) {
  return 365 * year + Math.floor((year + 3) / 4) - Math.floor((year + 99) / 100)
    + Math.floor((year + 399) / 400);
}

function calendarDate(dayIndex) {
  if (!Number.isSafeInteger(dayIndex) || dayIndex < 0) {
    throw new RangeError("Il giorno diplomatico deve essere un intero non negativo sicuro");
  }
  // Il calendario gregoriano ripete il ciclo bisestile ogni 400 anni.
  // La riduzione evita scansioni dall'Anno 0 per eventi in epoche remote.
  const cycle = Math.floor(dayIndex / 146097);
  let remaining = dayIndex - cycle * 146097;
  let year = cycle * 400;
  const cycleEnd = year + 400;
  while (year < cycleEnd) {
    const yearLength = isLeapYear(year) ? 366 : 365;
    if (remaining < yearLength) break;
    remaining -= yearLength;
    year += 1;
  }
  const lengths = isLeapYear(year) ? MONTH_LENGTHS_LEAP : MONTH_LENGTHS_COMMON;
  let month = 0;
  while (remaining >= lengths[month]) {
    remaining -= lengths[month];
    month += 1;
  }
  return {
    year,
    month: month + 1,
    day: remaining + 1,
    dayOfYear: dayIndex - daysBeforeYear(year),
    dayIndex
  };
}

const GEOPOLITICS_SCHEMA = 1;
const CONTACT_RADIUS = 60;
const ADULT_AGE_DAYS = 18 * 365.2425;
const MAX_RELATIONS = 120;

function assert(condition, message) {
  if (!condition) throw new TypeError(message);
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function hashSeed(value) {
  const text = String(value ?? "world3d") + ":geopolitics";
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0 || 0x9e3779b9;
}

function random(world) {
  const state = world.diplomacy.rngState >>> 0;
  let next = state;
  next ^= next << 13;
  next ^= next >>> 17;
  next ^= next << 5;
  world.diplomacy.rngState = next >>> 0;
  return world.diplomacy.rngState / 0x100000000;
}

function nextId(state, kind) {
  const id = state.nextIds[kind];
  state.nextIds[kind] += 1;
  return id;
}

function pairKey(firstId, secondId) {
  return firstId < secondId ? String(firstId) + ":" + String(secondId) : String(secondId) + ":" + String(firstId);
}

function sortedPair(firstId, secondId) {
  return firstId < secondId ? [firstId, secondId] : [secondId, firstId];
}

export function ensureGeopolitics(world) {
  assert(world && typeof world === "object" && Array.isArray(world.settlements)
    && Array.isArray(world.people) && Array.isArray(world.events), "Mondo non valido per la diplomazia");
  if (!world.diplomacy) {
    world.diplomacy = {
      schemaVersion: GEOPOLITICS_SCHEMA,
      rngState: hashSeed(world.seed),
      nextIds: { relation: 1, treaty: 1, war: 1 },
      relations: [],
      treaties: [],
      wars: [],
      territorialControl: []
    };
  }
  const state = world.diplomacy;
  assert(state.schemaVersion === GEOPOLITICS_SCHEMA, "Versione dello stato diplomatico non supportata");
  assert(Number.isInteger(state.rngState) && state.rngState > 0 && state.rngState <= 0xffffffff,
    "Stato casuale diplomatico non valido");
  assert(state.nextIds && ["relation", "treaty", "war"].every((key) => Number.isSafeInteger(state.nextIds[key]) && state.nextIds[key] > 0),
    "Contatori diplomatici non validi");
  assert(Array.isArray(state.relations) && Array.isArray(state.treaties)
    && Array.isArray(state.wars) && Array.isArray(state.territorialControl), "Registri diplomatici mancanti");
  return state;
}

function recordEvent(world, type, summary, causes, effects, settlementIds) {
  const event = {
    id: world.nextIds.event++,
    day: world.day,
    date: calendarDate(world.day),
    type,
    summary,
    causes: causes.map((item) => ({ ...item })),
    effects: effects.map((item) => ({ ...item })),
    personIds: [],
    settlementIds: [...new Set(settlementIds)]
  };
  world.events.push(event);
  return event;
}

function livingPopulation(world, settlementId) {
  return world.people.filter((person) => person.alive && person.settlementId === settlementId);
}

function cultureSimilarity(first, second) {
  const keys = ["cooperation", "curiosity", "spirituality", "tradition"];
  const distance = keys.reduce((sum, key) => sum + Math.abs((first.culture?.[key] ?? 0.5) - (second.culture?.[key] ?? 0.5)), 0) / keys.length;
  return clamp(1 - distance, 0, 1);
}

function resourcePressure(settlement, population) {
  if (population <= 0) return 1;
  const foodDays = settlement.resources.food / population;
  const waterDays = settlement.resources.water / population;
  return clamp((4 - foodDays) / 4, 0, 1) * 0.55
    + clamp((4 - waterDays) / 4, 0, 1) * 0.45;
}

function relationFor(state, firstId, secondId) {
  const key = pairKey(firstId, secondId);
  return state.relations.find((relation) => pairKey(...relation.settlementIds) === key) ?? null;
}

function activeTreatiesFor(state, firstId, secondId) {
  const key = pairKey(firstId, secondId);
  return state.treaties.filter((treaty) => treaty.status === "active"
    && pairKey(...treaty.settlementIds) === key);
}

function hasTreaty(state, firstId, secondId, kinds) {
  return activeTreatiesFor(state, firstId, secondId).some((treaty) => kinds.includes(treaty.kind));
}

function activeWarFor(state, firstId, secondId) {
  const key = pairKey(firstId, secondId);
  return state.wars.find((war) => war.status === "active" && pairKey(war.aggressorId, war.defenderId) === key) ?? null;
}

function isOccupied(state, settlementId) {
  return state.territorialControl.some((entry) => entry.settlementId === settlementId);
}

function establishContact(world, state, first, second, distance, firstPopulation, secondPopulation) {
  const similarity = cultureSimilarity(first, second);
  const hasTrade = world.tradeRoutes.some((route) => route.status === "active"
    && pairKey(...route.settlementIds) === pairKey(first.id, second.id));
  const relation = {
    id: nextId(state, "relation"),
    settlementIds: sortedPair(first.id, second.id),
    score: clamp((similarity - 0.5) * 34 + (hasTrade ? 12 : 0) - distance / CONTACT_RADIUS * 4, -30, 30),
    trust: clamp(0.35 + similarity * 0.35 + (hasTrade ? 0.1 : 0), 0, 1),
    grievances: 0,
    status: "neutral",
    distance,
    contactDay: world.day,
    lastUpdatedDay: world.day
  };
  state.relations.push(relation);
  recordEvent(world, "contatto_diplomatico",
    first.name + " e " + second.name + " hanno avviato contatti diplomatici",
    [{ kind: "prossimita_geografica", distanza: distance },
      { kind: "affinita_culturale", valore: similarity },
      { kind: "popolazioni", valori: [firstPopulation, secondPopulation] }],
    [{ kind: "relazione_creata", relationId: relation.id, punteggioIniziale: relation.score }],
    [first.id, second.id]);
  return relation;
}

function signTreaty(world, state, relation, kind, durationDays, reason) {
  if (hasTreaty(state, ...relation.settlementIds, [kind])) return null;
  const treaty = {
    id: nextId(state, "treaty"),
    settlementIds: [...relation.settlementIds],
    kind,
    signedDay: world.day,
    expiresDay: world.day + durationDays,
    status: "active"
  };
  state.treaties.push(treaty);
  const first = treaty.settlementIds[0], second = treaty.settlementIds[1];
  recordEvent(world, "trattato_firmato",
    "È stato firmato un trattato di " + kind + " tra gli insediamenti " + first + " e " + second,
    [{ kind: "relazione_diplomatica", relationId: relation.id, punteggio: relation.score },
      { kind: "motivazione", valore: reason }],
    [{ kind: "trattato_attivo", treatyId: treaty.id, tipo: kind, scadenza: treaty.expiresDay }],
    treaty.settlementIds);
  return treaty;
}

function expireAndBreakTreaties(world, state, relation) {
  for (const treaty of activeTreatiesFor(state, ...relation.settlementIds)) {
    if (treaty.expiresDay <= world.day) {
      treaty.status = "expired";
      recordEvent(world, "trattato_scaduto", "È scaduto il trattato di " + treaty.kind,
        [{ kind: "scadenza_naturale", expiresDay: treaty.expiresDay }],
        [{ kind: "trattato_non_piu_vincolante", treatyId: treaty.id }], treaty.settlementIds);
    } else if (relation.score <= -48 && ["non_aggressione", "cooperazione_commerciale", "alleanza_difensiva"].includes(treaty.kind)) {
      treaty.status = "broken";
      recordEvent(world, "trattato_violato", "La relazione deteriorata ha interrotto il trattato di " + treaty.kind,
        [{ kind: "ostilita_crescente", punteggio: relation.score, rimostranze: relation.grievances }],
        [{ kind: "trattato_interrotto", treatyId: treaty.id }], treaty.settlementIds);
    }
  }
}

function updateRelation(world, state, relation, first, second, populations) {
  const distance = Math.hypot(first.x - second.x, first.y - second.y);
  const similarity = cultureSimilarity(first, second);
  const pressureA = resourcePressure(first, populations.get(first.id) ?? 0);
  const pressureB = resourcePressure(second, populations.get(second.id) ?? 0);
  const trade = world.tradeRoutes.find((route) => route.status === "active"
    && pairKey(...route.settlementIds) === pairKey(first.id, second.id));
  const borderCompetition = distance < 18 ? 1 : 0;
  const tradeBonus = trade ? 2.6 : 0;
  const pressure = pressureA + pressureB;

  relation.score = clamp(relation.score + (similarity - 0.5) * 5.2 + tradeBonus
    - pressure * 2.8 - borderCompetition * 1.1, -100, 100);
  relation.trust = clamp(relation.trust + (similarity - 0.5) * 0.018
    + (trade ? 0.014 : -0.006) - pressure * 0.008, 0, 1);
  relation.grievances = clamp(relation.grievances + pressure * 1.7 + borderCompetition * 0.7
    - (trade ? 1.1 : 0), 0, 100);
  relation.distance = distance;
  relation.lastUpdatedDay = world.day;

  expireAndBreakTreaties(world, state, relation);
  const activeWar = activeWarFor(state, first.id, second.id);
  if (!activeWar && relation.score >= 36) {
    signTreaty(world, state, relation, "non_aggressione", 4 * 366, "riduzione del rischio di conflitto");
  }
  if (!activeWar && trade && relation.score >= 58) {
    signTreaty(world, state, relation, "cooperazione_commerciale", 5 * 366, "scambi ripetuti tra comunità");
  }
  if (!activeWar && relation.score >= 74) {
    signTreaty(world, state, relation, "alleanza_difensiva", 5 * 366, "fiducia diplomatica consolidata");
  }

  relation.status = activeWar ? "war"
    : hasTreaty(state, first.id, second.id, ["alleanza_difensiva"]) ? "allied"
      : relation.score >= 28 ? "friendly" : relation.score <= -30 ? "hostile" : "neutral";
}

const CULTURAL_KEYS = ["cooperation", "curiosity", "spirituality", "tradition"];

function culturalProfile(residents) {
  const count = Math.max(1, residents.length);
  const traits = Object.fromEntries(CULTURAL_KEYS.map((key) => [key,
    residents.reduce((sum, person) => sum + (person.culture?.[key] ?? 0.5), 0) / count]));
  const beliefs = [0, 1, 2].map((index) => residents.reduce((sum, person) =>
    sum + (person.culture?.beliefVector?.[index] ?? 0.5), 0) / count);
  return { traits, beliefs };
}

function culturalDistance(first, second) {
  const traitDistance = CULTURAL_KEYS.reduce((sum, key) =>
    sum + Math.abs(first.traits[key] - second.traits[key]), 0);
  const beliefDistance = first.beliefs.reduce((sum, value, index) =>
    sum + Math.abs(value - second.beliefs[index]), 0);
  return (traitDistance + beliefDistance) / (CULTURAL_KEYS.length + 3);
}

function exchangeCulture(world, state, relation, first, second) {
  if (activeWarFor(state, first.id, second.id)) return;
  const trade = world.tradeRoutes.find((route) => route.status === "active"
    && pairKey(...route.settlementIds) === pairKey(first.id, second.id));
  const cooperativeTreaties = activeTreatiesFor(state, first.id, second.id)
    .filter((treaty) => ["cooperazione_commerciale", "alleanza_difensiva"].includes(treaty.kind));
  if (!trade && cooperativeTreaties.length === 0) return;

  const firstResidents = livingPopulation(world, first.id).sort((a, b) => a.id - b.id);
  const secondResidents = livingPopulation(world, second.id).sort((a, b) => a.id - b.id);
  if (firstResidents.length === 0 || secondResidents.length === 0) return;
  const firstProfile = culturalProfile(firstResidents);
  const secondProfile = culturalProfile(secondResidents);
  const distanceBefore = culturalDistance(firstProfile, secondProfile);
  if (distanceBefore < 0.015) return;

  const exposure = clamp((trade ? 0.24 : 0.06)
    + (cooperativeTreaties.length > 0 ? 0.16 : 0) + relation.trust * 0.12, 0, 0.65);
  const adaptation = trade ? 0.02 : 0.009;
  const diffuse = (residents, source) => {
    const changed = [];
    for (const person of residents) {
      if (!person.culture || random(world) >= exposure) continue;
      let modified = false;
      for (const key of CULTURAL_KEYS) {
        const previous = person.culture[key] ?? 0.5;
        const next = clamp(previous + (source.traits[key] - previous) * adaptation, 0, 1);
        if (Math.abs(next - previous) > 1e-9) {
          person.culture[key] = next;
          modified = true;
        }
      }
      if (!Array.isArray(person.culture.beliefVector)) person.culture.beliefVector = [0.5, 0.5, 0.5];
      for (let index = 0; index < 3; index += 1) {
        const previous = person.culture.beliefVector[index] ?? 0.5;
        const next = clamp(previous + (source.beliefs[index] - previous) * adaptation * 0.7, 0, 1);
        if (Math.abs(next - previous) > 1e-9) {
          person.culture.beliefVector[index] = next;
          modified = true;
        }
      }
      if (modified) changed.push(person.id);
    }
    return changed;
  };
  const changedFirst = diffuse(firstResidents, secondProfile);
  const changedSecond = diffuse(secondResidents, firstProfile);
  if (changedFirst.length + changedSecond.length === 0) return;
  const distanceAfter = culturalDistance(culturalProfile(firstResidents), culturalProfile(secondResidents));
  if (distanceAfter >= distanceBefore) return;

  const event = recordEvent(world, "diffusione_culturale",
    "Gli scambi tra " + first.name + " e " + second.name + " hanno favorito la circolazione di pratiche e credenze",
    [{ kind: "relazione_diplomatica", relationId: relation.id, fiducia: relation.trust },
      { kind: "rotta_commerciale", routeId: trade?.id ?? null },
      { kind: "trattati_cooperativi", treatyIds: cooperativeTreaties.map((treaty) => treaty.id) },
      { kind: "distanza_culturale_iniziale", valore: distanceBefore }],
    [{ kind: "adattamento_culturale", primoInsediamento: changedFirst.length,
      secondoInsediamento: changedSecond.length, distanzaPrima: distanceBefore, distanzaDopo: distanceAfter }],
    [first.id, second.id]);
  event.personIds = [...changedFirst, ...changedSecond];
}

function militaryStrength(world, settlement, residents, defending = false) {
  const adults = residents.filter((person) => person.ageDays >= ADULT_AGE_DAYS);
  if (adults.length === 0) return 0;
  const leadership = adults.reduce((sum, person) => sum + (person.skills?.leadership ?? 0.3), 0) / adults.length;
  const equipment = clamp(settlement.resources.tools / Math.max(1, adults.length * 0.3), 0, 1);
  const metallurgy = settlement.technologies.includes("metallurgia") ? 1.18 : 1;
  const treasury = clamp(settlement.resources.treasury / Math.max(1, adults.length * 2), 0, 1);
  const base = adults.length * (0.65 + leadership * 0.7) * (1 + equipment * 0.32 + treasury * 0.12) * metallurgy;
  return base * (defending ? 1.12 : 1);
}

function alliedDefence(world, state, defenderId, attackerId, populationsBySettlement) {
  let support = 0;
  for (const relation of state.relations) {
    if (!relation.settlementIds.includes(defenderId)) continue;
    const allyId = relation.settlementIds.find((id) => id !== defenderId);
    if (!hasTreaty(state, defenderId, allyId, ["alleanza_difensiva"]) || activeWarFor(state, allyId, attackerId)) continue;
    const ally = world.settlements.find((settlement) => settlement.id === allyId);
    if (!ally || isOccupied(state, allyId)) continue;
    const residents = populationsBySettlement.get(allyId) ?? [];
    support += militaryStrength(world, ally, residents) * 0.22;
  }
  return support;
}

function woundResidents(world, settlementId, count) {
  const residents = livingPopulation(world, settlementId)
    .filter((person) => person.ageDays >= ADULT_AGE_DAYS)
    .sort((a, b) => a.health - b.health || a.id - b.id);
  const wounded = residents.slice(0, Math.min(count, residents.length));
  for (const person of wounded) person.health = Math.max(1, person.health - 8 - random(world) * 16);
  return wounded.map((person) => person.id);
}

function consumeWarSupplies(settlement, population) {
  const costs = {
    food: Math.min(settlement.resources.food, population * 0.12),
    water: Math.min(settlement.resources.water, population * 0.1),
    tools: Math.min(settlement.resources.tools, population * 0.006),
    treasury: Math.min(settlement.resources.treasury, population * 0.025)
  };
  for (const [resource, amount] of Object.entries(costs)) settlement.resources[resource] -= amount;
  return costs;
}

function endWar(world, state, war, outcome, winnerId) {
  war.status = "ended";
  war.endedDay = world.day;
  war.outcome = outcome;
  war.winnerId = winnerId;
  const relation = relationFor(state, war.aggressorId, war.defenderId);
  if (relation) {
    relation.score = clamp(relation.score + 18, -100, 100);
    relation.grievances = Math.max(0, relation.grievances - 16);
    relation.status = "hostile";
  }
  const peace = relation ? signTreaty(world, state, relation, "pace", 10 * 366, "cessazione delle ostilità") : null;
  recordEvent(world, "pace_firmata", "Le ostilità tra due insediamenti sono cessate",
    [{ kind: "esito_militare", warId: war.id, outcome, winnerId }],
    [{ kind: "guerra_conclusa", warId: war.id, treatyId: peace?.id ?? null }],
    [war.aggressorId, war.defenderId]);
}

function occupySettlement(world, state, war) {
  const existing = state.territorialControl.find((entry) => entry.settlementId === war.defenderId);
  const control = {
    settlementId: war.defenderId,
    controllerSettlementId: war.aggressorId,
    sinceDay: world.day,
    warId: war.id
  };
  if (existing) Object.assign(existing, control);
  else state.territorialControl.push(control);
  recordEvent(world, "territorio_occupato",
    "L'insediamento " + war.defenderId + " è passato sotto il controllo di " + war.aggressorId,
    [{ kind: "conquista_militare", warId: war.id, battaglie: war.battles },
      { kind: "controllo_precedente", settlementId: war.defenderId }],
    [{ kind: "controllo_territoriale_trasferito", settlementId: war.defenderId,
      controllerSettlementId: war.aggressorId, sinceDay: world.day }],
    [war.aggressorId, war.defenderId]);
  endWar(world, state, war, "occupazione", war.aggressorId);
}

function advanceBattle(world, state, war) {
  const attacker = world.settlements.find((settlement) => settlement.id === war.aggressorId);
  const defender = world.settlements.find((settlement) => settlement.id === war.defenderId);
  if (!attacker || !defender) {
    endWar(world, state, war, "interruzione_per_assenza", null);
    return;
  }
  const populations = new Map(world.settlements.map((settlement) => [settlement.id, livingPopulation(world, settlement.id)]));
  const attackers = populations.get(attacker.id) ?? [];
  const defenders = populations.get(defender.id) ?? [];
  if (attackers.length < 4 || defenders.length < 4) {
    endWar(world, state, war, "cessazione_per_spopolamento", null);
    return;
  }
  const attackerStrength = militaryStrength(world, attacker, attackers) * (0.92 + random(world) * 0.16);
  const defenderStrength = militaryStrength(world, defender, defenders, true)
    + alliedDefence(world, state, defender.id, attacker.id, populations);
  const attackerWon = random(world) * (attackerStrength + defenderStrength) < attackerStrength;
  const attackerCosts = consumeWarSupplies(attacker, attackers.length);
  const defenderCosts = consumeWarSupplies(defender, defenders.length);
  const attackerWounded = woundResidents(world, attacker.id,
    Math.max(1, Math.round(attackers.length * (0.012 + random(world) * 0.018))));
  const defenderWounded = woundResidents(world, defender.id,
    Math.max(1, Math.round(defenders.length * (0.012 + random(world) * 0.018))));
  war.battles += 1;
  war.lastBattleDay = world.day;
  if (attackerWon) war.attackerProgress += 1;
  else war.defenderProgress += 1;
  const winnerId = attackerWon ? attacker.id : defender.id;
  recordEvent(world, "battaglia",
    "Scontro tra " + attacker.name + " e " + defender.name + ": prevale " + (attackerWon ? attacker.name : defender.name),
    [{ kind: "conflitto_attivo", warId: war.id },
      { kind: "forza_militare", aggressore: attackerStrength, difensore: defenderStrength }],
    [{ kind: "esito_battaglia", winnerId, attackerProgress: war.attackerProgress,
      defenderProgress: war.defenderProgress },
      { kind: "feriti", aggressore: attackerWounded.length, difensore: defenderWounded.length,
        personIds: [...attackerWounded, ...defenderWounded] },
      { kind: "costi_di_guerra", aggressore: attackerCosts, difensore: defenderCosts }],
    [attacker.id, defender.id]);

  if (war.attackerProgress >= 3) occupySettlement(world, state, war);
  else if (war.defenderProgress >= 3) endWar(world, state, war, "resistenza_difensiva", defender.id);
  else if (war.battles >= 10) endWar(world, state, war, "logoramento", null);
}

function maybeDeclareWar(world, state, relation, first, second, populations) {
  if (relation.score > -68 || relation.grievances < 22 || activeWarFor(state, first.id, second.id)) return;
  if (hasTreaty(state, first.id, second.id, ["non_aggressione", "alleanza_difensiva", "pace"])) return;
  if (isOccupied(state, first.id) || isOccupied(state, second.id)) return;
  const firstPopulation = populations.get(first.id) ?? 0;
  const secondPopulation = populations.get(second.id) ?? 0;
  if (firstPopulation < 8 || secondPopulation < 8) return;

  const firstPressure = resourcePressure(first, firstPopulation);
  const secondPressure = resourcePressure(second, secondPopulation);
  const aggressor = firstPressure > secondPressure ? first : secondPressure > firstPressure ? second
    : first.id < second.id ? first : second;
  const defender = aggressor.id === first.id ? second : first;
  const war = {
    id: nextId(state, "war"),
    aggressorId: aggressor.id,
    defenderId: defender.id,
    settlementIds: sortedPair(aggressor.id, defender.id),
    declaredDay: world.day,
    lastBattleDay: world.day,
    status: "active",
    outcome: null,
    winnerId: null,
    endedDay: null,
    battles: 0,
    attackerProgress: 0,
    defenderProgress: 0
  };
  state.wars.push(war);
  relation.status = "war";
  recordEvent(world, "invasione",
    aggressor.name + " ha avviato un'invasione contro " + defender.name,
    [{ kind: "ostilita_accumulata", punteggio: relation.score, rimostranze: relation.grievances },
      { kind: "pressione_sulle_risorse", aggressore: firstPressure, difensore: secondPressure }],
    [{ kind: "guerra_dichiarata", warId: war.id, aggressorId: aggressor.id, defenderId: defender.id }],
    [aggressor.id, defender.id]);
}

function updateRelationsAndTreaties(world, state) {
  const settlements = world.settlements.filter((settlement) => livingPopulation(world, settlement.id).length >= 4)
    .sort((a, b) => a.id - b.id);
  const populations = new Map(settlements.map((settlement) => [settlement.id, livingPopulation(world, settlement.id).length]));
  for (let firstIndex = 0; firstIndex < settlements.length; firstIndex += 1) {
    for (let secondIndex = firstIndex + 1; secondIndex < settlements.length; secondIndex += 1) {
      const first = settlements[firstIndex], second = settlements[secondIndex];
      if (isOccupied(state, first.id) || isOccupied(state, second.id)) continue;
      const distance = Math.hypot(first.x - second.x, first.y - second.y);
      if (distance > CONTACT_RADIUS) continue;
      let relation = relationFor(state, first.id, second.id);
      if (!relation) relation = establishContact(world, state, first, second, distance,
        populations.get(first.id), populations.get(second.id));
      const relationNeedsUpdate = relation.lastUpdatedDay !== world.day;
      if (relationNeedsUpdate) updateRelation(world, state, relation, first, second, populations);
      maybeDeclareWar(world, state, relation, first, second, populations);
      if (relationNeedsUpdate) exchangeCulture(world, state, relation, first, second);
    }
  }
  return populations;
}

function advanceWars(world, state) {
  for (const war of state.wars.filter((item) => item.status === "active").sort((a, b) => a.id - b.id)) {
    if (world.day - war.lastBattleDay >= 365) advanceBattle(world, state, war);
  }
}

function expireTreatiesOnCurrentDay(world, state) {
  for (const treaty of state.treaties) {
    if (treaty.status !== "active" || treaty.expiresDay > world.day) continue;
    treaty.status = "expired";
    recordEvent(world, "trattato_scaduto", "È scaduto il trattato di " + treaty.kind,
      [{ kind: "scadenza_naturale", expiresDay: treaty.expiresDay }],
      [{ kind: "trattato_non_piu_vincolante", treatyId: treaty.id }], treaty.settlementIds);
    const relation = relationFor(state, ...treaty.settlementIds);
    if (!relation) continue;
    const activeWar = activeWarFor(state, ...treaty.settlementIds);
    relation.status = activeWar ? "war"
      : hasTreaty(state, ...treaty.settlementIds, ["alleanza_difensiva"]) ? "allied"
        : relation.score >= 28 ? "friendly" : relation.score <= -30 ? "hostile" : "neutral";
  }
}

export function advanceGeopolitics(world) {
  const state = ensureGeopolitics(world);
  expireTreatiesOnCurrentDay(world, state);
  const date = calendarDate(world.day);
  if (date.year === 0 || date.dayOfYear !== 0) return state;
  updateRelationsAndTreaties(world, state);
  advanceWars(world, state);
  assertGeopoliticsInvariants(world);
  return state;
}

export function assertGeopoliticsInvariants(world) {
  const state = ensureGeopolitics(world);
  const settlementIds = new Set(world.settlements.map((settlement) => settlement.id));
  const relationIds = new Set(), relationPairs = new Set(), treatyIds = new Set();
  const warIds = new Set(), activeWarPairs = new Set(), controlIds = new Set();
  let maxRelation = 0, maxTreaty = 0, maxWar = 0;

  assert(state.relations.length <= MAX_RELATIONS, "Limite delle relazioni diplomatiche superato");
  for (const relation of state.relations) {
    maxRelation = Math.max(maxRelation, relation.id);
    assert(Number.isSafeInteger(relation.id) && relation.id > 0 && !relationIds.has(relation.id), "Identificativo diplomatico duplicato");
    relationIds.add(relation.id);
    assert(Array.isArray(relation.settlementIds) && relation.settlementIds.length === 2
      && relation.settlementIds[0] !== relation.settlementIds[1]
      && relation.settlementIds.every((id) => settlementIds.has(id)), "Partecipanti diplomatici non validi");
    const key = pairKey(...relation.settlementIds);
    assert(!relationPairs.has(key), "Relazione diplomatica duplicata");
    relationPairs.add(key);
    assert(Number.isFinite(relation.score) && relation.score >= -100 && relation.score <= 100
      && Number.isFinite(relation.trust) && relation.trust >= 0 && relation.trust <= 1
      && Number.isFinite(relation.grievances) && relation.grievances >= 0 && relation.grievances <= 100,
      "Valori della relazione diplomatica non validi");
    assert(["neutral", "friendly", "hostile", "allied", "war"].includes(relation.status), "Stato diplomatico non valido");
    assert(Number.isSafeInteger(relation.contactDay) && relation.contactDay >= 0 && relation.contactDay <= world.day
      && Number.isSafeInteger(relation.lastUpdatedDay) && relation.lastUpdatedDay >= relation.contactDay
      && relation.lastUpdatedDay <= world.day, "Data della relazione diplomatica non valida");
  }
  for (const treaty of state.treaties) {
    maxTreaty = Math.max(maxTreaty, treaty.id);
    assert(Number.isSafeInteger(treaty.id) && treaty.id > 0 && !treatyIds.has(treaty.id), "Identificativo del trattato duplicato");
    treatyIds.add(treaty.id);
    assert(Array.isArray(treaty.settlementIds) && treaty.settlementIds.length === 2
      && treaty.settlementIds.every((id) => settlementIds.has(id)) && treaty.settlementIds[0] !== treaty.settlementIds[1],
      "Partecipanti del trattato non validi");
    assert(["non_aggressione", "cooperazione_commerciale", "alleanza_difensiva", "pace"].includes(treaty.kind)
      && ["active", "expired", "broken"].includes(treaty.status), "Trattato non valido");
    assert(Number.isSafeInteger(treaty.signedDay) && treaty.signedDay >= 0 && treaty.signedDay <= world.day
      && Number.isSafeInteger(treaty.expiresDay) && treaty.expiresDay > treaty.signedDay, "Date del trattato non valide");
    assert(relationPairs.has(pairKey(...treaty.settlementIds)), "Trattato senza relazione diplomatica");
    if (treaty.status === "active") {
      assert(treaty.expiresDay > world.day, "Trattato attivo già scaduto");
    } else if (treaty.status === "expired") {
      assert(treaty.expiresDay <= world.day, "Trattato dichiarato scaduto prima della scadenza");
    }
  }
  for (const war of state.wars) {
    maxWar = Math.max(maxWar, war.id);
    assert(Number.isSafeInteger(war.id) && war.id > 0 && !warIds.has(war.id), "Identificativo di guerra duplicato");
    warIds.add(war.id);
    assert(settlementIds.has(war.aggressorId) && settlementIds.has(war.defenderId)
      && war.aggressorId !== war.defenderId && Array.isArray(war.settlementIds)
      && pairKey(...war.settlementIds) === pairKey(war.aggressorId, war.defenderId), "Partecipanti della guerra non validi");
    assert(["active", "ended"].includes(war.status) && Number.isSafeInteger(war.declaredDay)
      && war.declaredDay >= 0 && war.declaredDay <= world.day && Number.isSafeInteger(war.lastBattleDay)
      && war.lastBattleDay >= war.declaredDay && war.lastBattleDay <= world.day, "Cronologia della guerra non valida");
    assert(Number.isInteger(war.battles) && war.battles >= 0 && Number.isInteger(war.attackerProgress)
      && war.attackerProgress >= 0 && Number.isInteger(war.defenderProgress) && war.defenderProgress >= 0,
      "Progressione della guerra non valida");
    if (war.status === "active") {
      const key = pairKey(war.aggressorId, war.defenderId);
      assert(!activeWarPairs.has(key), "Più guerre attive tra gli stessi insediamenti");
      activeWarPairs.add(key);
      assert(war.endedDay === null && war.outcome === null, "Esito di una guerra ancora attiva non valido");
    } else {
      assert(Number.isSafeInteger(war.endedDay) && war.endedDay >= war.declaredDay && war.endedDay <= world.day
        && typeof war.outcome === "string", "Conclusione della guerra non valida");
    }
  }
  const warsById = new Map(state.wars.map((war) => [war.id, war]));
  for (const control of state.territorialControl) {
    assert(settlementIds.has(control.settlementId) && settlementIds.has(control.controllerSettlementId)
      && control.settlementId !== control.controllerSettlementId && !controlIds.has(control.settlementId),
      "Controllo territoriale duplicato o non valido");
    controlIds.add(control.settlementId);
    assert(warIds.has(control.warId) && Number.isSafeInteger(control.sinceDay)
      && control.sinceDay >= 0 && control.sinceDay <= world.day, "Origine del controllo territoriale non valida");
    const originWar = warsById.get(control.warId);
    assert(originWar.status === "ended" && originWar.outcome === "occupazione"
      && originWar.winnerId === control.controllerSettlementId
      && originWar.defenderId === control.settlementId,
      "Controllo territoriale non giustificato dall'esito della guerra");
  }
  assert(state.nextIds.relation > maxRelation && state.nextIds.treaty > maxTreaty && state.nextIds.war > maxWar,
    "Contatori diplomatici non coerenti");
  return true;
}

export function geopoliticsView(world) {
  const state = ensureGeopolitics(world);
  const names = new Map(world.settlements.map((settlement) => [settlement.id, settlement.name]));
  return {
    summary: {
      relations: state.relations.length,
      activeTreaties: state.treaties.filter((treaty) => treaty.status === "active").length,
      activeWars: state.wars.filter((war) => war.status === "active").length,
      occupiedSettlements: state.territorialControl.length
    },
    relations: state.relations.map((relation) => ({
      ...relation,
      names: relation.settlementIds.map((id) => names.get(id) ?? ("Insediamento " + id))
    })),
    treaties: state.treaties.filter((treaty) => treaty.status === "active").map((treaty) => ({
      ...treaty,
      names: treaty.settlementIds.map((id) => names.get(id) ?? ("Insediamento " + id))
    })),
    wars: state.wars.filter((war) => war.status === "active").map((war) => ({
      ...war,
      aggressorName: names.get(war.aggressorId) ?? ("Insediamento " + war.aggressorId),
      defenderName: names.get(war.defenderId) ?? ("Insediamento " + war.defenderId)
    })),
    territorialControl: state.territorialControl.map((entry) => ({
      ...entry,
      settlementName: names.get(entry.settlementId) ?? ("Insediamento " + entry.settlementId),
      controllerName: names.get(entry.controllerSettlementId) ?? ("Insediamento " + entry.controllerSettlementId)
    }))
  };
}
