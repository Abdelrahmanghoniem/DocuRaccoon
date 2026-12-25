"use client";

import { useClerk, useUser } from "@clerk/nextjs";
import Link from "next/link";
import { useRef } from "react";

/** Who is logged in, and the way out. The browser closes it on Escape and on a click elsewhere. */
export function AccountMenu() {
  const { user } = useUser();
  const { signOut } = useClerk();
  const menu = useRef<HTMLDivElement>(null);
  const email = user?.primaryEmailAddress?.emailAddress;
  return (
    <>
      <button type="button" className="menu-button" popoverTarget="account-menu" aria-label="Your account">
        <span aria-hidden="true">{email?.[0]?.toUpperCase()}</span>
      </button>
      <div ref={menu} id="account-menu" className="menu t-dropdown" data-origin="top-right" popover="auto">
        {email && <p>{email}</p>}
        <Link href="/account" onClick={() => menu.current?.hidePopover()}>
          Account
        </Link>
        <button type="button" onClick={() => signOut({ redirectUrl: "/" })}>
          Log out
        </button>
      </div>
    </>
  );
}
