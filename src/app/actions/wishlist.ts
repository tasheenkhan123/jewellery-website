"use server";

import { getBuyerSession } from "@/lib/buyer-guard";
import { addToWishlistBySlug, isWishlistedBySlug, removeFromWishlistBySlug } from "@/lib/wishlist";

export type ToggleWishlistResult = { saved: boolean; requiresLogin?: boolean };

export async function toggleWishlistAction(slug: string): Promise<ToggleWishlistResult> {
  const session = await getBuyerSession();
  // Signed out isn't an error here — the client shows a quiet "sign in to
  // keep this piece" note instead of yanking the visitor off the page.
  if (!session) return { saved: false, requiresLogin: true };

  const saved = await isWishlistedBySlug(session.userId, slug);
  if (saved) {
    await removeFromWishlistBySlug(session.userId, slug);
    return { saved: false };
  }
  await addToWishlistBySlug(session.userId, slug);
  return { saved: true };
}
