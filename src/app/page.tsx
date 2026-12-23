import Link from "next/link";
import { Brand } from "@/components/Brand";

export default function LandingPage() {
  return (
    <>
      <header className="topbar">
        <Brand />
        <Link href="/sign-in">Sign in</Link>
      </header>
      <main className="page">
        <h1>Your docs are acting suspicious.</h1>
        <p className="muted">
          DocuRaccoon compares what your documentation claims with what your code does, and shows the exact lines behind
          every contradiction.
        </p>
        <div className="actions">
          <Link href="/sign-up" className="button button-primary">
            Create an account
          </Link>
          <Link href="/cases" className="button">
            Open your cases
          </Link>
        </div>
      </main>
    </>
  );
}
