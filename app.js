import { DAY_DURATION_MS, accumulateElapsed, calculateCatchUp } from "./simulation/clock.mjs";
import { initializeSolarObservatory } from "./simulation/solar-observatory.mjs";
import { initializeSettlementTerrain, renderSettlementTerrain } from "./simulation/settlement-terrain.mjs";
import { acquireWorldLease, openWorldDatabase, readWorldCheckpoint, releaseWorldLease, renewWorldLease, writeWorldCheckpoint } from "./simulation/browser-store.mjs";

const $ = (id) => document.getElementById(id);
const numberFormat = new Intl.NumberFormat("it-IT", { maximumFractionDigits: 1 });
const resourceLabels = { food: "Cibo", water: "Acqua", wood: "Legname", stone: "Pietra", tools: "Strumenti", treasury: "Fondo" };
const engineCapabilityLabels = [
  ["Calendario dall'Anno 0", "yearZeroCalendar"],
  ["Determinismo del motore", "deterministicRandomness"],
  ["Età, nascite e decessi", "birthAndDeath"],
  ["Relazioni familiari", "reciprocalPartnerships"],
  ["Tutela familiare", "familyGuardianship"],
  ["Bisogni e decisioni individuali", "basicNeedsAndWorkDecisions"],
  ["Produzione e consumo", "resourceProductionAndConsumption"],
  ["Agricoltura", "agriculture"],
  ["Economia e scambi di base", "economyAndTrade"],
  ["Ricerca e tecnologie", "researchAndTechnology"],
  ["Eventi storici con cause e conseguenze", "structuredHistoricalEvents"],
  ["Malattie ed epidemie", "diseaseTransmission"],
  ["Cultura e religioni emergenti", "emergentCultureAndReligion"],
  ["Appartenenza e conversioni religiose", "religiousAffiliationChanges"],
  ["Istituzioni", "institutions"],
  ["Elezioni del consiglio comunitario", "councilElections"],
  ["Leggi e giustizia successoria", "lawsAndJustice"],
  ["Giustizia penale patrimoniale", "criminalJustice"],
  ["Controversie civili", "civilDisputes"],
  ["Insediamenti multipli", "settlements"],
  ["Migrazione familiare", "familyMigration"],
  ["Commercio tra insediamenti", "interSettlementTrade"],
  ["Migrazioni", "migration"],
  ["Diplomazia e guerre", "diplomacyAndWar"],
  ["Scadenza puntuale dei trattati", "diplomaticTreatyExpiry"],
  ["Scambio culturale tra insediamenti", "interSettlementCulturalDiffusion"]
];

let database = null;
let leaseOwner = null;
let leaseTimerId = null;
let leaseHeld = false;
let releaseLeaseAfterSave = false;
let worker = null;
let currentView = null;
let workerReady = false;
let storageState = "Verifica in corso";
let offlineState = "In attesa di una riapertura";
let recoveredDays = 0;
let remainderMs = 0;
let lastClock = 0;
let bootClock = 0;
let pendingElapsedMs = 0;
let saving = false;
let snapshotSequence = 0;
let snapshotContext = null;
let timerId = null;
let saveTimerId = null;
let failed = false;
let activeView = "overview";
let mapScale = 1;
let mapOffsetX = 0;
let mapOffsetY = 0;
let mapPointer = null;

