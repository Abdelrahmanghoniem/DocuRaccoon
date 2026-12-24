import { cancel } from "@/orders";

export async function GET() {
  return Response.json({});
}

export const PATCH = cancel;
