import { BorderBeam } from "@/vendor/libraries-dev/border-beam";
import { DEMO_CASE } from "@/demo/case";

const LINE = 28;
const found = DEMO_CASE.claims.find(({ path, startLine }) => path === "README.md" && startLine === LINE)!;
/** The line of the software that shows how it is really done. */
const actual = found.finding!.evidence.find(({ excerpt }) => excerpt?.includes("cancel"))!;

/** One real mismatch from the example, as the first thing a visitor sees. */
export function Clash() {
  return (
    <div className="clash" role="group" aria-label="An example of a mismatch">
      <section className="clash-side clash-guide">
        <p className="clash-label">The guide says</p>
        <p>To cancel an order, send DELETE.</p>
        <p className="mono">{found.text.replace(/^- |`/g, "")}</p>
      </section>
      <BorderBeam className="clash-beam" colorVariant="ocean" duration={5} staticColors brightness={1.6}>
        <section className="clash-side clash-software">
          <p className="clash-label">The software says</p>
          <p>Cancelling only works with PATCH.</p>
          <p className="mono">{actual.excerpt}</p>
        </section>
      </BorderBeam>
      <svg className="clash-sign" viewBox="0 0 64 64" role="img" aria-label="They do not match">
        <circle cx="32" cy="32" r="31" fill="#fff" />
        <path d="M18 26h28M18 38h28" stroke="#061a22" strokeWidth="5" strokeLinecap="round" />
        <path className="slash" d="M39 15 25 49" stroke="#f0623f" strokeWidth="5" strokeLinecap="round" pathLength={1} />
      </svg>
    </div>
  );
}
