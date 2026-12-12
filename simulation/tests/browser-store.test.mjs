import test from "node:test";
import assert from "node:assert/strict";
import { acquireWorldLease, isWorldLeaseValid, openWorldDatabase, renewWorldLease, writeWorldCheckpoint } from "../browser-store.mjs";

test("l'applicazione rifiuta esplicitamente un browser senza IndexedDB", async () => {
  await assert.rejects(openWorldDatabase(undefined), /non è disponibile/);
});

test("un checkpoint privo di snapshot o ancora temporale non viene scritto", async () => {
  await assert.rejects(writeWorldCheckpoint({}, { serialized: "{}", anchorAt: Number.NaN, rateMsPerDay: 10_000 }), /non valido/);
  await assert.rejects(writeWorldCheckpoint({}, { serialized: 42, anchorAt: 1000, rateMsPerDay: 10_000 }), /non valido/);
  await assert.rejects(writeWorldCheckpoint({}, { serialized: "{}", anchorAt: 1000, rateMsPerDay: 0 }), /non valido/);
  await assert.rejects(writeWorldCheckpoint({}, { serialized: "{}", anchorAt: 1000, rateMsPerDay: -1 }), /non valido/);
});

test("i blocchi esclusivi rifiutano proprietari e durate non validi", async () => {
  await assert.rejects(acquireWorldLease({}, "", 1000, 1000), /non validi/);
  await assert.rejects(renewWorldLease({}, "owner", 1000, 0), /non validi/);
});

test("un checkpoint non può essere scritto senza il proprietario del blocco", async () => {
  const checkpoint = { serialized: "{}", anchorAt: 1000, rateMsPerDay: 10_000 };
  await assert.rejects(writeWorldCheckpoint({}, checkpoint), /Proprietario/);
  await assert.rejects(writeWorldCheckpoint({}, checkpoint, "", 1000), /Proprietario/);
  await assert.rejects(writeWorldCheckpoint({}, checkpoint, "owner", Number.NaN), /Proprietario/);
});


test("un blocco scaduto non è più valido neppure per il suo precedente proprietario", () => {
  const lease = { owner: "tab-a", expiresAt: 5000 };
  assert.equal(isWorldLeaseValid(lease, "tab-a", 4999), true);
  assert.equal(isWorldLeaseValid(lease, "tab-a", 5000), false);
  assert.equal(isWorldLeaseValid(lease, "tab-a", 5001), false);
  assert.equal(isWorldLeaseValid(lease, "tab-b", 4999), false);
  assert.equal(isWorldLeaseValid({ owner: "tab-a", expiresAt: Number.NaN }, "tab-a", 4000), false);
});


test("checkpoint con ancora negativa e blocchi con scadenza overflow vengono rifiutati", async () => {
  await assert.rejects(
    writeWorldCheckpoint({}, { serialized: "{}", anchorAt: -1, rateMsPerDay: 10_000 }, "owner", 1000),
    /non valido/
  );
  await assert.rejects(acquireWorldLease({}, "owner", Number.MAX_VALUE, Number.MAX_VALUE), /non validi/);
  await assert.rejects(renewWorldLease({}, "owner", Number.MAX_VALUE, Number.MAX_VALUE), /non validi/);
  await assert.rejects(acquireWorldLease({}, "owner", -1, 1000), /non validi/);
  await assert.rejects(renewWorldLease({}, "owner", -1, 1000), /non validi/);
  assert.equal(isWorldLeaseValid({ owner: "owner", expiresAt: 1000 }, "owner", -1), false);
  await assert.rejects(writeWorldCheckpoint({}, { serialized: "{}", anchorAt: 0, rateMsPerDay: 10_000 }, "owner", -1), /non validi/);
});
