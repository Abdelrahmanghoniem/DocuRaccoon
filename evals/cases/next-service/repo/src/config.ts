import { z } from "zod";

export const config = z.object({ STORE_CURRENCY: z.string().length(3) }).parse(process.env);

export const sender = process.env.MAIL_SENDER ?? "orders@example.com";
export const { QUEUE_LIMIT = "10" } = process.env;
