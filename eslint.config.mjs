import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const clerkServer = {
  name: "@clerk/nextjs/server",
  message: "Use requireUser() from @/server/auth/session. Only src/server/auth and src/proxy.ts talk to Clerk.",
};

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/server/auth/**", "src/proxy.ts"],
    rules: { "no-restricted-imports": ["error", { paths: [clerkServer] }] },
  },
  {
    files: ["src/engine/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: [{ group: ["@/*", "next*", "@clerk/*", "@prisma/*", "node:*"], message: "The engine is pure: no I/O, no framework." }] },
      ],
    },
  },
  globalIgnores([".next/**", "coverage/**", "next-env.d.ts", "src/generated/**", "src/vendor/**", "evals/cases/**", "evals/behavior/**"]),
]);
