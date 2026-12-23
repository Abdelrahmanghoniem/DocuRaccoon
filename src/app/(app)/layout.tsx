import { UserButton } from "@clerk/nextjs";
import { Brand } from "@/components/Brand";

/** Shared frame only. Each page calls requirePageUser() itself, because layouts do not re-run on navigation. */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="topbar">
        <Brand />
        <UserButton />
      </header>
      <main className="page">{children}</main>
    </>
  );
}
