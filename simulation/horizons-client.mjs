/**
 * Small, dependency-free NASA/JPL Horizons vector acquisition client.
 *
 * Requests one UTC instant per target, with vectors expressed in the common
 * TDB epoch and ICRF frame. This is an acquisition tool, not a propagator.
 */
import { validateEphemerisSnapshot, HORIZONS_API } from "./ephemeris-snapshot.mjs";

export const HORIZONS_DOCUMENTED_API_VERSION = "1.3";
export const HORIZONS_API_SOURCE = "NASA/JPL Horizons API";

export const HORIZONS_PLANET_TARGETS = Object.freeze([
  { id: "mercury", target: "199" },
  { id: "venus", target: "299" },
  { id: "earth", target: "399" },
  { id: "mars", target: "499" },
  { id: "jupiter", target: "599" },
  { id: "saturn", target: "699" },
  { id: "uranus", target: "799" },
  { id: "neptune", target: "899" },
  { id: "pluto", target: "999" }
].map((body) => Object.freeze(body)));

export function buildHorizonsVectorUrl(target, epochUtc) {
  if (!target || typeof target.id !== "string" || typeof target.target !== "string") {
    throw new TypeError("A target with stable id and Horizons identifier is required");
  }
  if (typeof epochUtc !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(epochUtc)
      || !Number.isFinite(Date.parse(epochUtc))) {
    throw new TypeError("epochUtc must be an ISO UTC timestamp with milliseconds");
  }
  const parameters = {
    format: "json",
    COMMAND: "'" + target.target + "'",
    OBJ_DATA: "NO",
    MAKE_EPHEM: "YES",
    EPHEM_TYPE: "VECTORS",
    CENTER: "500@10",
    REF_PLANE: "FRAME",
    REF_SYSTEM: "ICRF",
    TIME_TYPE: "UT",
    TLIST_TYPE: "CAL",
    TLIST: "'" + epochUtc.replace("T", " ").replace(/Z$/, "") + "'",
    OUT_UNITS: "KM-S",
    VEC_TABLE: "2",
    VEC_CORR: "NONE",
    VEC_LABELS: "NO",
    CSV_FORMAT: "YES"
  };
  const url = new URL(HORIZONS_API);
  for (const [key, value] of Object.entries(parameters)) url.searchParams.set(key, value);
  return url;
}

export function parseHorizonsVectorResponse(responseText, expectedTarget) {
  if (typeof responseText !== "string") throw new TypeError("Horizons response must be JSON text");
  let payload;
  try { payload = JSON.parse(responseText); }
  catch { throw new Error("Horizons response is not valid JSON"); }
  if (payload?.signature?.version !== HORIZONS_DOCUMENTED_API_VERSION) {
    throw new Error("Unexpected Horizons API version: " + (payload?.signature?.version ?? "missing") + "; expected " + HORIZONS_DOCUMENTED_API_VERSION);
  }
  if (payload.signature.source !== HORIZONS_API_SOURCE) {
    throw new Error("Horizons response signature source is missing or unexpected");
  }
  if (typeof payload.error === "string" && payload.error.trim()) {
    throw new Error("Horizons API error: " + payload.error.trim());
  }
  if (typeof payload.result !== "string") throw new Error("Horizons JSON response has no text result");
  const responseBody = payload.result;
  const start = responseBody.indexOf("$$SOE");
  const end = responseBody.indexOf("$$EOE");
  if (start < 0 || end <= start) throw new Error("Horizons response has no complete $$SOE/$$EOE data block");
  const trailing = responseBody.slice(end + 5).trim();
  if (trailing && /error|warning|failed|not found|no ephemeris/i.test(trailing)) {
    throw new Error("Horizons result contains a trailing diagnostic: " + trailing.slice(0, 240));
  }
  const rows = responseBody.slice(start + 5, end).trim().split(/\r?\n/).filter(Boolean);
  if (rows.length !== 1) throw new Error(`Expected exactly one state-vector row for ${expectedTarget.id}`);
  const columns = rows[0].split(",").map((value) => value.trim());
  if (columns.length < 8) throw new Error(`Incomplete vector row for ${expectedTarget.id}`);
  const numbers = [columns[0], ...columns.slice(2, 8)].map(Number);
  if (!numbers.every(Number.isFinite)) throw new Error(`Non-numeric or malformed vector row for ${expectedTarget.id}`);
  return Object.freeze({
    jdTdb: numbers[0],
    body: Object.freeze({
      id: expectedTarget.id,
      target: expectedTarget.target,
      positionKm: Object.freeze(numbers.slice(1, 4)),
      velocityKmS: Object.freeze(numbers.slice(4, 7))
    })
  });
}

export async function fetchHorizonsSnapshot({
  epochUtc,
  targets = HORIZONS_PLANET_TARGETS,
  fetchImpl = globalThis.fetch,
  now = () => new Date()
} = {}) {
  if (typeof fetchImpl !== "function") throw new TypeError("A Fetch-compatible implementation is required");
  if (!Array.isArray(targets) || targets.length === 0) throw new TypeError("At least one target is required");
  const uniqueIds = new Set(targets.map((target) => target.id));
  if (uniqueIds.size !== targets.length) throw new RangeError("Target ids must be unique");

  const bodies = [];
  const queryRecords = [];
  let commonJdTdb = null;
  for (const target of targets) {
    const url = buildHorizonsVectorUrl(target, epochUtc);
    const response = await fetchImpl(url, { headers: { Accept: "application/json" } });
    if (!response.ok) throw new Error(`Horizons request failed for ${target.id}: HTTP ${response.status}`);
    const parsed = parseHorizonsVectorResponse(await response.text(), target);
    if (commonJdTdb === null) commonJdTdb = parsed.jdTdb;
    else if (Math.abs(parsed.jdTdb - commonJdTdb) > 1e-9) {
      throw new RangeError("Horizons returned inconsistent TDB epochs across requested bodies");
    }
    bodies.push(parsed.body);
    queryRecords.push({ target: target.target, url: url.toString() });
  }

  return validateEphemerisSnapshot({
    schemaVersion: 1,
    source: {
      provider: "NASA/JPL Horizons",
      api: HORIZONS_API,
      query: JSON.stringify({ documentedApiVersion: HORIZONS_DOCUMENTED_API_VERSION, requests: queryRecords })
    },
    generatedAt: now().toISOString(),
    epoch: { jdTdb: commonJdTdb, isoUtc: new Date(epochUtc).toISOString() },
    frame: { origin: "500@10", reference: "ICRF", plane: "FRAME", timeScale: "TDB" },
    units: { position: "km", velocity: "km/s" },
    bodies
  }, { requiredBodies: targets.map((target) => target.id) });
}