function formatNumber(value) {
  return numberFormat.format(value ?? 0);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

function formatDate(date) {
  return `Anno ${date.year} · ${date.day}/${date.month}`;
}

function setStatus(message, isError = false) {
  $("status-text").textContent = message;
  $("state-dot").style.background = isError ? "var(--danger)" : "var(--accent)";
  $("status-text").parentElement.classList.toggle("error", isError);
}

function showNotice(message, isError = false) {
  const notice = $("notice-panel");
  notice.hidden = !message;
  notice.textContent = message ?? "";
  notice.style.borderColor = isError ? "#e29b9b80" : "#b98d5a80";
  notice.style.background = isError ? "#e29b9b12" : "#b98d5a12";
  notice.style.color = isError ? "var(--danger)" : "var(--warning)";
}

function capabilityStatus(value) {
  if (value === true) return { label: "Operativo", className: "ok" };
  if (value === "basic") return { label: "Base", className: "base" };
  if (value === "partial" || value === "multiple_settlements_basic") return { label: "Parziale", className: "base" };
  if (value === "not_implemented") return { label: "Non implementato", className: "missing" };
  return { label: "Non verificato", className: "" };
}

function renderCapabilities(capabilities) {
  $("capability-list").innerHTML = engineCapabilityLabels.map(([label, key]) => {
    const status = capabilityStatus(capabilities[key]);
    return `<div class="capability-row"><span>${escapeHtml(label)}</span><span class="capability-state ${status.className}">${status.label}</span></div>`;
  }).join("");
  const appRows = [
    ["Web Worker", workerReady ? "Operativo" : "In attesa", workerReady ? "ok" : ""],
    ["Avanzamento autonomo", currentView && currentView.summary.day > 0 ? "Operativo" : "Avviato, prima verifica in corso", currentView && currentView.summary.day > 0 ? "ok" : "base"],
    ["Salvataggio IndexedDB", storageState, storageState === "Operativo" ? "ok" : "base"],
    ["Recupero del tempo offline", offlineState, offlineState === "Verificato in questa sessione" ? "ok" : "base"]
  ];
  $("application-capabilities").innerHTML = appRows.map(([label, status, className]) =>
    `<div class="capability-row"><span>${escapeHtml(label)}</span><span class="capability-state ${className}">${escapeHtml(status)}</span></div>`
  ).join("");
}

function applyMapTransform() {
  const svg = $("world-map");
  if (!svg) return;
  svg.style.transform = `translate(${mapOffsetX}px, ${mapOffsetY}px) scale(${mapScale})`;
}

function setMapZoom(nextScale) {
  mapScale = Math.max(1, Math.min(4, nextScale));
  if (mapScale === 1) { mapOffsetX = 0; mapOffsetY = 0; }
  applyMapTransform();
}

function initializeMapControls() {
  initializeSettlementTerrain();
  const frame = $("map-frame");
  if (!frame || frame.dataset.interactive === "true") return;
  frame.dataset.interactive = "true";
  $("map-zoom-in")?.addEventListener("click", () => setMapZoom(mapScale * 1.25));
  $("map-zoom-out")?.addEventListener("click", () => setMapZoom(mapScale / 1.25));
  $("map-zoom-reset")?.addEventListener("click", () => setMapZoom(1));
  frame.addEventListener("wheel", (event) => {
    event.preventDefault();
    setMapZoom(mapScale * (event.deltaY < 0 ? 1.12 : 1 / 1.12));
  }, { passive: false });
  frame.addEventListener("pointerdown", (event) => {
    if (event.target.closest("button")) return;
    mapPointer = { id: event.pointerId, x: event.clientX, y: event.clientY, originX: mapOffsetX, originY: mapOffsetY };
    frame.classList.add("is-dragging");
    frame.setPointerCapture(event.pointerId);
  });
  frame.addEventListener("pointermove", (event) => {
    if (!mapPointer || mapPointer.id !== event.pointerId) return;
    mapOffsetX = mapPointer.originX + event.clientX - mapPointer.x;
    mapOffsetY = mapPointer.originY + event.clientY - mapPointer.y;
    applyMapTransform();
  });
  const endDrag = (event) => {
    if (!mapPointer || (event && mapPointer.id !== event.pointerId)) return;
    mapPointer = null;
    frame.classList.remove("is-dragging");
  };
  frame.addEventListener("pointerup", endDrag);
  frame.addEventListener("pointercancel", endDrag);
  frame.addEventListener("lostpointercapture", endDrag);
}

function setActiveView(view) {
  const allowed = new Set(["overview", "map", "society", "relations", "history", "model"]);
  activeView = allowed.has(view) ? view : "overview";
  document.querySelectorAll("[data-view-target]").forEach((button) => {
    const selected = button.dataset.viewTarget === activeView;
    button.classList.toggle("is-active", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
  document.querySelectorAll("[data-view-section]").forEach((section) => {
    section.hidden = activeView !== "overview" && section.dataset.viewSection !== activeView;
  });
  $("stats-grid").hidden = activeView !== "overview";
  $("main-grid").dataset.activeView = activeView;
  if (activeView === "map") applyMapTransform();
}

function initializeViewNavigation() {
  document.querySelectorAll("[data-view-target]").forEach((button) => {
    if (button.dataset.viewBound === "true") return;
    button.dataset.viewBound = "true";
    button.addEventListener("click", () => setActiveView(button.dataset.viewTarget));
  });
  setActiveView(activeView);
}

function renderMap(view) {
  const svg = $("world-map");
  svg.classList.add("world-map");
  svg.replaceChildren();
  const namespace = "http://www.w3.org/2000/svg";
  const byId = new Map(view.settlements.map((settlement) => [settlement.id, settlement]));
  for (const route of view.tradeRoutes.filter((item) => item.status === "active")) {
    const [firstId, secondId] = route.settlementIds;
    const first = byId.get(firstId), second = byId.get(secondId);
    if (!first || !second) continue;
    const line = document.createElementNS(namespace, "line");
    line.setAttribute("x1", first.x); line.setAttribute("y1", first.y);
    line.setAttribute("x2", second.x); line.setAttribute("y2", second.y);
    line.setAttribute("class", "map-link");
    svg.append(line);
  }
  for (const war of view.diplomacy.wars) {
    const first = byId.get(war.aggressorId), second = byId.get(war.defenderId);
    if (!first || !second) continue;
    const line = document.createElementNS(namespace, "line");
    line.setAttribute("x1", first.x); line.setAttribute("y1", first.y);
    line.setAttribute("x2", second.x); line.setAttribute("y2", second.y);
    line.setAttribute("class", "map-conflict");
    svg.append(line);
  }
  for (const settlement of view.settlements) {
    const group = document.createElementNS(namespace, "g");
    const controller = settlement.controlledBySettlementId === null
      ? null : byId.get(settlement.controlledBySettlementId);
    const point = document.createElementNS(namespace, "circle");
    point.setAttribute("cx", settlement.x); point.setAttribute("cy", settlement.y);
    point.setAttribute("r", Math.min(4, 1.8 + Math.sqrt(settlement.population.population) / 5));
    point.setAttribute("class", controller ? "map-point occupied" : "map-point");
    const title = document.createElementNS(namespace, "title");
    title.textContent = controller
      ? settlement.name + ": " + settlement.population.population + " abitanti · sotto il controllo di " + controller.name
      : settlement.name + ": " + settlement.population.population + " abitanti";
    point.append(title);
    const label = document.createElementNS(namespace, "text");
    label.setAttribute("x", settlement.x + 2.4); label.setAttribute("y", settlement.y - 2.2);
    label.setAttribute("class", "map-point-label");
    label.textContent = settlement.name;
    group.append(point, label);
    svg.append(group);
  }
  $("map-count").textContent = String(view.settlements.length);
  applyMapTransform();
  renderSettlementTerrain(view);
}
function renderSettlements(view) {
  const root = $("settlement-list");
  if (!view.settlements.length) {
    root.innerHTML = '<p class="muted">Non sono presenti insediamenti con dati disponibili.</p>';
    return;
  }
  root.innerHTML = view.settlements.map((settlement) => {
    const resources = Object.entries(settlement.resources).map(([key, value]) => `
      <div class="resource-item"><span>${escapeHtml(resourceLabels[key] ?? key)}</span><strong>${formatNumber(value)}</strong></div>
    `).join("");
    const details = `${formatNumber(settlement.population.population)} abitanti · ${formatNumber(settlement.population.adults)} adulti · ${formatNumber(settlement.population.minors)} minori`;
    const technologies = settlement.technologies.length ? settlement.technologies.map(escapeHtml).join(", ") : "nessuna tecnologia sbloccata";
    const council = settlement.politics?.councilMemberNames?.length
      ? settlement.politics.councilMemberNames.map(escapeHtml).join(", ") : "nessun consigliere eletto";
    const electionInfo = settlement.politics
      ? '<p class="settlement-meta">Consiglio: ' + council + ' · elezioni: ' + formatNumber(settlement.politics.electionCount)
        + ' · prossimo voto: ' + formatDate(settlement.politics.nextElectionDate)
        + (settlement.politics.lastTurnout === null ? "" : ' · affluenza precedente ' + formatNumber(settlement.politics.lastTurnout * 100) + '%')
        + '</p>' : "";
    const controller = settlement.controlledBySettlementId === null ? null
      : view.settlements.find((candidate) => candidate.id === settlement.controlledBySettlementId);
    const sovereignty = controller
      ? `<p class="settlement-meta">Sotto il controllo politico di ${escapeHtml(controller.name)}</p>` : "";
    return `<article class="settlement-card">
      <div class="settlement-title"><span>${escapeHtml(settlement.name)}</span><span>${formatNumber(settlement.population.infected)} infetti</span></div>
      <p class="settlement-meta">${details} · Campi ${formatNumber(settlement.fields)} · Conoscenza ${formatNumber(settlement.knowledge)}</p>
      ${sovereignty}
      ${electionInfo}
      <div class="resource-grid">${resources}</div>
      <p class="settlement-meta" style="margin:10px 0 0">Tecnologie: ${technologies}</p>
    </article>`;
  }).join("");
}
function renderHistory(view) {
  const events = [...view.events].reverse();
  $("history-count").textContent = String(view.summary.events);
  if (!events.length) {
    $("history-list").innerHTML = '<li class="muted">Nessun evento storico registrato.</li>';
    return;
  }
  $("history-list").innerHTML = events.map((event) => `
    <li>
      <span class="event-date">${formatDate(event.date)}</span>
      <p class="event-summary">${escapeHtml(event.summary)}</p>
      <span class="event-type">${escapeHtml(event.type)} · ${event.causes.length} cause · ${event.effects.length} conseguenze</span>
    </li>
  `).join("");
}


function renderDiplomacy(view) {
  const diplomacy = view.diplomacy ?? { relations: [], treaties: [], wars: [], territorialControl: [] };
  const root = $("diplomacy-list");
  $("diplomacy-count").textContent = String(diplomacy.relations.length);
  const statusLabels = { neutral: "Neutrale", friendly: "Cordiale", hostile: "Ostilità", allied: "Alleanza", war: "In guerra" };
  const treatyLabels = {
    non_aggressione: "Non aggressione",
    cooperazione_commerciale: "Cooperazione commerciale",
    alleanza_difensiva: "Alleanza difensiva",
    pace: "Pace"
  };
  const cards = [];
  for (const war of diplomacy.wars) {
    cards.push(`<article class="diplomacy-card conflict">
      <div class="diplomacy-title"><strong>${escapeHtml(war.aggressorName)} → ${escapeHtml(war.defenderName)}</strong><span>Conflitto attivo</span></div>
      <p class="diplomacy-meta">${formatNumber(war.battles)} battaglie · avanzamento ${war.attackerProgress}–${war.defenderProgress}</p>
    </article>`);
  }
  for (const relation of diplomacy.relations) {
    const names = (relation.names ?? relation.settlementIds.map((id) => "Insediamento " + id)).map(escapeHtml);
    cards.push(`<article class="diplomacy-card">
      <div class="diplomacy-title"><strong>${names[0]} ↔ ${names[1]}</strong><span>${statusLabels[relation.status] ?? "Non classificata"}</span></div>
      <p class="diplomacy-meta">Relazione ${formatNumber(relation.score)} · fiducia ${formatNumber(relation.trust * 100)}% · rimostranze ${formatNumber(relation.grievances)}</p>
    </article>`);
  }
  for (const treaty of diplomacy.treaties) {
    const names = (treaty.names ?? treaty.settlementIds.map((id) => "Insediamento " + id)).map(escapeHtml);
    cards.push(`<article class="diplomacy-card treaty">
      <div class="diplomacy-title"><strong>${names[0]} ↔ ${names[1]}</strong><span>${treatyLabels[treaty.kind] ?? escapeHtml(treaty.kind)}</span></div>
      <p class="diplomacy-meta">Trattato in vigore · scadenza giorno ${formatNumber(treaty.expiresDay)}</p>
    </article>`);
  }
  for (const control of diplomacy.territorialControl) {
    cards.push(`<article class="diplomacy-card occupation">
      <div class="diplomacy-title"><strong>${escapeHtml(control.settlementName)}</strong><span>Territorio occupato</span></div>
      <p class="diplomacy-meta">Amministrato da ${escapeHtml(control.controllerName)} · dal giorno ${formatNumber(control.sinceDay)}</p>
    </article>`);
  }
  root.innerHTML = cards.length ? cards.join("") : '<p class="muted">Non sono ancora emerse relazioni diplomatiche tra insediamenti.</p>';
}

function render(view) {
  currentView = view;
  const summary = view.summary;
  $("world-date").textContent = `Anno ${summary.date.year}`;
  $("world-day").textContent = `${summary.date.day}/${summary.date.month} · giorno assoluto ${formatNumber(summary.day)}`;
  $("stat-population").textContent = formatNumber(summary.population);
  $("stat-deaths").textContent = `${formatNumber(summary.deaths)} decessi registrati`;
  $("stat-settlements").textContent = formatNumber(summary.settlements);
  $("stat-migrations").textContent = `${formatNumber(summary.migrations)} migrazioni registrate`;
  $("stat-infected").textContent = formatNumber(summary.infected);
  $("stat-outbreaks").textContent = `${formatNumber(view.settlements.reduce((sum, item) => sum + item.activeOutbreaks.length, 0))} focolai attivi`;
  $("stat-technologies").textContent = formatNumber(summary.technologies);
  $("stat-knowledge").textContent = `${formatNumber(summary.religions)} tradizioni religiose`;
  $("stat-events").textContent = formatNumber(summary.events);
  $("stat-justice").textContent = `${formatNumber(summary.pendingJusticeCases)} cause successorie pendenti`;
  $("stat-criminal").textContent = formatNumber(summary.criminalCasesResolved);
  $("stat-criminal-status").textContent = `${formatNumber(summary.criminalCasesPending)} procedimenti pendenti`;
  $("stat-civil").textContent = formatNumber(summary.civilDisputesResolved);
  $("stat-civil-status").textContent = `${formatNumber(summary.civilDisputesPending)} controversie pendenti · ${formatNumber(summary.civilContractsActive)} contratti attivi`;
  $("stat-trade").textContent = formatNumber(summary.tradeExchanges);
  $("stat-routes").textContent = `${formatNumber(summary.tradeRoutes)} rotte attive`;
  $("stat-diplomacy").textContent = formatNumber(summary.diplomaticRelations);
  $("stat-wars").textContent = `${formatNumber(summary.activeWars)} conflitti attivi · ${formatNumber(summary.occupiedSettlements)} territori occupati`;
  renderMap(view);
  renderSettlements(view);
  renderHistory(view);
  renderDiplomacy(view);
  renderCapabilities(view.capabilities);
}
function consumeElapsed(elapsedMs) {
  const result = accumulateElapsed(remainderMs, elapsedMs, DAY_DURATION_MS);
  remainderMs = result.remainderMs;
  if (result.days > 0 && workerReady && worker) {
    worker.postMessage({ type: "advance", days: result.days, requestId: ++snapshotSequence });
  }
}

function updateClock() {
  if (!workerReady || failed) return;
  const now = performance.now();
  const elapsed = Math.max(0, now - lastClock);
  lastClock = now;
  if (saving) pendingElapsedMs += elapsed;
  else consumeElapsed(elapsed);
}

function persistCheckpoint() {
  if (!workerReady || !worker || !database || !leaseHeld || saving || failed) return;
  updateClock();
  saving = true;
  const requestId = ++snapshotSequence;
  snapshotContext = {
    requestId,
    anchorAt: Date.now() - remainderMs,
    rateMsPerDay: DAY_DURATION_MS
  };
  worker.postMessage({ type: "snapshot", requestId });
}

async function finishSave(message) {
  const context = snapshotContext;
  if (!context || message.requestId !== context.requestId) return;
  try {
    await writeWorldCheckpoint(database, {
      serialized: message.serialized,
      anchorAt: context.anchorAt,
      rateMsPerDay: context.rateMsPerDay
    }, leaseOwner);
    storageState = "Operativo";
    $("save-status").textContent = `Salvataggio locale verificato · ${new Date().toLocaleTimeString("it-IT")}`;
    showNotice("");
  } catch (error) {
    storageState = "Errore di salvataggio";
    showNotice(`Il mondo è attivo in memoria, ma il salvataggio su IndexedDB non è riuscito: ${error.message}`, true);
  } finally {
    saving = false;
    snapshotContext = null;
    const pending = pendingElapsedMs;
    pendingElapsedMs = 0;
    if (releaseLeaseAfterSave) {
      releaseLeaseAfterSave = false;
      if (database && leaseOwner && leaseHeld) {
        leaseHeld = false;
        void releaseWorldLease(database, leaseOwner).catch(() => {});
      }
    } else if (pending > 0) consumeElapsed(pending);
    renderCapabilities(currentView?.capabilities ?? {});
  }
}

function stopWithError(message) {
  failed = true;
  workerReady = false;
  if (timerId !== null) clearInterval(timerId);
  if (saveTimerId !== null) clearInterval(saveTimerId);
  if (leaseTimerId !== null) clearInterval(leaseTimerId);
  if (worker) worker.terminate();
  if (database && leaseOwner && leaseHeld) {
    if (saving) releaseLeaseAfterSave = true;
    else {
      leaseHeld = false;
      void releaseWorldLease(database, leaseOwner).catch(() => {});
    }
  }
  setStatus("Simulazione arrestata", true);
  showNotice(message, true);
  renderCapabilities(currentView?.capabilities ?? {});
}

function startWorker(message) {
  if (worker) worker.terminate();
  worker = new Worker(new URL("./simulation/worker.mjs", import.meta.url), { type: "module" });
  worker.onmessage = async (event) => {
    const data = event.data;
    if (data.type === "progress") {
      const phase = data.phase === "recupero" ? "Recupero del tempo trascorso" : "Avanzamento del mondo";
      setStatus(`${phase}: ${formatNumber(data.completed)} / ${formatNumber(data.total)} giorni`);
      return;
    }
    if (data.type === "ready") {
      workerReady = true;
      recoveredDays = data.recoveredDays;
      if (recoveredDays > 0) offlineState = "Verificato in questa sessione";
      render(data.view);
      $("setup-panel").hidden = true;
      initializeViewNavigation();
      initializeMapControls();
      $("simulation-panel").hidden = false;
      setStatus("Simulazione attiva");
      const startupElapsed = Math.max(0, performance.now() - bootClock);
      lastClock = performance.now();
      if (startupElapsed > 0) consumeElapsed(startupElapsed);
      timerId = setInterval(updateClock, 250);
      saveTimerId = setInterval(persistCheckpoint, 15_000);
      if (database) persistCheckpoint();
      else {
        storageState = "Non disponibile";
        $("save-status").textContent = "Solo memoria: IndexedDB non disponibile";
        showNotice("Il motore è avviato, ma questo browser non espone IndexedDB: la simulazione non è persistente e il recupero offline non è disponibile.", true);
        renderCapabilities(data.view.capabilities);
      }
      return;
    }
    if (data.type === "advanced") {
      render(data.view);
      setStatus("Simulazione attiva");
      return;
    }
    if (data.type === "snapshot") {
      await finishSave(data);
      return;
    }
    if (data.type === "error") {
      stopWithError(`Errore del motore: ${data.message}`);
    }
  };
  worker.onerror = (event) => stopWithError(`Il Web Worker si è arrestato: ${event.message || "errore sconosciuto"}`);
  bootClock = performance.now();
  lastClock = bootClock;
  worker.postMessage(message);
}

async function initialize() {
  try {
    database = await openWorldDatabase();
    storageState = "Disponibile, prima scrittura in attesa";
    leaseOwner = globalThis.crypto?.randomUUID?.() ?? `tab-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    leaseHeld = await acquireWorldLease(database, leaseOwner);
    if (!leaseHeld) {
      storageState = "Mondo già aperto in un'altra scheda";
      $("setup-panel").hidden = true;
      $("simulation-panel").hidden = true;
      setStatus("Mondo già in uso", true);
      showNotice("La simulazione è già aperta in un'altra scheda di questo browser. Chiudi l'altra scheda prima di continuare: due motori simultanei potrebbero sovrascrivere i rispettivi checkpoint.", true);
      renderCapabilities({});
      return;
    }
    leaseTimerId = setInterval(async () => {
      try {
        const renewed = await renewWorldLease(database, leaseOwner);
        if (!renewed) stopWithError("Il blocco esclusivo del mondo è stato perso. La simulazione è stata arrestata per proteggere il checkpoint.");
      } catch (error) {
        stopWithError(`Non è stato possibile rinnovare il blocco del mondo: ${error.message}`);
      }
    }, 10_000);
  } catch (error) {
    if (database && leaseOwner && leaseHeld) {
      leaseHeld = false;
      void releaseWorldLease(database, leaseOwner).catch(() => {});
    }
    database = null;
    storageState = "Non disponibile";
    showNotice(`IndexedDB non è disponibile: ${error.message}. È possibile avviare il motore, ma i dati resteranno soltanto in memoria.`, true);
  }

  if (!database) {
    $("setup-panel").hidden = false;
    setStatus("Persistenza non disponibile", true);
    renderCapabilities({});
    return;
  }

  try {
    const checkpoint = await readWorldCheckpoint(database);
    if (checkpoint) {
      const timing = calculateCatchUp(checkpoint.anchorAt, Date.now(), checkpoint.rateMsPerDay);
      remainderMs = timing.remainderMs;
      setStatus(timing.days > 0 ? `Recupero di ${formatNumber(timing.days)} giorni` : "Ripristino del checkpoint");
      $("simulation-panel").hidden = false;
      startWorker({ type: "init", snapshot: checkpoint.serialized, elapsedDays: timing.days });
    } else {
      $("setup-panel").hidden = false;
      setStatus("In attesa delle condizioni iniziali");
      renderCapabilities({});
    }
  } catch (error) {
    $("setup-panel").hidden = true;
    stopWithError(`Il checkpoint esistente non può essere recuperato. Non è stato sovrascritto: ${error.message}`);
  }
}


/* Maintenance tools: destructive operations are explicit and lease-protected. */
function maintenanceFeedback(message, isError = false) {
  const output = $("maintenance-feedback");
  if (!output) return;
  output.textContent = message;
  output.classList.toggle("is-error", isError);
}
function refreshApplication() {
  const url = new URL(window.location.href);
  url.searchParams.set("world3d-refresh", String(Date.now()));
  window.location.replace(url.toString());
}
async function clearTemporarySiteCache() {
  let cacheCount = 0;
  let workerCount = 0;
  if ("caches" in globalThis) {
    const keys = await caches.keys();
    const owned = keys.filter((key) => /world3d/i.test(key));
    const results = await Promise.all(owned.map((key) => caches.delete(key)));
    cacheCount = results.filter(Boolean).length;
  }
  if (navigator.serviceWorker?.getRegistrations) {
    const registrations = await navigator.serviceWorker.getRegistrations();
    const pageUrl = new URL(location.href);
    const sitePath = pageUrl.pathname.endsWith("/") ? pageUrl.pathname : pageUrl.pathname.slice(0, pageUrl.pathname.lastIndexOf("/") + 1);
    const owned = registrations.filter((registration) => {
      const scope = new URL(registration.scope);
      return scope.origin === location.origin && scope.pathname.startsWith(sitePath);
    });
    const results = await Promise.all(owned.map((registration) => registration.unregister()));
    workerCount = results.filter(Boolean).length;
  }
  return { cacheCount, workerCount };
}
function resetInterfaceState() {
  mapScale = 1; mapOffsetX = 0; mapOffsetY = 0; mapPointer = null;
  applyMapTransform();
  setActiveView("overview");
  refreshApplication();
}
async function resetCivilizationDatabase() {
  if (!globalThis.indexedDB) throw new Error("IndexedDB non è disponibile.");
  if (!database || !leaseHeld || !leaseOwner) throw new Error("Reset non consentito: questa scheda non possiede il blocco esclusivo. Chiudi le altre schede e riprova.");
  if (saving || snapshotContext) throw new Error("È in corso un salvataggio. Attendi qualche secondo e riprova.");
  const confirmed = window.confirm("RESET SIMULAZIONE DI CIVILTÀ\n\nVerrà eliminato il checkpoint locale world3d-civilization di questo browser. Non sarà possibile recuperarlo. I dati astronomici, il codice e i dati pubblicati non verranno toccati.\n\nContinuare?");
  if (!confirmed) return;
  for (const id of [timerId, saveTimerId, leaseTimerId]) if (id !== null) clearInterval(id);
  if (worker) worker.terminate();
  worker = null; workerReady = false;
  const released = await releaseWorldLease(database, leaseOwner);
  if (!released) throw new Error("Il blocco esclusivo non è più valido. Nessun dato è stato eliminato.");
  leaseHeld = false;
  database.close(); database = null;
  await new Promise((resolve, reject) => {
    const request = indexedDB.deleteDatabase("world3d-civilization");
    request.onsuccess = resolve;
    request.onerror = () => reject(request.error ?? new Error("Eliminazione del database non riuscita."));
    request.onblocked = () => reject(new Error("Un'altra scheda sta usando il database. Chiudila e riprova; i dati non sono stati eliminati."));
  });
  maintenanceFeedback("Checkpoint locale eliminato. Ricaricamento per creare una nuova simulazione.");
  window.setTimeout(refreshApplication, 300);
}
function initializeMaintenanceControls() {
  $("maintenance-refresh")?.addEventListener("click", refreshApplication);
  $("maintenance-cache")?.addEventListener("click", async (event) => {
    const button = event.currentTarget; button.disabled = true;
    try {
      const result = await clearTemporarySiteCache();
      maintenanceFeedback(`Cache rimosse: ${result.cacheCount}; service worker rimossi: ${result.workerCount}. IndexedDB e dati scientifici conservati.`);
    } catch (error) { maintenanceFeedback(`Pulizia non completata: ${error.message}`, true); }
    finally { button.disabled = false; }
  });
  $("maintenance-ui-reset")?.addEventListener("click", resetInterfaceState);
  $("maintenance-world-reset")?.addEventListener("click", async (event) => {
    const button = event.currentTarget; button.disabled = true;
    try { await resetCivilizationDatabase(); }
    catch (error) { maintenanceFeedback(error.message, true); }
    finally { button.disabled = false; }
  });
}

initializeViewNavigation();
initializeMapControls();
initializeSolarObservatory();
initializeMaintenanceControls();

$("setup-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const seed = $("seed-input").value.trim();
  const population = Number($("population-input").value);
  if (!seed || seed.length > 80 || !Number.isInteger(population) || population < 4 || population > 5000) {
    showNotice("Inserisci un seme e una popolazione compresa tra 4 e 5000.", true);
    return;
  }
  showNotice("");
  startWorker({ type: "init", seed, population, elapsedDays: 0 });
});

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") persistCheckpoint();
  else updateClock();
});
window.addEventListener("pagehide", () => {
  if (timerId !== null) clearInterval(timerId);
  if (saveTimerId !== null) clearInterval(saveTimerId);
  if (leaseTimerId !== null) clearInterval(leaseTimerId);
  releaseLeaseAfterSave = true;
  if (workerReady && database && leaseHeld) persistCheckpoint();
  else if (database && leaseOwner && leaseHeld) {
    leaseHeld = false;
    void releaseWorldLease(database, leaseOwner).catch(() => {});
  }
});

void initialize();
