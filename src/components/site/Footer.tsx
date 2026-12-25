import Link from "next/link";
import { DEMO_SOURCE } from "@/demo/case";

export function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <p>DocuRaccoon reads your project and never changes it. Private code is never sent to an AI service.</p>
        <nav aria-label="More">
          <Link href="/demo">Example</Link>
          <Link href="/accuracy">Accuracy</Link>
          <a href={`https://github.com/${DEMO_SOURCE.fullName}`} target="_blank" rel="noreferrer">
            Source code<span className="visually-hidden">, opens in a new tab</span>
          </a>
        </nav>
      </div>
    </footer>
  );
}
