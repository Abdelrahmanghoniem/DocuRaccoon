import "server-only";
import { z } from "zod";

const schema = z.object({
  DATABASE_URL: z
    .string({ error: "is required" })
    .regex(/^postgres(ql)?:\/\//, "must be a postgres:// connection string"),
  DB_POOL_MAX: z.coerce.number().int().min(1).max(50).default(5),
});

export type Env = z.infer<typeof schema>;

export function parseEnv(source: Source): Env {
  return parseWith(schema, source);
}

export type Source = Record<string, string | undefined>;

/** Error messages name the variable but never its value, which may be a secret. */
export function parseWith<T extends z.ZodType>(shape: T, source: Source): z.infer<T> {
  const parsed = shape.safeParse(source);
  if (parsed.success) return parsed.data;
  const problems = parsed.error.issues.map((issue) => `${issue.path.join(".")} ${issue.message}`);
  throw new Error(`Invalid environment: ${problems.join("; ")}`);
}

let cached: Env | undefined;

/** Parsed on first use, so `next build` needs no secrets. */
export function env(): Env {
  cached ??= parseEnv(process.env);
  return cached;
}
