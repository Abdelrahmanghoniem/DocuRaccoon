import { UserButton } from "@clerk/nextjs";
import Link from "next/link";
import { Brand } from "@/components/Brand";

/** Shared frame only. Each page calls requirePageUser() itself, because layouts do not re-run on navigation. */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="topbar">
        <Brand />
        <nav className="nav" aria-label="Main">
          <Link href="/cases">Cases</Link>
          <Link href="/repositories">Repositories</Link>
        </nav>
        <UserButton />
      </header>
      <main className="page">{children}</main>
    </>
  );
}
