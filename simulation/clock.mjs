export const DAY_DURATION_MS = 10_000;
export const MAX_CATCHUP_DAYS = 3_650_000;

function assertFinite(value, label) {
  if (!Number.isFinite(value)) throw new TypeError(`${label} deve essere un numero finito`);
}

export function accumulateElapsed(remainderMs, elapsedMs, rateMsPerDay = DAY_DURATION_MS) {
  assertFinite(remainderMs, "Il resto temporale");
  assertFinite(elapsedMs, "Il tempo trascorso");
  assertFinite(rateMsPerDay, "La durata del giorno");
  if (rateMsPerDay <= 0) throw new RangeError("La durata del giorno deve essere positiva");
  if (remainderMs < 0 || remainderMs >= rateMsPerDay) throw new RangeError("Il resto temporale non è normalizzato");
  if (elapsedMs < 0) throw new RangeError("Il tempo trascorso non può essere negativo");
  const total = remainderMs + elapsedMs;
  if (!Number.isFinite(total)) throw new RangeError("La somma del tempo trascorso supera il limite numerico");
  const days = Math.floor(total / rateMsPerDay);
  return { days, remainderMs: total - days * rateMsPerDay };
}

export function calculateCatchUp(anchorAt, now = Date.now(), rateMsPerDay = DAY_DURATION_MS) {
  assertFinite(anchorAt, "L'ancora temporale");
  assertFinite(now, "L'ora corrente");
  assertFinite(rateMsPerDay, "La durata del giorno");
  if (rateMsPerDay <= 0) throw new RangeError("La durata del giorno deve essere positiva");
  if (anchorAt < 0 || now < 0) throw new RangeError("Gli istanti temporali non possono essere negativi");
  const elapsedMs = Math.max(0, now - anchorAt);
  const result = accumulateElapsed(0, elapsedMs, rateMsPerDay);
  if (result.days > MAX_CATCHUP_DAYS) {
    throw new RangeError(`Recupero richiesto oltre il limite di sicurezza (${MAX_CATCHUP_DAYS} giorni)`);
  }
  return { ...result, elapsedMs };
}
