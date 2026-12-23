import Link from "next/link";

export default function NotFound() {
  return (
    <main className="page">
      <h1>The trail goes cold here.</h1>
      <p className="muted">This page does not exist, or it is not yours to see.</p>
      <Link href="/cases" className="button">
        Back to your cases
      </Link>
    </main>
  );
}
