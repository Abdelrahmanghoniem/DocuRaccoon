import Link from "next/link";
import { Footer } from "@/components/site/Footer";
import { PageHead } from "@/components/site/PageHead";
import { PublicHeader } from "@/components/site/PublicHeader";

export default function NotFound() {
  return (
    <>
      <PublicHeader />
      <main id="main">
        <PageHead>
          <h1>There is no page here</h1>
          <p>The address may be wrong, or the page belongs to someone else.</p>
          <div className="actions">
            <Link href="/" className="button button-primary">
              Go to the start page
            </Link>
            <Link href="/demo" className="button">
              See the example
            </Link>
          </div>
        </PageHead>
      </main>
      <Footer />
    </>
  );
}
