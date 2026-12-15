import Link from "next/link";
import { loginAction } from "./actions";
import { tooManyAttemptsMessage } from "@/lib/rate-limit-message";

export const metadata = { title: "Log In — VESPER" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string; msg?: string; reset?: string; wait?: string }>;
}) {
  const { error, next, msg, reset, wait } = await searchParams;

  return (
    <div className="auth-shell">
      <form action={loginAction} className="auth-card">
        <div>
          <span className="label">VESPER</span>
          <h1 className="title" style={{ fontSize: "1.75rem", marginTop: "0.5rem" }}>
            Log in
          </h1>
        </div>

        {error && (
          <p className="form-msg form-msg--error" role="alert">
            {error === "rate" ? tooManyAttemptsMessage(wait) : "Incorrect email or password."}
          </p>
        )}
        {!error && msg === "keep" && (
          <p className="form-msg form-msg--ok" role="status">
            Sign in to keep pieces in your wishlist.
          </p>
        )}
        {!error && reset && (
          <p className="form-msg form-msg--ok" role="status">
            Your password has been reset. Sign in with your new password.
          </p>
        )}

        <input type="hidden" name="next" value={next || "/account"} />

        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" autoComplete="username" required />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input id="password" name="password" type="password" autoComplete="current-password" required />
        </div>

        <button type="submit" className="btn btn--full">
          Sign in
        </button>

        <p style={{ fontSize: "0.875rem", textAlign: "center" }}>
          <Link href="/forgot-password" className="link-quiet">
            Forgot password?
          </Link>
        </p>
        <p style={{ fontSize: "0.875rem", textAlign: "center", color: "var(--ink-muted)" }}>
          New here?{" "}
          <Link href={`/signup${next ? `?next=${encodeURIComponent(next)}` : ""}`} style={{ color: "var(--gold)" }}>
            Create an account
          </Link>
        </p>
      </form>
    </div>
  );
}
