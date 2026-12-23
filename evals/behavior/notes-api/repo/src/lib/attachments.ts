const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/png", "image/jpeg", "image/webp", "application/pdf"]);

export function checkAttachment(file: { size: number; type: string }) {
  if (file.size > MAX_ATTACHMENT_BYTES) throw new Error("The attachment is too large");
  if (!ALLOWED_TYPES.has(file.type)) throw new Error("This attachment type is not allowed");
}
