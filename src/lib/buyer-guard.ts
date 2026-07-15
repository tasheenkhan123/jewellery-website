import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { BUYER_COOKIE_NAME, verifyBuyerSessionToken, type BuyerSession } from "@/lib/buyer-auth";

/**
 * Defense-in-depth session check for use inside account Server Components
 * and Server Actions. proxy.ts already gates /account/:path* at the edge,
 * but every Server Function should verify auth itself rather than relying
 * on the proxy matcher alone (mirrors admin-guard.ts).
 */
export async function getBuyerSession(): Promise<BuyerSession | null> {
  const store = await cookies();
  return verifyBuyerSessionToken(store.get(BUYER_COOKIE_NAME)?.value);
}

export async function requireBuyerSession(): Promise<BuyerSession> {
  const session = await getBuyerSession();
  if (!session) redirect("/login");
  return session;
}
