import Link from "next/link";
import { getAdminSession } from "@/lib/admin-guard";
import { logoutAction } from "@/app/admin/login/actions";
import "./admin.css";

const NAV = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/content", label: "Content" },
  { href: "/admin/settings", label: "Settings" },
];

export const metadata = { title: "Admin — VESPER" };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getAdminSession();

  if (!session) {
    // Not signed in — just the login page's own centered layout, no nav.
    return <div className="admin-shell" style={{ padding: 0 }}>{children}</div>;
  }

  return (
    <div className="admin-shell">
      <div className="admin-header">
        <span className="label">VESPER — Admin</span>
        <span className="label label--quiet">{session.email}</span>
      </div>
      <ul className="admin-nav">
        {NAV.map((item) => (
          <li key={item.href}>
            <Link href={item.href} className="admin-nav-link">
              {item.label}
            </Link>
          </li>
        ))}
        <li className="admin-nav-spacer">
          <form action={logoutAction}>
            <button type="submit" className="link-quiet" style={{ minHeight: 44 }}>
              Log out
            </button>
          </form>
        </li>
      </ul>
      {children}
    </div>
  );
}
