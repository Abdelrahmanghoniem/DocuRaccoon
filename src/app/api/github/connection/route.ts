import { respond } from "@/server/api/respond";
import { requireUser } from "@/server/auth/session";
import { disconnect } from "@/server/github/connection";

export function DELETE() {
  return respond(async () => {
    const user = await requireUser();
    await disconnect(user.id);
    return new Response(null, { status: 204 });
  });
}
