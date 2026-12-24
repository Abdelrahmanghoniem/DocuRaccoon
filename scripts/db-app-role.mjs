// Gives the restricted role a new random password and writes its pooled DATABASE_URL to .env.local.
// Run after `npm run db:migrate`. With --print, prints the URL (for Vercel) instead of writing it.
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { config } from "dotenv";
import pg from "pg";

const ROLE = "docuraccoon_app";
const ENV_FILE = ".env.local";
config({ path: ENV_FILE, quiet: true });

const ownerUrl = process.env.DIRECT_DATABASE_URL;
if (!ownerUrl) throw new Error("DIRECT_DATABASE_URL is not set");

const password = randomBytes(24).toString("hex"); // hex, so it needs no SQL or URL escaping
const client = new pg.Client({ connectionString: ownerUrl });
await client.connect();
try {
  await client.query(`ALTER ROLE ${ROLE} WITH LOGIN NOBYPASSRLS PASSWORD '${password}'`);
} finally {
  await client.end();
}

const url = new URL(ownerUrl);
url.username = ROLE;
url.password = password;
if (url.hostname.endsWith(".neon.tech")) {
  url.hostname = url.hostname.replace(/^([^.]+?)(-pooler)?\./, "$1-pooler.");
  url.searchParams.set("sslmode", "verify-full");
}

if (process.argv.includes("--print")) {
  console.log(url.toString());
} else {
  const line = `DATABASE_URL="${url}"`;
  const current = existsSync(ENV_FILE) ? readFileSync(ENV_FILE, "utf8") : "";
  const pattern = /^DATABASE_URL=.*$/m;
  writeFileSync(ENV_FILE, pattern.test(current) ? current.replace(pattern, line) : `${current.trimEnd()}\n${line}\n`);
  console.log(`${ROLE} can log in. DATABASE_URL in ${ENV_FILE} was updated.`);
}
