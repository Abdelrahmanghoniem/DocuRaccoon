import Link from "next/link";
import { LinkPending } from "@/components/LinkPending";
import { NavLinks } from "@/components/NavLinks";
import { Topbar } from "@/components/Topbar";
import { isLoggedIn } from "@/server/auth/session";
import { AccountMenu } from "./AccountMenu";

/** The top bar of the pages that everyone can open. */
export async function PublicHeader() {
  const hasAccount = await isLoggedIn();
  return (
    <Topbar>
      <NavLinks isPublic />
      <div className="topbar-end">
        {hasAccount ? (
          <>
            <Link className="button button-primary button-small" href="/cases">
              My checks
              <LinkPending />
            </Link>
            <AccountMenu />
          </>
        ) : (
          <>
            <Link className="button button-text button-small" href="/sign-in">
              Log in
              <LinkPending />
            </Link>
            <Link className="button button-primary button-small" href="/sign-up">
              Sign up
              <LinkPending />
            </Link>
          </>
        )}
      </div>
    </Topbar>
  );
}
