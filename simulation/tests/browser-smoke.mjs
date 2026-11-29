import { createWorld, advanceDays, calendarDate, serializeWorld } from "../engine.mjs";
import { advanceGeopolitics, assertGeopoliticsInvariants, ensureGeopolitics } from "../geopolitics.mjs";

function advanceExpected(world, days) {
  ensureGeopolitics(world);
  let completed = 0;
  while (completed < days) {
    advanceGeopolitics(world);
    const date = calendarDate(world.day);
    const daysInYear = date.year % 4 === 0 && (date.year % 100 !== 0 || date.year % 400 === 0) ? 366 : 365;
    const chunk = Math.min(30, days - completed, daysInYear - date.dayOfYear);
    advanceDays(world, chunk);
    completed += chunk;
    assertGeopoliticsInvariants(world);
  }
}
import { acquireWorldLease, openWorldDatabase, readWorldCheckpoint, releaseWorldLease, renewWorldLease, writeWorldCheckpoint } from "../browser-store.mjs";
import { DAY_DURATION_MS, calculateCatchUp } from "../clock.mjs";

const output = document.getElementById("result");
const setResult = (value, success) => {
  output.textContent = value;
  document.documentElement.dataset.result = success ? "pass" : "fail";
};

function waitFor(worker, expectedType, send) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error(`Timeout in attesa di ${expectedType}`)), 10_000);
    const listener = (event) => {
      if (event.data.type === "error") {
        clearTimeout(timeout);
        worker.removeEventListener("message", listener);
        reject(new Error(event.data.message));
      }
      if (event.data.type === expectedType) {
        clearTimeout(timeout);
        worker.removeEventListener("message", listener);
        resolve(event.data);
      }
    };
    worker.addEventListener("message", listener);
    send();
  });
}

function deleteDatabase(name) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.deleteDatabase(name);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error("Eliminazione database di prova bloccata"));
  });
}

async function run() {
  const databaseName = "world3d-civilization-smoke";
  let firstWorker, secondWorker, database;
  try {
    database = await openWorldDatabase(indexedDB, databaseName);
    if (!await acquireWorldLease(database, "smoke-a", 1000)) throw new Error("Il primo blocco esclusivo non è stato acquisito");
    if (await acquireWorldLease(database, "smoke-b", 1001)) throw new Error("Due proprietari hanno acquisito contemporaneamente il blocco");
    if (!await renewWorldLease(database, "smoke-a", 2000)) throw new Error("Il rinnovo del blocco è fallito");
    if (!await releaseWorldLease(database, "smoke-a")) throw new Error("Il rilascio del blocco è fallito");
    if (!await acquireWorldLease(database, "smoke-b", 3000)) throw new Error("Il blocco non è stato riacquisito dopo il rilascio");
    await releaseWorldLease(database, "smoke-b");
    const first = createWorld({ seed: "browser-smoke", population: 12 });
    firstWorker = new Worker(new URL("../worker.mjs", import.meta.url), { type: "module" });
    await waitFor(firstWorker, "ready", () => firstWorker.postMessage({ type: "init", seed: "browser-smoke", population: 12 }));
    await waitFor(firstWorker, "advanced", () => firstWorker.postMessage({ type: "advance", days: 5, requestId: 1 }));
    const snapshotMessage = await waitFor(firstWorker, "snapshot", () => firstWorker.postMessage({ type: "snapshot", requestId: 2 }));
    advanceExpected(first, 5);
    if (snapshotMessage.serialized !== serializeWorld(first)) throw new Error("Il Worker non coincide con il motore deterministico atteso");

    const anchorAt = Date.now() - DAY_DURATION_MS * 2;
    await writeWorldCheckpoint(database, { serialized: snapshotMessage.serialized, anchorAt, rateMsPerDay: DAY_DURATION_MS });
    const stored = await readWorldCheckpoint(database);
    if (!stored || stored.serialized !== snapshotMessage.serialized) throw new Error("Round-trip IndexedDB non riuscito");
    const catchUp = calculateCatchUp(stored.anchorAt, stored.anchorAt + DAY_DURATION_MS * 2, stored.rateMsPerDay);
    if (catchUp.days !== 2) throw new Error(`Recupero temporale inatteso: ${catchUp.days} giorni`);

    secondWorker = new Worker(new URL("../worker.mjs", import.meta.url), { type: "module" });
    const restored = await waitFor(secondWorker, "ready", () => secondWorker.postMessage({
      type: "init", snapshot: stored.serialized, elapsedDays: catchUp.days
    }));
    advanceExpected(first, 2);
    if (restored.view.summary.day !== first.day) throw new Error("Il recupero offline non ha ripristinato il giorno atteso");
    const restoredSnapshot = await waitFor(secondWorker, "snapshot", () => secondWorker.postMessage({ type: "snapshot", requestId: 3 }));
    if (restoredSnapshot.serialized !== serializeWorld(first)) throw new Error("La continuazione dopo il recupero non è deterministica");

    setResult("PASS — Web Worker, IndexedDB, checkpoint JSON e recupero offline deterministico verificati.", true);
  } catch (error) {
    setResult(`FAIL — ${error.message}`, false);
  } finally {
    firstWorker?.terminate();
    secondWorker?.terminate();
    database?.close();
    try { await deleteDatabase("world3d-civilization-smoke"); } catch { /* Il risultato del test resta valido anche se il browser blocca la pulizia. */ }
  }
}

void run();
