"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LinkPending } from "./LinkPending";

const LINKS = [
  { href: "/cases", label: "Cases" },
  { href: "/repositories", label: "Repositories" },
];

export function NavLinks() {
  const pathname = usePathname();
  return (
    <nav className="nav" aria-label="Main">
      {LINKS.map(({ href, label }) => (
        <Link key={href} href={href} aria-current={pathname.startsWith(href) ? "page" : undefined}>
          {label}
          <LinkPending />
        </Link>
      ))}
    </nav>
  );
}
