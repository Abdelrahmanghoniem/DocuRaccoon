import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { decrypt, encrypt } from "@/server/encryption";
import { sanitize } from "@/server/investigations/redact";

describe("encryption", () => {
  beforeEach(() => void vi.stubEnv("TOKEN_ENCRYPTION_KEY", Buffer.alloc(32, 1).toString("base64")));
  afterEach(() => void vi.unstubAllEnvs());

  it("round-trips and never repeats itself", () => {
    expect(decrypt(encrypt("token", "a"), "a")).toBe("token");
    expect(encrypt("token", "a")).not.toBe(encrypt("token", "a"));
  });

  it("rejects changed values, other contexts and other keys", () => {
    const value = encrypt("token", "a");
    expect(() => decrypt(value, "b")).toThrow();
    expect(() => decrypt(value.replace(/.$/, (c) => (c === "A" ? "Q" : "A")), "a")).toThrow();
    vi.stubEnv("TOKEN_ENCRYPTION_KEY", Buffer.alloc(32, 2).toString("base64"));
    expect(() => decrypt(value, "a")).toThrow();
  });

  it("names a bad key without showing it", () => {
    vi.stubEnv("TOKEN_ENCRYPTION_KEY", "c2hvcnQ=");
    expect(() => encrypt("token", "a")).toThrow(/^(?!.*c2hvcnQ).*TOKEN_ENCRYPTION_KEY/);
  });
});

describe("sanitize", () => {
  it.each([
    ["key = 'ghp_" + "a1".repeat(18) + "'", "key = '[redacted]'"],
    ["postgres://app:hunter2@db.example.com/x", "postgres://app:[redacted]@db.example.com/x"],
    ["API_SECRET=correct-horse-battery", "API_SECRET=[redacted]"],
    ['password: "correct-horse-battery"', 'password: "[redacted]"'],
  ])("masks %s", (text, expected) => expect(sanitize(text)).toBe(expected));

  it.each([
    "const secret = process.env.CLERK_SECRET_KEY;",
    'const token = await getAccessToken(user);',
    '"build": "next build"',
    "Set `API_SECRET` in your environment.",
    "GET /api/tokens/:id",
  ])("leaves %s alone", (text) => expect(sanitize(text)).toBe(text));

  it("cuts very long lines quickly", () => {
    const started = Date.now();
    expect(sanitize("token".repeat(400_000)).length).toBeLessThanOrEqual(501);
    expect(Date.now() - started).toBeLessThan(500);
  });
});
