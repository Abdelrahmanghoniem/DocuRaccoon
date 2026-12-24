import { db, payments } from "../db";

const CANCELLABLE = new Set(["PENDING", "PAID"]);
const CANCELLATION_FEE = 0.1;

/** Shipped and delivered orders cannot be cancelled. */
export async function cancelOrder(id: string) {
  const order = await db.order.findUniqueOrThrow({ where: { id } });
  if (!CANCELLABLE.has(order.status)) throw new Error("This order has already been shipped");
  await payments.refund(order.paymentId, order.total * (1 - CANCELLATION_FEE));
  await db.order.update({ where: { id }, data: { status: "CANCELLED" } });
}
