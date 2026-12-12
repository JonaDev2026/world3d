const DATABASE_NAME = "world3d-civilization";
const DATABASE_VERSION = 1;
const STORE_NAME = "checkpoints";
const LEASE_STORE_NAME = "leases";
const CHECKPOINT_ID = "main";
const LEASE_ID = "main";

export function openWorldDatabase(factory = globalThis.indexedDB, databaseName = DATABASE_NAME) {
  if (!factory) return Promise.reject(new Error("IndexedDB non è disponibile in questo browser"));
  return new Promise((resolve, reject) => {
    const request = factory.open(databaseName, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) database.createObjectStore(STORE_NAME, { keyPath: "id" });
      if (!database.objectStoreNames.contains(LEASE_STORE_NAME)) database.createObjectStore(LEASE_STORE_NAME, { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Apertura IndexedDB non riuscita"));
    request.onblocked = () => reject(new Error("Apertura IndexedDB bloccata da un'altra scheda"));
  });
}

export function readWorldCheckpoint(database) {
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readonly");
    let result = null;
    const request = transaction.objectStore(STORE_NAME).get(CHECKPOINT_ID);
    request.onsuccess = () => { result = request.result ?? null; };
    request.onerror = () => reject(request.error ?? new Error("Lettura del checkpoint non riuscita"));
    transaction.oncomplete = () => resolve(result);
    transaction.onerror = () => reject(transaction.error ?? new Error("Transazione di lettura non riuscita"));
    transaction.onabort = () => reject(transaction.error ?? new Error("Transazione di lettura annullata"));
  });
}

export function acquireWorldLease(database, owner, now = Date.now(), leaseMs = 30_000) {
  if (typeof owner !== "string" || !owner || !Number.isFinite(now) || now < 0 || !Number.isFinite(leaseMs) || leaseMs <= 0 || !Number.isFinite(now + leaseMs)) {
    return Promise.reject(new TypeError("Proprietario o durata del blocco non validi"));
  }
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(LEASE_STORE_NAME, "readwrite");
    const store = transaction.objectStore(LEASE_STORE_NAME);
    const request = store.get(LEASE_ID);
    let acquired = false;
    request.onsuccess = () => {
      const current = request.result;
      if (current && current.owner !== owner && current.expiresAt > now) return;
      store.put({ id: LEASE_ID, owner, expiresAt: now + leaseMs });
      acquired = true;
    };
    request.onerror = () => reject(request.error ?? new Error("Lettura del blocco non riuscita"));
    transaction.oncomplete = () => resolve(acquired);
    transaction.onerror = () => reject(transaction.error ?? new Error("Acquisizione del blocco non riuscita"));
    transaction.onabort = () => reject(transaction.error ?? new Error("Acquisizione del blocco annullata"));
  });
}

export function isWorldLeaseValid(lease, owner, now = Date.now()) {
  return typeof owner === "string" && owner.length > 0 && Number.isFinite(now) && now >= 0
    && Boolean(lease) && lease.owner === owner
    && Number.isFinite(lease.expiresAt) && lease.expiresAt > now;
}

export function renewWorldLease(database, owner, now = Date.now(), leaseMs = 30_000) {
  if (typeof owner !== "string" || !owner || !Number.isFinite(now) || now < 0 || !Number.isFinite(leaseMs) || leaseMs <= 0 || !Number.isFinite(now + leaseMs)) {
    return Promise.reject(new TypeError("Proprietario o durata del blocco non validi"));
  }
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(LEASE_STORE_NAME, "readwrite");
    const store = transaction.objectStore(LEASE_STORE_NAME);
    const request = store.get(LEASE_ID);
    let renewed = false;
    request.onsuccess = () => {
      const current = request.result;
      if (!isWorldLeaseValid(current, owner, now)) return;
      store.put({ id: LEASE_ID, owner, expiresAt: now + leaseMs });
      renewed = true;
    };
    request.onerror = () => reject(request.error ?? new Error("Lettura del blocco non riuscita"));
    transaction.oncomplete = () => resolve(renewed);
    transaction.onerror = () => reject(transaction.error ?? new Error("Rinnovo del blocco non riuscito"));
    transaction.onabort = () => reject(transaction.error ?? new Error("Rinnovo del blocco annullato"));
  });
}

export function releaseWorldLease(database, owner) {
  if (typeof owner !== "string" || !owner) return Promise.resolve(false);
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(LEASE_STORE_NAME, "readwrite");
    const store = transaction.objectStore(LEASE_STORE_NAME);
    const request = store.get(LEASE_ID);
    let released = false;
    request.onsuccess = () => {
      if (request.result?.owner !== owner) return;
      store.delete(LEASE_ID);
      released = true;
    };
    request.onerror = () => reject(request.error ?? new Error("Lettura del blocco non riuscita"));
    transaction.oncomplete = () => resolve(released);
    transaction.onerror = () => reject(transaction.error ?? new Error("Rilascio del blocco non riuscito"));
    transaction.onabort = () => reject(transaction.error ?? new Error("Rilascio del blocco annullato"));
  });
}

export function writeWorldCheckpoint(database, checkpoint, owner, now = Date.now()) {
  if (!checkpoint || typeof checkpoint.serialized !== "string"
      || !Number.isFinite(checkpoint.anchorAt) || checkpoint.anchorAt < 0 || !Number.isFinite(checkpoint.rateMsPerDay)
      || checkpoint.rateMsPerDay <= 0) {
    return Promise.reject(new TypeError("Checkpoint non valido"));
  }
  if (typeof owner !== "string" || !owner || !Number.isFinite(now) || now < 0) {
    return Promise.reject(new TypeError("Proprietario o istante del blocco non validi"));
  }
  return new Promise((resolve, reject) => {
    const transaction = database.transaction([STORE_NAME, LEASE_STORE_NAME], "readwrite");
    const leaseRequest = transaction.objectStore(LEASE_STORE_NAME).get(LEASE_ID);
    let failure = null;
    leaseRequest.onsuccess = () => {
      const lease = leaseRequest.result;
      if (!isWorldLeaseValid(lease, owner, now)) {
        failure = new Error("Salvataggio rifiutato: il blocco esclusivo del mondo non è più valido");
        transaction.abort();
        return;
      }
      transaction.objectStore(STORE_NAME).put({
        id: CHECKPOINT_ID,
        serialized: checkpoint.serialized,
        anchorAt: checkpoint.anchorAt,
        rateMsPerDay: checkpoint.rateMsPerDay,
        savedAt: now
      });
    };
    leaseRequest.onerror = () => {
      failure = leaseRequest.error ?? new Error("Verifica del blocco non riuscita");
      transaction.abort();
    };
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(failure ?? transaction.error ?? new Error("Salvataggio IndexedDB non riuscito"));
    transaction.onabort = () => reject(failure ?? transaction.error ?? new Error("Salvataggio IndexedDB annullato"));
  });
}
