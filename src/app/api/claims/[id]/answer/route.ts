import { z } from "zod";
import { respond } from "@/server/api/respond";
import { requireUser } from "@/server/auth/session";
import { errors } from "@/server/errors";
import { setAnswer } from "@/server/investigations/answer";

type Context = { params: Promise<{ id: string }> };

const bodySchema = z.object({ answer: z.enum(["DOCS_RIGHT", "DOCS_WRONG"]) });

export const PUT = (request: Request, { params }: Context) =>
  respond(async () => {
    const user = await requireUser();
    const body = bodySchema.safeParse(await request.json().catch(() => undefined));
    if (!body.success) throw errors.invalidRequest("Say whether the docs are right or wrong.");
    await setAnswer(user.id, (await params).id, body.data.answer);
    return new Response(null, { status: 204 });
  });

export const DELETE = (_request: Request, { params }: Context) =>
  respond(async () => {
    const user = await requireUser();
    await setAnswer(user.id, (await params).id, null);
    return new Response(null, { status: 204 });
  });
