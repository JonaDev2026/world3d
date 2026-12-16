import { ASTRONOMICAL_UNIT_KM, SOLAR_SYSTEM_BODIES } from "./astronomy.mjs";

const PHASES = Object.freeze({
  mercury: 2.45,
  venus: 5.2,
  earth: 0.15,
  mars: 3.75,
  jupiter: 1.65,
  saturn: 4.35,
  uranus: 0.82,
  neptune: 2.95,
  pluto: 5.55
});

const COLORS = Object.freeze({
  mercury: "#b8b2a8",
  venus: "#e5c28c",
  earth: "#72b7dc",
  mars: "#d98a70",
  jupiter: "#d6b18c",
  saturn: "#dfc98d",
  uranus: "#8bcbd0",
  neptune: "#7195e8",
  pluto: "#c5b6d6"
});

const DESCRIPTIONS = Object.freeze({
  sun: "La stella centrale del sistema. La sua luminosità e la sua attività determinano il principale apporto energetico ai pianeti.",
  mercury: "Il pianeta più interno: un mondo roccioso con forti escursioni termiche e una superficie craterizzata.",
  venus: "Un pianeta roccioso avvolto da un'atmosfera molto densa, con un intenso effetto serra.",
  earth: "Il nostro pianeta: oceani di acqua liquida in superficie e l'unica biosfera conosciuta.",
  mars: "Un mondo roccioso freddo, con testimonianze geologiche di antiche condizioni più umide.",
  jupiter: "Il gigante gassoso dominante per massa planetaria, con una vasta famiglia di satelliti.",
  saturn: "Un gigante gassoso circondato da un esteso sistema di anelli e numerose lune.",
  uranus: "Un gigante ghiacciato con asse di rotazione fortemente inclinato.",
  neptune: "Un gigante ghiacciato remoto, caratterizzato da un'atmosfera dinamica.",
  pluto: "Un pianeta nano della fascia di Kuiper, con ghiacci volatili e una geologia complessa."
});

const SUN = Object.freeze({
  id: "sun",
  name: "Sole",
  kind: "Stella",
  semimajorAxisAu: 0,
  eccentricity: null,
  siderealPeriodDays: null,
  source: "NASA/NSSDC Planetary Fact Sheet"
});

export const OBSERVATORY_BODIES = Object.freeze([
  SUN,
  ...SOLAR_SYSTEM_BODIES.map((body) => Object.freeze({
    ...body,
    name: ({
      mercury: "Mercurio", venus: "Venere", earth: "Terra", mars: "Marte",
      jupiter: "Giove", saturn: "Saturno", uranus: "Urano", neptune: "Nettuno",
      pluto: "Plutone"
    })[body.id],
    kind: body.kind === "dwarf-planet" ? "Pianeta nano" : "Pianeta"
  }))
]);

function orbitalRadius(body) {
  if (body.id === "sun") return 0;
  // Logarithmic display spacing keeps the inner planets selectable.
  return 64 + Math.log1p(body.semimajorAxisAu) * 112;
}

function formatNumber(value, digits = 3) {
  return new Intl.NumberFormat("it-IT", { maximumFractionDigits: digits }).format(value);
}

function bodyMarkup(body, selectedId) {
  if (body.id === "sun") {
    return `<g class="solar-body solar-body--sun ${selectedId === body.id ? "is-selected" : ""}" data-solar-marker="sun" role="button" tabindex="0" aria-label="Seleziona il Sole">
      <circle class="sun-halo" cx="0" cy="0" r="25"></circle>
      <circle class="sun-core" cx="0" cy="0" r="11"></circle>
      <text class="solar-label solar-label--sun" x="18" y="-17">SOLE</text>
    </g>`;
  }
  const radius = orbitalRadius(body);
  const eccentricity = body.eccentricity ?? 0;
  const phase = PHASES[body.id] ?? 0;
  const ellipseX = radius * eccentricity;
  const ellipseY = radius * Math.sqrt(1 - eccentricity * eccentricity);
  const x = ellipseX + radius * Math.cos(phase);
  const y = ellipseY * Math.sin(phase);
  const markerRadius = body.id === "jupiter" || body.id === "saturn" ? 6.2 : 4.2;
  return `<ellipse class="solar-orbit" cx="${ellipseX.toFixed(2)}" cy="0" rx="${radius.toFixed(2)}" ry="${ellipseY.toFixed(2)}"></ellipse>
    <g class="solar-body ${selectedId === body.id ? "is-selected" : ""}" data-solar-marker="${body.id}" role="button" tabindex="0" aria-label="Seleziona ${body.name}">
      <circle class="solar-hit-area" cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="13"></circle>
      <circle class="solar-planet" cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${markerRadius}" style="--planet-color:${COLORS[body.id]}"></circle>
      <text class="solar-label" x="${(x + 10).toFixed(2)}" y="${(y - 9).toFixed(2)}">${body.name.toUpperCase()}</text>
    </g>`;
}

