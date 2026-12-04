import test from "node:test";
import assert from "node:assert/strict";
import { acquireWorldLease, openWorldDatabase, renewWorldLease, writeWorldCheckpoint } from "../browser-store.mjs";

test("l'applicazione rifiuta esplicitamente un browser senza IndexedDB", async () => {
  await assert.rejects(openWorldDatabase(undefined), /non è disponibile/);
});

test("un checkpoint privo di snapshot o ancora temporale non viene scritto", async () => {
  await assert.rejects(writeWorldCheckpoint({}, { serialized: "{}", anchorAt: Number.NaN, rateMsPerDay: 10_000 }), /non valido/);
  await assert.rejects(writeWorldCheckpoint({}, { serialized: 42, anchorAt: 1000, rateMsPerDay: 10_000 }), /non valido/);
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
