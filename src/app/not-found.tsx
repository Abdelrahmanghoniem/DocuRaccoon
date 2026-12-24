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
            <Link href="/cases" className="button button-primary">
              Back to your cases
            </Link>
          </div>
        </Masthead>
      </main>
    </>
  );
}
