import test from "node:test";
import assert from "node:assert/strict";
import {
  HORIZONS_PLANET_TARGETS,
  buildHorizonsVectorUrl,
  fetchHorizonsSnapshot,
  parseHorizonsVectorResponse
} from "../horizons-client.mjs";

const epochUtc = "2026-12-24T00:00:00.123Z";
const target = HORIZONS_PLANET_TARGETS[2];
const row = (jd = 2461398.5008, offset = 0) =>
  `header\n$$SOE\n${jd}, A.D. 2026-Dec-24 00:00:00.1230, ${1 + offset}, 2, 3, 4, 5, 6,\n$$EOE\nfooter`;

test("builds an explicit UTC-input, TDB-output ICRF Horizons vector request", () => {
  const url = buildHorizonsVectorUrl(target, epochUtc);
  assert.equal(url.origin + url.pathname, "https://ssd.jpl.nasa.gov/api/horizons.api");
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

test("parses one Cartesian state vector and rejects incomplete response blocks", () => {
  const parsed = parseHorizonsVectorResponse(row(), target);
  assert.equal(parsed.jdTdb, 2461398.5008);
  assert.deepEqual(parsed.body.positionKm, [1, 2, 3]);
  assert.deepEqual(parsed.body.velocityKmS, [4, 5, 6]);
  assert.throws(() => parseHorizonsVectorResponse("no data", target), /SOE/);
  assert.throws(() => parseHorizonsVectorResponse("$$SOE\n1,2\n$$EOE", target), /Incomplete vector/);
});

test("fetches all requested targets into one validated common-epoch snapshot", async () => {
  const calls = [];
  const snapshot = await fetchHorizonsSnapshot({
    epochUtc,
    targets: HORIZONS_PLANET_TARGETS.slice(0, 2),
    now: () => new Date("2026-12-24T01:00:00Z"),
    fetchImpl: async (url) => {
      calls.push(url);
      return { ok: true, text: async () => row(2461398.5008, calls.length) };
    }
  });
  assert.equal(calls.length, 2);
  assert.equal(snapshot.bodies.length, 2);
  assert.equal(snapshot.epoch.isoUtc, epochUtc);
  assert.equal(snapshot.frame.plane, "FRAME");
  assert.equal(snapshot.source.provider, "NASA/JPL Horizons");
  assert.ok(snapshot.source.query.includes("REF_PLANE=FRAME"));
  assert.equal(Object.isFrozen(snapshot.bodies), true);
});

test("refuses partial failures, inconsistent epochs and duplicate targets", async () => {
  await assert.rejects(() => fetchHorizonsSnapshot({
    epochUtc, targets: [target], fetchImpl: async () => ({ ok: false, status: 503 })
  }), /HTTP 503/);
  let requestCount = 0;
  await assert.rejects(() => fetchHorizonsSnapshot({
    epochUtc, targets: [target, HORIZONS_PLANET_TARGETS[3]],
    fetchImpl: async () => {
      requestCount += 1;
      return { ok: true, text: async () => row(requestCount === 1 ? 2461398.5008 : 2461398.6) };
    }
  }), /inconsistent TDB epochs/);
  await assert.rejects(() => fetchHorizonsSnapshot({
    epochUtc, targets: [target, target], fetchImpl: async () => ({ ok: true, text: async () => row() })
  }), /unique/);
});
