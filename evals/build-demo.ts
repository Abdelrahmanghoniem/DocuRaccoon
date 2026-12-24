// Writes the case shown at /demo: npm run demo:build
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { buildDemoCase } from "./demo";

writeFileSync(join(import.meta.dirname, "..", "src", "demo", "case.json"), `${JSON.stringify(buildDemoCase(), null, 2)}\n`);
