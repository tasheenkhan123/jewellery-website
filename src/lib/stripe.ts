import "server-only";
import Stripe from "stripe";

/**
 * Returns a Stripe client, or null when STRIPE_SECRET_KEY isn't configured
 * yet (e.g. a fresh checkout of this project before the owner has added
 * Stripe test keys). Callers surface a 503 in that case instead of crashing.
 */
export function getStripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  return new Stripe(key);
}
