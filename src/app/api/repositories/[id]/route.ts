import { respond } from "@/server/api/respond";
import { requireUser } from "@/server/auth/session";
import { deleteRepository, getRepository } from "@/server/repositories/service";

type Context = { params: Promise<{ id: string }> };

export function GET(_request: Request, { params }: Context) {
  return respond(async () => {
    const user = await requireUser();
    return Response.json(await getRepository(user.id, (await params).id));
  });
}

export function DELETE(_request: Request, { params }: Context) {
  return respond(async () => {
    const user = await requireUser();
    await deleteRepository(user.id, (await params).id);
    return new Response(null, { status: 204 });
  });
}
