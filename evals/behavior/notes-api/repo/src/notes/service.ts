import { store } from "../lib/store";

const PAGE_SIZE = 50;
export const MAX_NOTE_LENGTH = 10_000;

export function listNotes(ownerId: string, page: number) {
  return store.notes.find({ ownerId }, { orderBy: { createdAt: "desc" }, limit: PAGE_SIZE, offset: page * PAGE_SIZE });
}

export async function createNote(ownerId: string, text: string) {
  if (text.length > MAX_NOTE_LENGTH) throw new Error("The note is too long");
  return store.notes.insert({ ownerId, text, createdAt: Date.now() });
}

export async function deleteNote(ownerId: string, id: string) {
  await store.notes.deletePermanently({ ownerId, id });
}
