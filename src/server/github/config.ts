import "server-only";
import { z } from "zod";
import { parseWith } from "../env";

const schema = z.object({
  APP_URL: z.url({ error: "must be this site's address, such as http://localhost:3000" }),
  GITHUB_APP_SLUG: z.string({ error: "is required" }).regex(/^[a-z0-9-]+$/, "must be the name in the app's GitHub URL"),
  GITHUB_APP_CLIENT_ID: z.string({ error: "is required" }).min(1, "is required"),
  GITHUB_APP_CLIENT_SECRET: z.string({ error: "is required" }).min(1, "is required"),
});

const VARIABLES = [...Object.keys(schema.shape), "TOKEN_ENCRYPTION_KEY"];

/** Read apart from env(), so the rest of the app works before GitHub is set up. */
export const githubConfig = () => parseWith(schema, process.env);

export const isGitHubConfigured = () => VARIABLES.every((name) => process.env[name]);
