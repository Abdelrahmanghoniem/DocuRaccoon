import Image from "next/image";
import { Brand } from "./Brand";
import { Sky } from "./Sky";

/** Sign-in and sign-up: what the visitor gets on one side, Clerk's form on the other. */
export function AuthPage({ children }: { children: React.ReactNode }) {
  return (
    <main className="auth" id="main" data-scene="dusk">
      <section className="auth-pitch">
        <Sky scene="dusk" />
        <Brand />
        <div>
          <h1>Your docs are acting suspicious.</h1>
          <ul>
            <li>Reads your repositories, and never writes to them.</li>
            <li>You choose which repositories it may open.</li>
            <li>Private code is never sent to an AI service.</li>
          </ul>
        </div>
        <Image className="auth-raccoon" src="/raccoon/idle.webp" alt="" width={240} height={180} unoptimized priority />
      </section>
      <section className="auth-form">{children}</section>
    </main>
  );
}
