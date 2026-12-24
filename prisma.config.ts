import { config } from "dotenv";
import { defineConfig } from "prisma/config";

config({ path: ".env.local", quiet: true });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  // Migrations run as the database owner. The app connects with DATABASE_URL, a restricted role.
  datasource: { url: process.env.DIRECT_DATABASE_URL },
});
