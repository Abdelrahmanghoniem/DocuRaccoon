import { describe, expect, it } from "vitest";
import { parseEnv } from "@/server/env";

describe("parseEnv", () => {
  it("names the missing variable", () => {
    expect(() => parseEnv({})).toThrow(/DATABASE_URL/);
  });

  it("rejects a non-Postgres URL without echoing it", () => {
    expect(() => parseEnv({ DATABASE_URL: "mysql://user:hunter2@host/db" })).toThrow(
      expect.objectContaining({ message: expect.not.stringContaining("hunter2") }),
    );
  });

  it("applies defaults", () => {
    expect(parseEnv({ DATABASE_URL: "postgresql://localhost/x" })).toMatchObject({ DB_POOL_MAX: 5 });
  });
});
