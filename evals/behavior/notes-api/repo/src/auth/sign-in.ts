import { scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { store } from "../lib/store";

const derive = promisify(scrypt);
const MAX_FAILURES = 5;
const LOCK_MS = 15 * 60 * 1000;

export const hashPassword = async (password: string, salt: Buffer) => (await derive(password, salt, 64)) as Buffer;

export async function signIn(email: string, password: string) {
  const user = await store.users.byEmail(email);
  if (!user || (user.lockedUntil ?? 0) > Date.now()) return undefined;
  const hash = await hashPassword(password, user.salt);
  if (timingSafeEqual(hash, user.passwordHash)) return user;
  const failures = user.failures + 1;
  await store.users.update(user.id, {
    failures,
    lockedUntil: failures >= MAX_FAILURES ? Date.now() + LOCK_MS : null,
  });
  return undefined;
}
