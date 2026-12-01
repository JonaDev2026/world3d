const SCHEMA_VERSION = 1;
const DAYS_PER_YEAR = 365;
const MONTH_LENGTHS_COMMON = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const MONTH_LENGTHS_LEAP = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

function assert(condition, message) {
  if (!condition) throw new TypeError(message);
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function isLeapYear(year) {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

function daysBeforeYear(year) {
  return 365 * year + Math.floor((year + 3) / 4) - Math.floor((year + 99) / 100)
    + Math.floor((year + 399) / 400);
}

function calendarDate(dayIndex) {
  let remaining = dayIndex;
  let year = 0;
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
  return { year, month: month + 1, day: remaining + 1, dayOfYear: dayIndex - daysBeforeYear(year), dayIndex };
}

function hashSeed(seed, settlementId) {
  const value = String(seed ?? "world3d") + ":civil-justice:" + settlementId;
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
  return state.laws.find((law) => law.code === "contratti_e_prestiti" && law.active) ?? null;
}

export function ensureCivilJustice(world, settlement) {
  assert(world && settlement?.governance, "Insediamento non valido per la giustizia civile");
  if (!settlement.governance.civilJustice) {
    settlement.governance.civilJustice = {
      schemaVersion: SCHEMA_VERSION,
      rngState: hashSeed(world.seed, settlement.id),
      nextContractId: 1,
      nextDisputeId: 1,
      lastProcessedYear: -1,
      laws: [],
      contracts: [],
      disputes: []
    };
  }
  const state = settlement.governance.civilJustice;
  assert(state.schemaVersion === SCHEMA_VERSION, "Versione dello stato civile non supportata");
  return state;
}

function reviewContractLaw(world, settlement, residents, state) {
  if (activeLaw(state)) return activeLaw(state);
  const byId = new Map(residents.filter((person) => person.alive).map((person) => [person.id, person]));
  const council = settlement.governance.councilMemberIds
    .map((id) => byId.get(id))
    .filter((person) => person?.settlementId === settlement.id);
  if (council.length === 0) return null;
  const votes = council.map((person) => {
    const support = clamp(person.culture.cooperation * 0.6 + person.skills.leadership * 0.4, 0, 1);
    return { personId: person.id, support, inFavor: support >= 0.55 };
  });
  const votesInFavor = votes.filter((vote) => vote.inFavor).length;
  if (votesInFavor < Math.floor(council.length / 2) + 1) return null;
  const law = { code: "contratti_e_prestiti", enactedDay: world.day, active: true, votes };
  state.laws.push(law);
  recordEvent(world, "legge_civile_approvata",
    "Il consiglio ha approvato una norma per la registrazione e l'arbitrato dei prestiti tra abitanti",
    [{ kind: "deliberazione_del_consiglio", votiFavorevoli: votesInFavor, votiTotali: votes.length }],
    [{ kind: "norma_attiva", codice: law.code, maggioranza: true }],
    votes.map((vote) => vote.personId), settlement.id);
  return law;
}

function committedParticipants(state) {
  const ids = new Set();
  for (const contract of state.contracts) {
    if (contract.status === "active" || contract.status === "in_disputa") {
      ids.add(contract.lenderId);
      ids.add(contract.borrowerId);
    }
  }
  return ids;
}

function createLoan(world, settlement, residents, state) {
  if (residents.length < 4) return null;
  const committed = committedParticipants(state);
  const eligible = residents.filter((person) => person.alive && person.settlementId === settlement.id
    && !committed.has(person.id) && Number.isFinite(person.wealth) && person.wealth >= 0);
  const lenders = [...eligible].sort((a, b) => b.wealth - a.wealth || a.id - b.id);
  const borrowers = [...eligible].sort((a, b) => a.wealth - b.wealth || a.id - b.id);
  let pair = null;
  for (const lender of lenders) {
    if (lender.wealth < 3.5) break;
    const lenderConsent = clamp(lender.culture.cooperation * 0.7 + lender.skills.leadership * 0.3, 0, 1);
    if (lenderConsent < 0.55) continue;
    const borrower = borrowers.find((candidate) => {
      if (candidate.id === lender.id || lender.wealth - candidate.wealth < 0.75) return false;
      const borrowerConsent = clamp(candidate.culture.cooperation * 0.4
        + (candidate.culture.curiosity ?? 0.5) * 0.2
        + (1 - candidate.wealth / Math.max(1, lender.wealth)) * 0.4, 0, 1);
      return borrowerConsent >= 0.55;
    });
    if (borrower) {
      const borrowerConsent = clamp(borrower.culture.cooperation * 0.4
        + (borrower.culture.curiosity ?? 0.5) * 0.2
        + (1 - borrower.wealth / Math.max(1, lender.wealth)) * 0.4, 0, 1);
      pair = { lender, borrower, lenderConsent, borrowerConsent };
      break;
    }
  }
  if (!pair) return null;
  const principal = Math.min(1.5, pair.lender.wealth * 0.2);
  if (principal < 0.25) return null;
  const interestRate = 0.03 + random(state) * 0.03;
  pair.lender.wealth -= principal;
  pair.borrower.wealth += principal;
  const contract = {
    id: state.nextContractId++,
    kind: "prestito_personale",
    createdDay: world.day,
    lenderId: pair.lender.id,
    borrowerId: pair.borrower.id,
    consent: { lender: pair.lenderConsent, borrower: pair.borrowerConsent },
    principal,
    outstanding: principal,
    interestRate,
    dueDay: world.day + DAYS_PER_YEAR * 2,
    extensions: 0,
    status: "active",
    disputeId: null,
    payments: []
  };
  state.contracts.push(contract);
  recordEvent(world, "contratto_prestito",
    "Due abitanti hanno registrato un prestito personale con scadenza e interesse concordati",
    [{ kind: "accordo_volontario", creditore: pair.lender.id, debitore: pair.borrower.id,
      consensoCreditore: pair.lenderConsent, consensoDebitore: pair.borrowerConsent },
      { kind: "trasferimento_patrimoniale", importo: principal }],
    [{ kind: "contratto_attivo", contractId: contract.id, scadenza: contract.dueDay,
      interesse: interestRate, capitale: principal }],
    [pair.lender.id, pair.borrower.id], settlement.id);
  return contract;
}

function openDispute(world, settlement, contract, state, borrower, lender) {
  const dispute = {
    id: state.nextDisputeId++,
    contractId: contract.id,
    openedDay: world.day,
    status: "pendente",
    evidence: { signedContract: true, strength: 0.82 },
    resolvedDay: null,
    resolution: null
  };
  state.disputes.push(dispute);
  contract.status = "in_disputa";
  contract.disputeId = dispute.id;
  recordEvent(world, "controversia_civile_aperta",
    "È stata aperta una controversia per il mancato rimborso di un prestito registrato",
    [{ kind: "scadenza_trascorsa", contractId: contract.id, importoDovuto: contract.outstanding * (1 + contract.interestRate) },
      { kind: "contratto_sottoscritto", prova: dispute.evidence.strength }],
    [{ kind: "arbitrato_richiesto", disputeId: dispute.id, creditore: lender.id, debitore: borrower.id }],
    [lender.id, borrower.id], settlement.id);
  return dispute;
}

function resolveDispute(world, settlement, contract, dispute, residentsById) {
  if (dispute.status !== "pendente" || contract.status !== "in_disputa") return false;
  const lender = residentsById.get(contract.lenderId);
  const borrower = residentsById.get(contract.borrowerId);
  const council = settlement.governance.councilMemberIds
    .map((id) => residentsById.get(id))
    .filter((person) => person?.alive && person.settlementId === settlement.id);
  if (!lender?.alive || !borrower?.alive || lender.settlementId !== settlement.id || borrower.settlementId !== settlement.id) {
    const writtenOff = contract.outstanding;
    dispute.status = "estinta";
    dispute.resolvedDay = world.day;
    dispute.resolution = { outcome: "estinzione_per_decesso_o_trasferimento", payment: 0, writtenOff };
    contract.status = "defaulted";
    contract.outstanding = 0;
    contract.disputeId = null;
    recordEvent(world, "controversia_civile_estinta",
      "La controversia sul prestito si è estinta perché una delle parti non è più disponibile nella comunità",
      [{ kind: "parte_non_disponibile", creditore: contract.lenderId, debitore: contract.borrowerId }],
      [{ kind: "credito_estinto", contractId: contract.id, importo: writtenOff }],
      [contract.lenderId, contract.borrowerId], settlement.id);
    return true;
  }
  if (council.length === 0) return false;
  const votes = council.map((person) => {
    const support = clamp(dispute.evidence.strength * 0.55
      + person.skills.leadership * 0.25 + person.culture.cooperation * 0.2, 0, 1);
    return { personId: person.id, support, inFavor: support >= 0.55 };
  });
  const accepted = votes.filter((vote) => vote.inFavor).length >= Math.floor(council.length / 2) + 1;
  const due = contract.outstanding * (1 + contract.interestRate);
  if (!accepted) {
    const writtenOff = contract.outstanding;
    dispute.status = "respinta";
    dispute.resolvedDay = world.day;
    dispute.resolution = { outcome: "prova_non_ritenuta_sufficiente", payment: 0, writtenOff, votes };
    contract.status = "defaulted";
    contract.outstanding = 0;
    contract.disputeId = null;
  } else {
    const hardship = borrower.needs.food >= 70 || borrower.needs.water >= 70 || borrower.health < 35;
    const reserve = hardship ? 0.5 : 0;
    const paymentLimit = hardship ? contract.outstanding : due;
    const payment = Math.min(paymentLimit, Math.max(0, borrower.wealth - reserve));
    borrower.wealth -= payment;
    lender.wealth += payment;
    contract.payments.push({ day: world.day, amount: payment, kind: "arbitrato" });
    const remaining = hardship ? Math.max(0, contract.outstanding - payment) : Math.max(0, due - payment);
    if (remaining > 1e-9 && hardship && contract.extensions < 2) {
      contract.outstanding = remaining;
      contract.dueDay = world.day + DAYS_PER_YEAR;
      contract.extensions += 1;
      contract.status = "active";
      contract.disputeId = null;
      dispute.status = "ristrutturata";
      dispute.resolvedDay = world.day;
      dispute.resolution = { outcome: "ristrutturazione_per_difficolta", payment,
        writtenOff: 0, remaining: contract.outstanding, newDueDay: contract.dueDay, votes };
    } else {
      const writtenOff = remaining;
      contract.outstanding = 0;
      contract.status = writtenOff <= 1e-9 ? "settled" : "defaulted";
      contract.disputeId = null;
      dispute.status = "decisa";
      dispute.resolvedDay = world.day;
      dispute.resolution = { outcome: writtenOff <= 1e-9 ? "rimborso_completo" : "rimborso_parziale_e_stralcio",
        payment, writtenOff, votes };
    }
  }
  recordEvent(world, "sentenza_civile",
    dispute.status === "ristrutturata"
      ? "L'arbitrato ha ristrutturato il prestito per difficoltà economiche documentate"
      : dispute.status === "respinta"
        ? "L'arbitrato ha respinto la controversia per insufficienza delle prove"
        : "L'arbitrato ha definito la controversia e disposto il rimborso sostenibile o lo stralcio",
    [{ kind: "contratto_verificato", contractId: contract.id, prova: dispute.evidence.strength },
      { kind: "votazione_del_consiglio", votiFavorevoli: votes.filter((vote) => vote.inFavor).length, votiTotali: votes.length }],
    [{ kind: "esito_civile", stato: dispute.status, pagamento: dispute.resolution.payment,
      stralcio: dispute.resolution.writtenOff, nuovaScadenza: dispute.resolution.newDueDay ?? null }],
    [contract.lenderId, contract.borrowerId, ...votes.map((vote) => vote.personId)], settlement.id);
  return true;
}

function processMaturedContracts(world, settlement, state, residents) {
  const byId = new Map(residents.map((person) => [person.id, person]));
  for (const contract of state.contracts) {
    if (contract.status !== "active" || contract.dueDay > world.day) continue;
    const lender = byId.get(contract.lenderId);
    const borrower = byId.get(contract.borrowerId);
    if (!lender?.alive || !borrower?.alive || lender.settlementId !== settlement.id || borrower.settlementId !== settlement.id) {
      contract.status = "defaulted";
      contract.outstanding = 0;
      recordEvent(world, "credito_civile_estinto",
        "Un credito è stato chiuso senza rimborso perché una delle parti non è più disponibile nella comunità",
        [{ kind: "parte_non_disponibile", contractId: contract.id }],
        [{ kind: "credito_estinto", contractId: contract.id }],
        [contract.lenderId, contract.borrowerId], settlement.id);
      continue;
    }
    const due = contract.outstanding * (1 + contract.interestRate);
    if (borrower.wealth >= due && borrower.needs.food < 80 && borrower.needs.water < 80) {
      borrower.wealth -= due;
      lender.wealth += due;
      contract.payments.push({ day: world.day, amount: due, kind: "rimborso" });
      contract.outstanding = 0;
      contract.status = "settled";
      recordEvent(world, "prestito_rimborsato",
        "Un prestito personale è stato rimborsato alla scadenza senza controversia",
        [{ kind: "scadenza_contrattuale", contractId: contract.id, importo: due }],
        [{ kind: "pagamento_trasferito", creditore: lender.id, debitore: borrower.id, importo: due }],
        [lender.id, borrower.id], settlement.id);
    } else {
      openDispute(world, settlement, contract, state, borrower, lender);
    }
  }
}

export function advanceCivilJustice(world, settlement, residents) {
  const state = ensureCivilJustice(world, settlement);
  const date = calendarDate(world.day);
  if (date.year === 0 || date.dayOfYear !== 0 || state.lastProcessedYear === date.year) return state;
  state.lastProcessedYear = date.year;
  reviewContractLaw(world, settlement, residents, state);
  const residentsById = new Map(world.people.map((person) => [person.id, person]));
  for (const dispute of state.disputes) {
    if (dispute.status !== "pendente") continue;
    const contract = state.contracts.find((item) => item.id === dispute.contractId);
    if (contract) resolveDispute(world, settlement, contract, dispute, residentsById);
  }
  processMaturedContracts(world, settlement, state, residents);
  if (activeLaw(state)) createLoan(world, settlement, residents, state);
  return state;
}

export function pendingCivilJusticeParticipants(settlement) {
  const state = settlement?.governance?.civilJustice;
  if (!state) return [];
  return [...new Set(state.contracts
    .filter((contract) => contract.status === "active" || contract.status === "in_disputa")
    .flatMap((contract) => [contract.lenderId, contract.borrowerId]))];
}

export function civilJusticeSummary(settlement) {
  const state = settlement?.governance?.civilJustice;
  if (!state) return { activeContracts: 0, pendingDisputes: 0, resolvedDisputes: 0 };
  return {
    activeContracts: state.contracts.filter((contract) => contract.status === "active" || contract.status === "in_disputa").length,
    pendingDisputes: state.disputes.filter((dispute) => dispute.status === "pendente").length,
    resolvedDisputes: state.disputes.filter((dispute) => dispute.status !== "pendente").length
  };
}

export function assertCivilJusticeInvariants(world, settlement) {
  const state = settlement.governance.civilJustice;
  assert(state && state.schemaVersion === SCHEMA_VERSION, "Stato della giustizia civile mancante o non supportato");
  assert(Number.isInteger(state.rngState) && state.rngState > 0 && state.rngState <= 0xffffffff,
    "Generatore casuale civile non valido");
  assert(Number.isSafeInteger(state.nextContractId) && state.nextContractId > 0
    && Number.isSafeInteger(state.nextDisputeId) && state.nextDisputeId > 0,
  "Contatori civili non validi");
  const currentYear = calendarDate(world.day).year;
  assert(Number.isInteger(state.lastProcessedYear) && state.lastProcessedYear >= -1
    && state.lastProcessedYear <= currentYear, "Ultimo anno civile non valido");
  assert(Array.isArray(state.laws) && Array.isArray(state.contracts) && Array.isArray(state.disputes),
    "Registri civili mancanti");
  const peopleById = new Map(world.people.map((person) => [person.id, person]));
  const lawCodes = new Set();
  for (const law of state.laws) {
    assert(law.code === "contratti_e_prestiti" && !lawCodes.has(law.code) && law.active === true
      && Number.isSafeInteger(law.enactedDay) && law.enactedDay >= 0 && law.enactedDay <= world.day,
    "Norma civile non valida");
    lawCodes.add(law.code);
    assert(Array.isArray(law.votes) && law.votes.length > 0 && law.votes.every((vote) =>
      peopleById.has(vote.personId) && Number.isFinite(vote.support) && vote.support >= 0
      && vote.support <= 1 && typeof vote.inFavor === "boolean"), "Votazione civile non valida");
  }
  const contractsById = new Map();
  let maximumContractId = 0;
  for (const contract of state.contracts) {
    maximumContractId = Math.max(maximumContractId, contract.id);
    assert(Number.isSafeInteger(contract.id) && contract.id > 0 && !contractsById.has(contract.id)
      && contract.kind === "prestito_personale" && peopleById.has(contract.lenderId)
      && peopleById.has(contract.borrowerId) && contract.lenderId !== contract.borrowerId
      && contract.consent && Number.isFinite(contract.consent.lender) && contract.consent.lender >= 0.55
      && contract.consent.lender <= 1 && Number.isFinite(contract.consent.borrower)
      && contract.consent.borrower >= 0.55 && contract.consent.borrower <= 1,
    "Contratto civile duplicato o non valido");
    assert(Number.isSafeInteger(contract.createdDay) && contract.createdDay >= 0 && contract.createdDay <= world.day
      && Number.isFinite(contract.principal) && contract.principal > 0
      && Number.isFinite(contract.outstanding) && contract.outstanding >= 0
      && contract.outstanding <= contract.principal + 1e-9
      && Number.isFinite(contract.interestRate) && contract.interestRate >= 0 && contract.interestRate <= 0.1
      && Number.isSafeInteger(contract.dueDay) && contract.dueDay > contract.createdDay
      && Number.isInteger(contract.extensions) && contract.extensions >= 0 && contract.extensions <= 2,
    "Termini contrattuali non validi");
    assert(["active", "in_disputa", "settled", "defaulted"].includes(contract.status)
      && Array.isArray(contract.payments) && contract.payments.every((payment) =>
        Number.isSafeInteger(payment.day) && payment.day >= contract.createdDay && payment.day <= world.day
        && Number.isFinite(payment.amount) && payment.amount >= 0), "Stato o pagamenti contrattuali non validi");
    if (contract.status === "in_disputa") assert(Number.isSafeInteger(contract.disputeId), "Contratto in disputa senza procedimento");
    if (contract.status === "settled" || contract.status === "defaulted") {
      assert(contract.outstanding === 0, "Contratto concluso con capitale residuo");
    } else assert(contract.outstanding > 0, "Contratto attivo senza capitale residuo");
    contractsById.set(contract.id, contract);
  }
  assert(state.nextContractId > maximumContractId, "Contatore dei contratti civili non valido");
  const disputeIds = new Set();
  let maximumDisputeId = 0;
  for (const dispute of state.disputes) {
    maximumDisputeId = Math.max(maximumDisputeId, dispute.id);
    const contract = contractsById.get(dispute.contractId);
    assert(Number.isSafeInteger(dispute.id) && dispute.id > 0 && !disputeIds.has(dispute.id) && contract,
      "Procedimento civile duplicato o senza contratto");
    disputeIds.add(dispute.id);
    assert(Number.isSafeInteger(dispute.openedDay) && dispute.openedDay >= contract.createdDay
      && dispute.openedDay <= world.day && dispute.evidence?.signedContract === true
      && Number.isFinite(dispute.evidence.strength) && dispute.evidence.strength >= 0.5
      && dispute.evidence.strength <= 1, "Prove della controversia civile non valide");
    assert(["pendente", "ristrutturata", "decisa", "respinta", "estinta"].includes(dispute.status),
      "Stato della controversia civile non valido");
    if (dispute.status === "pendente") {
      assert(dispute.resolvedDay === null && dispute.resolution === null
        && contract.status === "in_disputa" && contract.disputeId === dispute.id,
      "Procedimento civile pendente incoerente");
    } else {
      assert(Number.isSafeInteger(dispute.resolvedDay) && dispute.resolvedDay >= dispute.openedDay
        && dispute.resolvedDay <= world.day && dispute.resolution
        && typeof dispute.resolution.outcome === "string"
        && Number.isFinite(dispute.resolution.payment) && dispute.resolution.payment >= 0
        && Number.isFinite(dispute.resolution.writtenOff) && dispute.resolution.writtenOff >= 0,
      "Esito della controversia civile non valido");
      if (dispute.status === "ristrutturata") {
        assert(["active", "in_disputa", "settled", "defaulted"].includes(contract.status)
          && dispute.resolution.outcome === "ristrutturazione_per_difficolta",
        "Storico della ristrutturazione contrattuale non valido");
      }
      if (["decisa", "respinta", "estinta"].includes(dispute.status)) {
        assert(contract.status === "settled" || contract.status === "defaulted", "Contratto definito ancora aperto");
      }
    }
  }
  assert(state.nextDisputeId > maximumDisputeId, "Contatore delle controversie civili non valido");
  for (const contract of state.contracts.filter((item) => item.status === "in_disputa")) {
    assert(state.disputes.some((dispute) => dispute.id === contract.disputeId && dispute.status === "pendente"),
      "Contratto in disputa senza procedimento pendente");
  }
  return true;
}
