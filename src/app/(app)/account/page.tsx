import type { Metadata } from "next";
import { AccountSettings } from "@/components/auth/AccountSettings";
import { PageHead } from "@/components/site/PageHead";
import { requirePageUser } from "@/server/auth/session";

export const metadata: Metadata = { title: "Account" };

export default async function AccountPage() {
  await requirePageUser();
  return (
    <>
      <PageHead>
        <h1>Account</h1>
      </PageHead>
      <div className="page page-narrow">
        <AccountSettings />
      </div>
    </>
  );
}
