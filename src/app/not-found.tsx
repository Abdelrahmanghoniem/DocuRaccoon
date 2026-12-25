import Link from "next/link";
import { Masthead } from "@/components/Masthead";
import { Topbar } from "@/components/Topbar";

export default function NotFound() {
  return (
    <>
      <Topbar />
      <main id="main">
        <Masthead scene="night" raccoon={{ mood: "unsure" }}>
          <h1>The trail goes cold here.</h1>
          <p>This page does not exist, or it is not yours to see.</p>
          <div className="actions">
            <Link href="/" className="button button-primary">
              Go to the start page
            </Link>
            <Link href="/demo" className="button">
              See the sample case
            </Link>
          </div>
        </Masthead>
      </main>
    </>
  );
}
