import Image from "next/image";
import Link from "next/link";

export default function NotFound() {
  return (
    <main className="centered" id="main">
      <Image src="/raccoon/unsure.webp" alt="" width={320} height={240} unoptimized priority />
      <h1>The trail goes cold here.</h1>
      <p>This page does not exist, or it is not yours to see.</p>
      <Link href="/cases" className="button button-primary">
        Back to your cases
      </Link>
    </main>
  );
}
