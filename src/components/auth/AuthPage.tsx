import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Brand } from "@/components/Brand";
import { Liquid } from "@/components/site/Liquid";
import { isLoggedIn } from "@/server/auth/session";
import { AuthForm } from "./AuthForm";
import { returnTo } from "./return-to";

type Query = Record<string, string | string[] | undefined>;

/** The address this request came to. Only used to tell our own addresses from others. */
export async function ownOrigin(): Promise<string> {
  const list = await headers();
  const host = list.get("x-forwarded-host") ?? list.get("host") ?? "localhost";
  const protocol = list.get("x-forwarded-proto")?.split(",")[0] ?? (/^(localhost|127\.0\.0\.1)(:|$)/.test(host) ? "http" : "https");
  return new URL(`${protocol}://${host}`).origin;
}

/** The frame around both forms: what an account is for on one side, the form on the other. */
export async function AuthPage({ mode, query }: { mode: "in" | "up"; query: Query }) {
  const destination = returnTo(query.redirect_url, await ownOrigin());
  if (await isLoggedIn()) redirect(destination);
  return (
    <main className="auth" id="main">
      <section className="auth-pitch has-liquid">
        <Liquid layout="auth" />
        <Brand />
        <div>
          <p className="auth-claim">Know which instructions you can trust.</p>
          <ul className="ticks">
            <li>You choose which projects it may read.</li>
            <li>It only reads. It never changes your code.</li>
            <li>Private code is never sent to an AI service.</li>
          </ul>
        </div>
        <p className="auth-foot">Free to use. No card needed.</p>
      </section>
      <section className="auth-form">
        <AuthForm mode={mode} destination={destination} notice={query.problem === "sso" ? "That did not finish. Try again, or use a code by email." : undefined} />
      </section>
    </main>
  );
}