export function renderSolarSystemMap(selectedId = "earth") {
  const stars = Array.from({ length: 76 }, (_, index) => {
    const x = (index * 197 + 31) % 960 + 20;
    const y = (index * 113 + 47) % 560 + 20;
    const radius = index % 9 === 0 ? 1.5 : index % 3 === 0 ? 0.9 : 0.55;
    const opacity = 0.18 + (index % 5) * 0.11;
    return `<circle class="star-point" cx="${x}" cy="${y}" r="${radius}" opacity="${opacity.toFixed(2)}"></circle>`;
  }).join("");
  const bodies = OBSERVATORY_BODIES.map((body) => bodyMarkup(body, selectedId)).join("");
  return `<svg class="solar-system-map" viewBox="0 0 1000 620" role="group" aria-label="Schema illustrativo delle orbite del Sistema Solare">
    <defs>
      <radialGradient id="space-glow"><stop offset="0" stop-color="#17334a" stop-opacity=".7"></stop><stop offset="1" stop-color="#09121d" stop-opacity="0"></stop></radialGradient>
      <radialGradient id="sun-gradient"><stop offset="0" stop-color="#fff5c4"></stop><stop offset=".55" stop-color="#ffc56b"></stop><stop offset="1" stop-color="#f18b42"></stop></radialGradient>
    </defs>
    <rect width="1000" height="620" fill="#09121d"></rect>
    <circle cx="500" cy="310" r="340" fill="url(#space-glow)"></circle>
    ${stars}
    <g class="solar-orbit-layer" id="solar-orbit-layer" transform="translate(500 310)">
      ${bodies}
    </g>
    <text class="map-axis-label" x="22" y="592">SCHEMA ORBITALE · SPAZIATURA RADIALE LOGARITMICA</text>
    <text class="map-axis-label map-axis-label--right" x="978" y="592" text-anchor="end">NON IN SCALA</text>
  </svg>`;
}

export function getObservatoryBody(id) {
  return OBSERVATORY_BODIES.find((body) => body.id === id) ?? SUN;
}

function renderBodyDetails(body, root) {
  root.querySelector("[data-solar-detail-name]").textContent = body.name;
  root.querySelector("[data-solar-detail-kind]").textContent = body.kind;
  root.querySelector("[data-solar-detail-description]").textContent = DESCRIPTIONS[body.id] ?? "Scheda descrittiva in preparazione.";
  root.querySelector("[data-solar-detail-distance]").textContent = body.id === "sun"
    ? "Centro del sistema"
    : `${formatNumber(body.semimajorAxisAu, 3)} UA`;
  root.querySelector("[data-solar-detail-period]").textContent = body.siderealPeriodDays
    ? `${formatNumber(body.siderealPeriodDays, 1)} giorni`
    : "—";
  root.querySelector("[data-solar-detail-eccentricity]").textContent = body.eccentricity === null
    ? "—"
    : formatNumber(body.eccentricity, 3);
}

export function initializeSolarObservatory(root = document) {
  const map = root.getElementById("solar-system-map");
  const detail = root.getElementById("solar-body-details");
  const tabs = [...root.querySelectorAll("[data-solar-body]")];
  if (!map || !detail || map.dataset.initialized === "true") return;
  map.dataset.initialized = "true";

  let selectedId = "earth";
  let zoom = 1;

  const render = () => {
    map.innerHTML = renderSolarSystemMap(selectedId);
    const layer = map.querySelector("#solar-orbit-layer");
    layer.setAttribute("transform", `translate(500 310) scale(${zoom})`);
    tabs.forEach((tab) => {
      const selected = tab.dataset.solarBody === selectedId;
      tab.classList.toggle("is-active", selected);
      tab.setAttribute("aria-pressed", String(selected));
    });
    renderBodyDetails(getObservatoryBody(selectedId), detail);
  };

  const selectBody = (id) => {
    if (!OBSERVATORY_BODIES.some((body) => body.id === id)) return;
    selectedId = id;
    render();
  };

  tabs.forEach((tab) => tab.addEventListener("click", () => selectBody(tab.dataset.solarBody)));
  map.addEventListener("click", (event) => {
    const marker = event.target.closest("[data-solar-marker]");
    if (marker) selectBody(marker.dataset.solarMarker);
  });
  map.addEventListener("keydown", (event) => {
    if ((event.key === "Enter" || event.key === " ") && event.target.matches("[data-solar-marker]")) {
      event.preventDefault();
      selectBody(event.target.dataset.solarMarker);
    }
  });

  root.getElementById("solar-zoom-in")?.addEventListener("click", () => {
    zoom = Math.min(2.8, zoom * 1.2);
    render();
  });
  root.getElementById("solar-zoom-out")?.addEventListener("click", () => {
    zoom = Math.max(0.8, zoom / 1.2);
    render();
  });
  root.getElementById("solar-zoom-reset")?.addEventListener("click", () => {
    zoom = 1;
    render();
  });

  render();
}
