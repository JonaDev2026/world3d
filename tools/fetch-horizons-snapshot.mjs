#!/usr/bin/env node
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fetchHorizonsSnapshot } from "../simulation/horizons-client.mjs";

function readOption(name) {
  const prefix = `--${name}=`;
  const item = process.argv.slice(2).find((argument) => argument.startsWith(prefix));
  return item?.slice(prefix.length);
}

if (process.argv.includes("--help")) {
  process.stdout.write("Usage: node tools/fetch-horizons-snapshot.mjs --epoch=YYYY-MM-DDTHH:mm:ss.sssZ [--out=path]\n");
} else {
  const epochUtc = readOption("epoch");
  const outputPath = resolve(readOption("out") || "data/ephemeris/horizons-planets.json");
  if (!epochUtc) {
    process.stderr.write("Missing required --epoch UTC timestamp. Use --help for usage.\n");
    process.exitCode = 2;
  } else {
    try {
      const snapshot = await fetchHorizonsSnapshot({ epochUtc });
      await mkdir(dirname(outputPath), { recursive: true });
      await writeFile(outputPath, `${JSON.stringify(snapshot, null, 2)}\n`, { flag: "wx" });
      process.stdout.write(`Saved ${snapshot.bodies.length} bodies at JD TDB ${snapshot.epoch.jdTdb} to ${outputPath}\n`);
    } catch (error) {
      process.stderr.write(`Horizons snapshot was not written: ${error.message}\n`);
      process.exitCode = 1;
    }
  }
}
