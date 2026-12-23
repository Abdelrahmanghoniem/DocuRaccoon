import { createHmac, timingSafeEqual } from "node:crypto";
import { db } from "../db";

export async function handleWebhook(rawBody: string, signature: string) {
  const expected = createHmac("sha256", process.env.WEBHOOK_SECRET!).update(rawBody).digest();
  if (!timingSafeEqual(expected, Buffer.from(signature, "hex"))) return 401;

  const event = JSON.parse(rawBody);
  // The unique event id makes a repeated delivery fail here instead of being processed twice.
  const { count } = await db.webhookEvent.createMany({ data: { id: event.id }, skipDuplicates: true });
  if (count === 0) return 200;
  await db.order.update({ where: { paymentId: event.paymentId }, data: { status: "PAID" } });
  return 200;
}
