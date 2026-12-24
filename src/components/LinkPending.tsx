"use client";

import { useLinkStatus } from "next/link";

/** Goes inside a link: a line below the top bar, from the click until the server has answered. */
export function LinkPending() {
  const { pending } = useLinkStatus();
  return <span className="link-pending" data-pending={pending || undefined} aria-hidden="true" />;
}
