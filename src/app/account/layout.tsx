import Link from "next/link";
import { getBuyerSession } from "@/lib/buyer-guard";
import { logoutAction } from "@/app/login/actions";
import { resendVerificationAction } from "@/app/verify-email/actions";
import { prisma } from "@/lib/prisma";

const NAV = [
  { href: "/account", label: "Overview" },
  { href: "/account/orders", label: "Orders" },
  { href: "/account/wishlist", label: "Wishlist" },
];

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  // proxy.ts already gates /account/:path*; this is defense-in-depth and
  // also lets us render nothing extra when there's genuinely no session.
  const session = await getBuyerSession();
  if (!session) return <>{children}</>;

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { email: true, emailVerifiedAt: true },
  });

  return (
    <main className="container account-shell" style={{ paddingTop: "clamp(6.5rem, 15vh, 9rem)", paddingBottom: "var(--section-gap)" }}>
      {user && !user.emailVerifiedAt && (
        <div className="form-msg form-msg--info" style={{ marginBottom: "1.5rem" }}>
          Confirm your email to secure this account — we sent a link to {user.email}.{" "}
          <form action={resendVerificationAction} style={{ display: "inline" }}>
            <button type="submit" className="link-quiet" style={{ display: "inline", padding: 0, minHeight: "auto" }}>
              Resend link
            </button>
          </form>
        </div>
      )}
      <ul className="account-nav">
        {NAV.map((item) => (
          <li key={item.href}>
            <Link href={item.href} className="account-nav-link">
              {item.label}
            </Link>
          </li>
        ))}
        <li style={{ marginLeft: "auto" }}>
          <form action={logoutAction}>
            <button type="submit" className="link-quiet" style={{ minHeight: 44 }}>
              Log out
            </button>
          </form>
        </li>
      </ul>
      {children}
    </main>
  );
}
