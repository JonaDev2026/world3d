const $ = (id) => document.getElementById(id);
let selectedId = null;
let rotation = 0;
let latestView = null;

function hash(value) {
  let h = 2166136261;
  for (const c of String(value)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function noise(x, y, seed) {
  const v = Math.sin(x * 127.1 + y * 311.7 + seed * 0.00013) * 43758.5453;
  return v - Math.floor(v);
}
function project(x, y, z, cols, rows, rotation, width) {
  let a = x - cols / 2, b = y - rows / 2;
  for (let i = 0; i < rotation; i += 1) { const t = a; a = -b; b = t; }
  return { x: width / 2 + (a - b) * 17.3, y: 120 + (a + b) * 9.5 - z * 82 };
}

export function initializeSettlementTerrain() {
  const select = $("terrain-settlement-select");
  if (!select || select.dataset.bound === "true") return;
  select.dataset.bound = "true";
  select.addEventListener("change", () => { selectedId = select.value; if (latestView) renderSettlementTerrain(latestView); });
  $("terrain-rotate-left")?.addEventListener("click", () => { rotation = (rotation + 3) % 4; if (latestView) renderSettlementTerrain(latestView); });
  $("terrain-rotate-right")?.addEventListener("click", () => { rotation = (rotation + 1) % 4; if (latestView) renderSettlementTerrain(latestView); });
}

export function renderSettlementTerrain(view) {
  latestView = view;
  const canvas = $("settlement-terrain"), select = $("terrain-settlement-select");
  if (!canvas || !select) return;
  const settlements = view.settlements ?? [];
  if (!settlements.some((s) => s.id === selectedId)) selectedId = settlements[0]?.id ?? null;
  select.replaceChildren(...settlements.map((s) => { const o = document.createElement("option"); o.value = s.id; o.textContent = s.name; return o; }));
  select.disabled = !settlements.length;
  select.value = selectedId ?? "";
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const w = canvas.width, h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#152b40"); sky.addColorStop(1, "#243b45");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
  const settlement = settlements.find((s) => s.id === selectedId);
  if (!settlement) {
    ctx.fillStyle = "#edf0f6"; ctx.font = "600 20px system-ui";
    ctx.fillText("Avvia la simulazione per generare il territorio", 48, 80);
    $("terrain-status").textContent = "Nessun insediamento disponibile";
    return;
  }
  $("terrain-status").textContent = settlement.name + " · " + new Intl.NumberFormat("it-IT").format(settlement.population.population) + " abitanti · modello ambientale procedurale";
  const seed = hash(settlement.id + ":" + (view.summary?.seed ?? "world3d"));
  const cols = 42, rows = 30;
  const heights = Array.from({ length: rows }, (_, y) => Array.from({ length: cols }, (_, x) => {
    const broad = Math.sin((x + seed % 17) / 7) * .22 + Math.cos((y + seed % 13) / 6) * .2;
    const ridge = Math.sin((x + y * .7) / 4.5) * .12;
    return Math.max(0, Math.min(1, .48 + broad + ridge + (noise(x, y, seed) - .5) * .22));
  }));
  const riverAt = (y) => cols * .52 + Math.sin(y / 4.2 + seed % 10) * 5.2;
  for (let sum = 0; sum < cols + rows - 1; sum += 1) {
    for (let y = Math.max(0, sum - cols + 1); y <= Math.min(rows - 1, sum); y += 1) {
      const x = sum - y, elevation = heights[y][x], p = [
        project(x, y, 0, cols, rows, rotation, w), project(x + 1, y, 0, cols, rows, rotation, w),
        project(x + 1, y + 1, 0, cols, rows, rotation, w), project(x, y + 1, 0, cols, rows, rotation, w)
      ];
      const river = Math.abs(x - riverAt(y)) < 1.05 && y > 2 && y < rows - 3;
      const moisture = noise(x + 71, y + 19, seed);
      const shade = Math.round(85 + elevation * 72);
      ctx.beginPath(); ctx.moveTo(p[0].x, p[0].y);
      for (let k = 1; k < 4; k += 1) ctx.lineTo(p[k].x, p[k].y);
      ctx.closePath();
      ctx.fillStyle = river ? "#397f9c" : elevation > .76 ? "#89969a" : moisture > .68 ? "#477b54" : elevation < .25 ? "#9b956d" : "rgb(" + Math.round(shade * .58) + "," + shade + "," + Math.round(shade * .62) + ")";
      ctx.fill(); ctx.strokeStyle = "rgba(13,28,30,.24)"; ctx.lineWidth = 1; ctx.stroke();
      if (!river && moisture > .76 && elevation > .28 && elevation < .75 && (x * 7 + y * 11) % 4 === 0) {
        const tree = project(x + .5, y + .5, elevation, cols, rows, rotation, w);
        ctx.fillStyle = "#234f3d"; ctx.beginPath(); ctx.arc(tree.x, tree.y - 5, 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#66865a"; ctx.beginPath(); ctx.arc(tree.x - 1, tree.y - 7, 2.5, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  const center = project(cols / 2, rows / 2, .5, cols, rows, rotation, w);
  ctx.strokeStyle = "#b9a98a"; ctx.lineWidth = 7; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(center.x - 180, center.y + 48); ctx.quadraticCurveTo(center.x - 30, center.y - 42, center.x + 185, center.y + 66); ctx.stroke();
  ctx.strokeStyle = "#e1d3b6"; ctx.lineWidth = 2; ctx.stroke();
  const buildingCount = Math.max(12, Math.min(72, Math.round(Math.sqrt(settlement.population.population) * 3)));
  for (let i = 0; i < buildingCount; i += 1) {
    const angle = i * 2.3999632297, radius = 18 + Math.sqrt(i) * 13;
    const x = cols / 2 + Math.cos(angle) * radius / 18, y = rows / 2 + Math.sin(angle) * radius / 18;
    const gx = Math.max(0, Math.min(cols - 1, Math.floor(x))), gy = Math.max(0, Math.min(rows - 1, Math.floor(y)));
    const b = project(x, y, heights[gy][gx], cols, rows, rotation, w);
    const bw = 7 + (i % 4) * 1.5, bh = 8 + (i % 3) * 2;
    ctx.fillStyle = i % 7 === 0 ? "#a77b54" : "#d4c6a8";
    ctx.beginPath(); ctx.moveTo(b.x, b.y - bh); ctx.lineTo(b.x + bw, b.y - bh + 4); ctx.lineTo(b.x + bw, b.y + 3); ctx.lineTo(b.x, b.y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#765a45"; ctx.beginPath(); ctx.moveTo(b.x, b.y - bh); ctx.lineTo(b.x + bw / 2, b.y - bh - 5); ctx.lineTo(b.x + bw, b.y - bh + 4); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = "#f1ead9"; ctx.font = "600 20px system-ui"; ctx.fillText(settlement.name, 34, 42);
  ctx.font = "14px system-ui"; ctx.fillStyle = "#d6e0e6"; ctx.fillText("Vista assonometrica · schema procedurale non georeferenziato", 34, 66);
  ctx.fillStyle = "rgba(8,16,24,.78)"; ctx.fillRect(w - 235, h - 48, 205, 28);
  ctx.fillStyle = "#edf0f6"; ctx.font = "14px system-ui"; ctx.fillText("N ↑  ·  Rotazione " + (rotation * 90) + "°", w - 220, h - 28);
}
