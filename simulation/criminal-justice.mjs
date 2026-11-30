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
  let remaining = dayIndex, year = 0;
  while (remaining >= (isLeapYear(year) ? 366 : 365)) {
    remaining -= isLeapYear(year) ? 366 : 365;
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

function assert(condition, message) {
  if (!condition) throw new TypeError(message);
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function hashSeed(seed, settlementId) {
  const value = String(seed ?? "world3d") + ":criminal-justice:" + settlementId;
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0 || 0x9e3779b9;
}

function random(state) {
  let value = state.rngState >>> 0;
  value ^= value << 13;
  value ^= value >>> 17;
  value ^= value << 5;
  state.rngState = value >>> 0;
  return state.rngState / 0x100000000;
}

function recordEvent(world, type, summary, causes, effects, personIds, settlementId) {
  const event = {
    id: world.nextIds.event,
    day: world.day,
    date: calendarDate(world.day),
    type,
    summary,
    causes: causes.map((cause) => ({ ...cause })),
    effects: effects.map((effect) => ({ ...effect })),
    personIds: [...personIds],
    settlementIds: [settlementId]
  };
  world.nextIds.event += 1;
  world.events.push(event);
  return event;
}

function activeLaw(state) {
  return state.laws.find((law) => law.code === "furto_e_restituzione" && law.active) ?? null;
}

export function ensureCriminalJustice(world, settlement) {
  assert(world && settlement?.governance, "Insediamento non valido per la giustizia penale");
  if (!settlement.governance.criminalJustice) {
    settlement.governance.criminalJustice = {
      schemaVersion: 1,
      rngState: hashSeed(world.seed, settlement.id),
      nextCaseId: 1,
      lastProcessedYear: -1,
      lastIncidentYear: -1,
      laws: [],
      cases: []
    };
  }
  return settlement.governance.criminalJustice;
}

function reviewCriminalLaw(world, settlement, residents, state) {
  if (activeLaw(state)) return activeLaw(state);
  const byId = new Map(residents.map((person) => [person.id, person]));
  const council = settlement.governance.councilMemberIds
    .map((id) => byId.get(id))
    .filter((person) => person?.alive);
  if (council.length === 0) return null;

  const votes = council.map((person) => {
    const support = clamp(person.culture.cooperation * 0.65 + person.skills.leadership * 0.35, 0, 1);
    return { personId: person.id, support, inFavor: support >= 0.55 };
  });
  const votesInFavor = votes.filter((vote) => vote.inFavor).length;
  if (votesInFavor < Math.floor(council.length / 2) + 1) return null;

  const law = {
    code: "furto_e_restituzione",
    enactedDay: world.day,
    active: true,
    votes
  };
  state.laws.push(law);
  recordEvent(world, "legge_penale_approvata",
    "Il consiglio ha approvato una norma contro l'appropriazione illecita dei beni",
    [{ kind: "deliberazione_del_consiglio", votiFavorevoli: votesInFavor, votiTotali: votes.length }],
    [{ kind: "norma_attiva", codice: law.code, criterio: "maggioranza_dei_consiglieri" }],
    votes.map((vote) => vote.personId), settlement.id);
  return law;
}

function wealthInequality(residents) {
  const values = residents.map((person) => Math.max(0, person.wealth)).sort((a, b) => a - b);
  const total = values.reduce((sum, value) => sum + value, 0);
  if (values.length < 2 || total <= 0) return 0;
  let weighted = 0;
  for (let index = 0; index < values.length; index += 1) {
    weighted += (2 * (index + 1) - values.length - 1) * values[index];
  }
  return clamp(weighted / (values.length * total), 0, 1);
}

function resolveCriminalCase(world, settlement, justiceCase, state) {
  if (justiceCase.status !== "in_attesa_di_legge" || !activeLaw(state)) return false;
  const peopleById = new Map(world.people.map((person) => [person.id, person]));
  const offender = peopleById.get(justiceCase.offenderId);
  const victim = peopleById.get(justiceCase.victimId);
  const council = settlement.governance.councilMemberIds
    .map((id) => peopleById.get(id))
    .filter((person) => person?.alive && person.settlementId === settlement.id);
  if (council.length === 0) return false;

  if (!offender?.alive || !victim?.alive) {
    justiceCase.status = "estinta";
    justiceCase.resolvedDay = world.day;
    justiceCase.resolution = {
      lawCode: "furto_e_restituzione",
      conviction: false,
      votes: [],
      restitution: 0,
      reason: !offender?.alive ? "decesso_della_persona_accusata" : "decesso_della_persona_danneggiata"
    };
  } else {
    const votes = council.map((person) => {
      const support = clamp(justiceCase.evidence.strength * 0.55
        + person.skills.leadership * 0.2 + person.culture.cooperation * 0.25, 0, 1);
      return { personId: person.id, support, inFavor: support >= 0.55 };
    });
    const votesInFavor = votes.filter((vote) => vote.inFavor).length;
    const conviction = votesInFavor >= Math.floor(council.length / 2) + 1;
    let restitution = 0;
    if (conviction) {
      restitution = Math.min(justiceCase.amount, Math.max(0, offender.wealth));
      offender.wealth -= restitution;
      victim.wealth += restitution;
    }
    justiceCase.status = conviction ? "condannato" : "assolto";
    justiceCase.resolvedDay = world.day;
    justiceCase.resolution = {
      lawCode: "furto_e_restituzione",
      conviction,
      votes,
      restitution,
      reason: conviction ? "prova_sufficiente_secondo_la_maggioranza" : "maggioranza_non_raggiunta"
    };
  }

  const conviction = justiceCase.status === "condannato";
  settlement.governance.publicOrder = clamp(
    settlement.governance.publicOrder + (conviction ? 0.012 : -0.006), 0, 1
  );
  recordEvent(world, "sentenza_penale",
    conviction
      ? "Il procedimento per appropriazione illecita si è concluso con condanna e restituzione"
      : justiceCase.status === "assolto"
        ? "Il procedimento per appropriazione illecita si è concluso con assoluzione"
        : "Il procedimento penale si è estinto per il decesso di una delle parti",
    [
      { kind: "applicazione_della_norma", lawCode: "furto_e_restituzione" },
      { kind: "valutazione_delle_prove", forza: justiceCase.evidence.strength }
    ],
    [
      { kind: "esito_giudiziario", stato: justiceCase.status },
      { kind: "restituzione", importo: justiceCase.resolution.restitution }
    ],
    [justiceCase.offenderId, justiceCase.victimId, ...justiceCase.evidence.witnessIds],
    settlement.id);
  return true;
}

function maybeOpenTheftCase(world, settlement, residents, state, year) {
  if (state.lastIncidentYear === year || residents.length < 4) return null;
  const scarcity = residents.filter((person) => person.needs.food >= 65 || person.needs.water >= 65).length
    / residents.length;
  const inequality = wealthInequality(residents);
  const publicOrder = clamp(settlement.governance.publicOrder, 0, 1);
  const pressure = clamp(scarcity * 0.55 + inequality * 0.25 + (1 - publicOrder) * 0.2, 0, 1);
  if (pressure < 0.22) return null;
  const chance = clamp((pressure - 0.15) * 1.3, 0, 0.78);
  if (random(state) >= chance) return null;

  const maximumWealth = Math.max(1, ...residents.map((person) => Math.max(0, person.wealth)));
  const offender = [...residents].sort((a, b) => {
    const score = (person) => Math.max(person.needs.food, person.needs.water) / 100 * 0.65
      + (1 - Math.min(1, Math.max(0, person.wealth) / maximumWealth)) * 0.25
      + (1 - person.culture.cooperation) * 0.1;
    return score(b) - score(a) || a.id - b.id;
  })[0];
  const victim = [...residents]
    .filter((person) => person.id !== offender.id && person.wealth > 0.05)
    .sort((a, b) => b.wealth - a.wealth || a.id - b.id)[0];
  if (!victim) return null;

  const amount = Math.min(victim.wealth, Math.max(0.1, 0.5 + pressure * 1.5));
  if (amount <= 0) return null;
  victim.wealth -= amount;
  offender.wealth += amount;

  const witnessChance = 0.35 + (1 - publicOrder) * 0.25;
  const witnessIds = residents
    .filter((person) => person.id !== offender.id && person.id !== victim.id)
    .sort((a, b) => a.id - b.id)
    .filter(() => random(state) < witnessChance)
    .slice(0, 3)
    .map((person) => person.id);
  const evidenceStrength = clamp(0.42 + witnessIds.length * 0.1 + (1 - publicOrder) * 0.08, 0, 0.9);
  const justiceCase = {
    id: state.nextCaseId,
    kind: "furto",
    openedDay: world.day,
    offenderId: offender.id,
    victimId: victim.id,
    amount,
    evidence: { witnessIds, strength: evidenceStrength },
    status: "in_attesa_di_legge",
    resolvedDay: null,
    resolution: null
  };
  state.nextCaseId += 1;
  state.lastIncidentYear = year;
  state.cases.push(justiceCase);
  recordEvent(world, "procedimento_penale_aperto",
    "È stato aperto un procedimento per appropriazione illecita di beni",
    [
      { kind: "pressione_sociale", scarsita: scarcity, disuguaglianza: inequality, ordine_pubblico: publicOrder },
      { kind: "trasferimento_contestato", importo: amount, persona_danneggiata: victim.id }
    ],
    [
      { kind: "procedimento_avviato", causaId: justiceCase.id },
      { kind: "valutazione_iniziale_delle_prove", forza: evidenceStrength, testimoni: witnessIds.length }
    ],
    [offender.id, victim.id, ...witnessIds], settlement.id);
  return justiceCase;
}

export function advanceCriminalJustice(world, settlement, residents) {
  const state = ensureCriminalJustice(world, settlement);
  const date = calendarDate(world.day);
  if (date.year === 0 || date.dayOfYear !== 0 || state.lastProcessedYear === date.year) return state;
  state.lastProcessedYear = date.year;

  reviewCriminalLaw(world, settlement, residents, state);
  for (const justiceCase of state.cases) resolveCriminalCase(world, settlement, justiceCase, state);
  const newCase = maybeOpenTheftCase(world, settlement, residents, state, date.year);
  if (newCase) resolveCriminalCase(world, settlement, newCase, state);
  return state;
}

export function pendingCriminalJusticeParticipants(settlement) {
  const state = settlement?.governance?.criminalJustice;
  if (!state) return [];
  return state.cases
    .filter((justiceCase) => justiceCase.status === "in_attesa_di_legge")
    .flatMap((justiceCase) => [justiceCase.offenderId, justiceCase.victimId]);
}

export function assertCriminalJusticeInvariants(world, settlement) {
  const state = settlement.governance.criminalJustice;
  assert(state && state.schemaVersion === 1, "Stato della giustizia penale mancante o non supportato");
  assert(Number.isInteger(state.rngState) && state.rngState > 0 && state.rngState <= 0xffffffff,
    "Generatore casuale della giustizia penale non valido");
  assert(Number.isSafeInteger(state.nextCaseId) && state.nextCaseId > 0, "Contatore delle cause penali non valido");
  const currentYear = calendarDate(world.day).year;
  assert(Number.isInteger(state.lastProcessedYear) && state.lastProcessedYear >= -1
    && state.lastProcessedYear <= currentYear, "Ultimo anno giudiziario non valido");
  assert(Number.isInteger(state.lastIncidentYear) && state.lastIncidentYear >= -1
    && state.lastIncidentYear <= currentYear && state.lastIncidentYear <= state.lastProcessedYear,
    "Ultimo anno di reato non valido");
  assert(Array.isArray(state.laws) && Array.isArray(state.cases), "Registri della giustizia penale mancanti");

  const personIds = new Set(world.people.map((person) => person.id));
  const lawCodes = new Set();
  for (const law of state.laws) {
    assert(law.code === "furto_e_restituzione" && !lawCodes.has(law.code)
      && law.active === true && Number.isSafeInteger(law.enactedDay)
      && law.enactedDay >= 0 && law.enactedDay <= world.day,
      "Norma penale non valida nell'insediamento " + settlement.id);
    lawCodes.add(law.code);
    assert(Array.isArray(law.votes) && law.votes.length > 0 && law.votes.every((vote) =>
      personIds.has(vote.personId) && Number.isFinite(vote.support) && vote.support >= 0
      && vote.support <= 1 && typeof vote.inFavor === "boolean"),
    "Votazione penale non valida nell'insediamento " + settlement.id);
  }

  const caseIds = new Set();
  let maximumCaseId = 0;
  for (const justiceCase of state.cases) {
    maximumCaseId = Math.max(maximumCaseId, justiceCase.id);
    assert(Number.isSafeInteger(justiceCase.id) && justiceCase.id > 0 && !caseIds.has(justiceCase.id),
      "Identificativo di causa penale duplicato o non valido");
    caseIds.add(justiceCase.id);
    assert(justiceCase.kind === "furto" && personIds.has(justiceCase.offenderId)
      && personIds.has(justiceCase.victimId) && justiceCase.offenderId !== justiceCase.victimId
      && Number.isFinite(justiceCase.amount) && justiceCase.amount > 0,
    "Causa penale non valida: " + justiceCase.id);
    assert(Number.isSafeInteger(justiceCase.openedDay) && justiceCase.openedDay >= 0
      && justiceCase.openedDay <= world.day, "Data di apertura penale non valida");
    assert(justiceCase.evidence && Array.isArray(justiceCase.evidence.witnessIds)
      && new Set(justiceCase.evidence.witnessIds).size === justiceCase.evidence.witnessIds.length
      && justiceCase.evidence.witnessIds.every((id) => personIds.has(id)
        && id !== justiceCase.offenderId && id !== justiceCase.victimId)
      && Number.isFinite(justiceCase.evidence.strength) && justiceCase.evidence.strength >= 0
      && justiceCase.evidence.strength <= 1, "Prove penali non valide");
    assert(["in_attesa_di_legge", "condannato", "assolto", "estinta"].includes(justiceCase.status),
      "Stato della causa penale non valido");
    if (justiceCase.status === "in_attesa_di_legge") {
      assert(justiceCase.resolvedDay === null && justiceCase.resolution === null,
        "Causa penale pendente con una sentenza già registrata");
    } else {
      assert(Number.isSafeInteger(justiceCase.resolvedDay) && justiceCase.resolvedDay >= justiceCase.openedDay
        && justiceCase.resolvedDay <= world.day && justiceCase.resolution?.lawCode === "furto_e_restituzione"
        && lawCodes.has(justiceCase.resolution.lawCode)
        && Array.isArray(justiceCase.resolution.votes)
        && justiceCase.resolution.votes.every((vote) => personIds.has(vote.personId)
          && Number.isFinite(vote.support) && vote.support >= 0 && vote.support <= 1
          && typeof vote.inFavor === "boolean")
        && Number.isFinite(justiceCase.resolution.restitution) && justiceCase.resolution.restitution >= 0
        && justiceCase.resolution.restitution <= justiceCase.amount,
      "Sentenza penale non valida");
      if (justiceCase.status === "condannato") {
        assert(justiceCase.resolution.conviction === true, "Condanna senza accertamento di responsabilità");
      } else {
        assert(justiceCase.resolution.conviction === false, "Esito non conforme alla sentenza");
      }
    }
  }
  assert(state.nextCaseId > maximumCaseId, "Contatore delle cause penali non valido");
  return true;
}
