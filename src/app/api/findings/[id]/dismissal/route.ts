import { respond } from "@/server/api/respond";
import { requireUser } from "@/server/auth/session";
import { setDismissed } from "@/server/investigations/dismissal";

type Context = { params: Promise<{ id: string }> };

const handle = (isDismissed: boolean) => (_request: Request, { params }: Context) =>
  respond(async () => {
    const user = await requireUser();
    await setDismissed(user.id, (await params).id, isDismissed);
    return new Response(null, { status: 204 });
  });

export const POST = handle(true);
export const DELETE = handle(false);
