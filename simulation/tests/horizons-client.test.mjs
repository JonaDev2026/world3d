import test from "node:test";
import assert from "node:assert/strict";
import { HORIZONS_PLANET_TARGETS, HORIZONS_DOCUMENTED_API_VERSION, buildHorizonsVectorUrl, fetchHorizonsSnapshot, parseHorizonsVectorResponse } from "../horizons-client.mjs";

const epochUtc = "2026-12-24T00:00:00.123Z";
const target = HORIZONS_PLANET_TARGETS[2];
const table = (jd = 2461398.5008, offset = 0) => "header\n$$SOE\n" + jd + ", A.D. 2026-Dec-24 00:00:00.1230, " + (1 + offset) + ", 2, 3, 4, 5, 6,\n$$EOE\nfooter";
const response = (result = table(), overrides = {}) => JSON.stringify({ signature: { version: HORIZONS_DOCUMENTED_API_VERSION, source: "NASA/JPL Horizons API" }, result, ...overrides });

test("builds an explicit UTC-input, TDB-output ICRF JSON vector request", () => {
  const url = buildHorizonsVectorUrl(target, epochUtc);
  assert.equal(url.origin + url.pathname, "https://ssd.jpl.nasa.gov/api/horizons.api");
  assert.equal(url.searchParams.get("format"), "json");
  assert.equal(url.searchParams.get("COMMAND"), "'399'");
  assert.equal(url.searchParams.get("CENTER"), "500@10");
  assert.equal(url.searchParams.get("REF_PLANE"), "FRAME");
  assert.equal(url.searchParams.get("REF_SYSTEM"), "ICRF");
  assert.equal(url.searchParams.get("TIME_TYPE"), "UT");
  assert.equal(url.searchParams.get("TLIST"), "'2026-12-24 00:00:00.123'");
  assert.equal(url.searchParams.get("OUT_UNITS"), "KM-S");
  assert.equal(url.searchParams.get("VEC_TABLE"), "2");
  assert.throws(() => buildHorizonsVectorUrl(target, "2026-12-24"), /ISO UTC timestamp/);
});

test("validates the JSON signature and parses one Cartesian state vector", () => {
  const parsed = parseHorizonsVectorResponse(response(), target);
  assert.equal(parsed.jdTdb, 2461398.5008);
  assert.deepEqual(parsed.body.positionKm, [1, 2, 3]);
  assert.deepEqual(parsed.body.velocityKmS, [4, 5, 6]);
  assert.throws(() => parseHorizonsVectorResponse("not json", target), /valid JSON/);
  assert.throws(() => parseHorizonsVectorResponse(response(table(), { signature: { version: "9.9", source: "NASA/JPL Horizons API" } }), target), /API version/);
  assert.throws(() => parseHorizonsVectorResponse(response(table(), { signature: { version: "1.3", source: "other" } }), target), /signature source/);
  assert.throws(() => parseHorizonsVectorResponse(response(table(), { error: "invalid COMMAND" }), target), /API error/);
  assert.throws(() => parseHorizonsVectorResponse(response("no data"), target), /SOE/);
  assert.throws(() => parseHorizonsVectorResponse(response("$$SOE\n1,2\n$$EOE"), target), /Incomplete vector/);
  assert.throws(() => parseHorizonsVectorResponse(response(table() + "\nERROR: late diagnostic"), target), /trailing diagnostic/);
});

test("fetches all requested targets into one validated common-epoch snapshot", async () => {
  const calls = [];
  const snapshot = await fetchHorizonsSnapshot({ epochUtc, targets: HORIZONS_PLANET_TARGETS.slice(0, 2), now: () => new Date("2026-12-24T01:00:00Z"), fetchImpl: async (url, options) => {
    calls.push({ url, options });
    return { ok: true, text: async () => response(table(2461398.5008, calls.length)) };
  }});
  assert.equal(calls.length, 2);
  assert.equal(calls[0].options.headers.Accept, "application/json");
  assert.equal(snapshot.bodies.length, 2);
  assert.equal(snapshot.epoch.isoUtc, epochUtc);
  assert.equal(snapshot.frame.plane, "FRAME");
  assert.equal(snapshot.source.provider, "NASA/JPL Horizons");
  assert.ok(snapshot.source.query.includes("REF_PLANE=FRAME"));
  assert.equal(Object.isFrozen(snapshot.bodies), true);
});

test("refuses partial failures, inconsistent epochs and duplicate targets", async () => {
  await assert.rejects(() => fetchHorizonsSnapshot({ epochUtc, targets: [target], fetchImpl: async () => ({ ok: false, status: 503 }) }), /HTTP 503/);
  let requestCount = 0;
  await assert.rejects(() => fetchHorizonsSnapshot({ epochUtc, targets: [target, HORIZONS_PLANET_TARGETS[3]], fetchImpl: async () => {
    requestCount += 1;
    return { ok: true, text: async () => response(table(requestCount === 1 ? 2461398.5008 : 2461398.6)) };
  }}), /inconsistent TDB epochs/);
  await assert.rejects(() => fetchHorizonsSnapshot({ epochUtc, targets: [target, target], fetchImpl: async () => ({ ok: true, text: async () => response() }) }), /unique/);
});
