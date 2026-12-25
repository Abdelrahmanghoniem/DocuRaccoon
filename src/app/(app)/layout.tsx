import { NavLinks } from "@/components/NavLinks";
import { AccountMenu } from "@/components/site/AccountMenu";
import { Footer } from "@/components/site/Footer";
import { Topbar } from "@/components/Topbar";

/**
 * Shared frame only. Each page calls requirePageUser() itself, because layouts do not re-run on navigation.
 * Do not add a loading.tsx here: it sends "200 OK" before a page can answer "sign in first" or "not found".
 */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Topbar>
        <NavLinks />
        <AccountMenu />
      </Topbar>
      <main id="main">{children}</main>
      <Footer />
    </>
  );
}
