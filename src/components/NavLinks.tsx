"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LinkPending } from "./LinkPending";

const PRIVATE = [
  { href: "/cases", label: "My checks" },
  { href: "/repositories", label: "Projects" },
];
const PUBLIC = [
  { href: "/demo", label: "Example" },
  { href: "/accuracy", label: "Accuracy" },
];

export function NavLinks({ isPublic = false }: { isPublic?: boolean }) {
  const pathname = usePathname();
  return (
    <nav className="nav" aria-label="Main">
      {(isPublic ? PUBLIC : PRIVATE).map(({ href, label }) => (
        <Link key={href} href={href} aria-current={pathname.startsWith(href) ? "page" : undefined}>
          {label}
          <LinkPending />
        </Link>
      ))}
    </nav>
  );
}
