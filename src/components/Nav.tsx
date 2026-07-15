"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCart } from "@/lib/cart";
import { Star } from "./Star";

const LINKS = [
  { href: "/collection", label: "Shop" },
  { href: "/atelier", label: "About" },
];

export function Nav({ signedIn }: { signedIn: boolean }) {
  const pathname = usePathname();
  const { count, openCase } = useCart();

  return (
    <header className="nav">
      <div className="container nav-row">
        <Link href="/" className="wordmark" aria-label="VESPER — home">
          <Star size={16} />
          Vesper
        </Link>
        <nav aria-label="Primary">
          <ul className="nav-links">
            {LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="nav-link" aria-current={pathname === l.href ? "page" : undefined}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="nav-links">
          <Link href={signedIn ? "/account" : "/login"} className="nav-link">
            {signedIn ? "Account" : "Log in"}
          </Link>
          <button type="button" className="nav-link" onClick={openCase}>
            Bag{count > 0 ? ` (${count})` : ""}
          </button>
        </div>
      </div>
    </header>
  );
}
