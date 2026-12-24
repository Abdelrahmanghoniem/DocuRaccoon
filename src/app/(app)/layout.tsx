import { UserButton } from "@clerk/nextjs";
import { Brand } from "@/components/Brand";
import { NavLinks } from "@/components/NavLinks";
import { Companion } from "@/components/raccoon/Companion";

/**
 * Shared frame only. Each page calls requirePageUser() itself, because layouts do not re-run on navigation.
 * Do not add a loading.tsx here: it sends "200 OK" before a page can answer "sign in first" or "not found".
 */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="has-shelf">
      <header className="topbar">
        <Brand />
        <NavLinks />
        <UserButton />
      </header>
      <main className="page" id="main">
        {children}
      </main>
      <Companion />
    </div>
  );
}
