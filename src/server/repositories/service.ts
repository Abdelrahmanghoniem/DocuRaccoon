import "server-only";
import { withOwner } from "../db/owner";
import { errors } from "../errors";

export async function getRepository(ownerId: string, id: string) {
  const repository = await withOwner(ownerId, (tx) =>
    tx.repository.findFirst({ where: { id, ownerId }, omit: { ownerId: true } }),
  );
  if (!repository) throw errors.notFound("Repository");
  return repository;
}

/** Deletes the repository and, by cascade, every investigation, claim, finding and piece of evidence under it. */
export async function deleteRepository(ownerId: string, id: string): Promise<void> {
  const { count } = await withOwner(ownerId, (tx) => tx.repository.deleteMany({ where: { id, ownerId } }));
  if (count === 0) throw errors.notFound("Repository");
}
