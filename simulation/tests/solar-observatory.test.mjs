import assert from "node:assert/strict";
import test from "node:test";

import {
  OBSERVATORY_BODIES,
  getObservatoryBody,
  renderSolarSystemMap
} from "../solar-observatory.mjs";

test("observatory catalogue contains the Sun and all reference planets", () => {
  assert.deepEqual(
    OBSERVATORY_BODIES.map((body) => body.id),
    ["sun", "mercury", "venus", "earth", "mars", "jupiter", "saturn", "uranus", "neptune", "pluto"]
  );
});

test("planet detail records preserve the astronomy module reference values", () => {
  const earth = getObservatoryBody("earth");
  assert.equal(earth.name, "Terra");
  assert.ok(Math.abs(earth.semimajorAxisAu - 1) < 0.01);
  assert.ok(earth.siderealPeriodDays > 365 && earth.siderealPeriodDays < 366);
});

test("unknown body selection safely falls back to the Sun", () => {
  assert.equal(getObservatoryBody("not-a-body").id, "sun");
});

test("map fragment renders accessible selectable markers without nested SVG roots", () => {
  const markup = renderSolarSystemMap("earth");
  assert.ok(markup.startsWith("<defs>"));
  assert.ok(markup.includes('id="solar-orbit-layer"'));
  assert.ok(markup.includes('data-solar-marker="sun"'));
  for (const body of OBSERVATORY_BODIES) {
    assert.ok(markup.includes(`data-solar-marker="${body.id}"`), `missing marker for ${body.id}`);
  }
  assert.ok(!markup.includes("<svg "));
});
