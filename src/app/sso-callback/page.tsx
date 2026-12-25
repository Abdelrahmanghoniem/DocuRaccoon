import type { Metadata } from "next";
import { ownOrigin } from "@/components/auth/AuthPage";
import { returnTo } from "@/components/auth/return-to";
import { SsoReturn } from "@/components/auth/SsoReturn";

export const metadata: Metadata = { title: "Logging in" };

export default async function SsoCallbackPage({ searchParams }: { searchParams: Promise<{ redirect_url?: string | string[] }> }) {
  const destination = returnTo((await searchParams).redirect_url, await ownOrigin());
  return (
    <main className="waiting" id="main">
      <p role="status">Logging you in</p>
      <SsoReturn destination={destination} />
    </main>
  );
}
