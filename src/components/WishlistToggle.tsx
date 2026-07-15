"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { toggleWishlistAction } from "@/app/actions/wishlist";

/* The evening star marks kept pieces — same eight-ray geometry as Star.tsx,
   with a center that fills when the piece is kept. */
function KeepStar({ size = 17, kept }: { size?: number; kept: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" width={size} height={size}>
      <path d="M12 1v22M1 12h22M4.9 4.9l14.2 14.2M19.1 4.9L4.9 19.1" stroke="currentColor" strokeWidth="0.75" />
      <circle cx="12" cy="12" r="2.2" fill={kept ? "currentColor" : "none"} stroke="currentColor" strokeWidth="0.75" />
    </svg>
  );
}

export function WishlistToggle({
  slug,
  initialSaved,
  variant = "icon",
}: {
  slug: string;
  initialSaved: boolean;
  variant?: "icon" | "line";
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [kept, setKept] = useState(initialSaved);
  const [askLogin, setAskLogin] = useState(false);
  const [pending, startTransition] = useTransition();

  // The sign-in note withdraws on its own after a moment.
  useEffect(() => {
    if (!askLogin) return;
    const t = setTimeout(() => setAskLogin(false), 6000);
    return () => clearTimeout(t);
  }, [askLogin]);

  const onClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    startTransition(async () => {
      const result = await toggleWishlistAction(slug);
      if (result.requiresLogin) {
        setAskLogin(true);
        return;
      }
      setKept(result.saved);
      router.refresh();
    });
  };

  const loginHref = `/login?next=${encodeURIComponent(pathname)}&msg=keep`;

  const note = askLogin ? (
    <span className="wish-note" role="status">
      <Link href={loginHref}>Sign in</Link> to keep this piece.
    </span>
  ) : null;

  if (variant === "line") {
    return (
      <span className="wish-line">
        <button type="button" className="wish-keep" onClick={onClick} disabled={pending} aria-pressed={kept}>
          <KeepStar kept={kept} />
          {kept ? "Kept" : "Keep this piece"}
        </button>
        {note}
      </span>
    );
  }

  return (
    <>
      <button
        type="button"
        className="card-wishlist"
        onClick={onClick}
        disabled={pending}
        aria-pressed={kept}
        aria-label={kept ? "Remove from wishlist" : "Keep this piece — save to wishlist"}
      >
        <KeepStar kept={kept} />
      </button>
      {note}
    </>
  );
}
