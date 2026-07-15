import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_COOKIE_NAME, verifySessionToken, type AdminSession } from "@/lib/auth";

/**
 * Defense-in-depth session check for use inside admin Server Components and
 * Server Actions. proxy.ts already gates /admin/:path* at the edge, but per
 * the Next.js data-security guidance, every Server Function should verify
 * auth itself rather than relying on the proxy matcher alone.
 */
export async function getAdminSession(): Promise<AdminSession | null> {
  const store = await cookies();
  return verifySessionToken(store.get(ADMIN_COOKIE_NAME)?.value);
}

export async function requireAdminSession(): Promise<AdminSession> {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  return session;
}
