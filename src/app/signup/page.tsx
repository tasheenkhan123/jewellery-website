import Link from "next/link";
import { signupAction } from "./actions";
import { tooManyAttemptsMessage } from "@/lib/rate-limit-message";

export const metadata = { title: "Create Account — VESPER" };

const ERROR_COPY: Record<string, string> = {
  weak: "Password must be at least 8 characters.",
  mismatch: "Passwords don't match.",
  email_taken: "An account with that email already exists.",
};

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string; wait?: string }>;
}) {
  const { error, next, wait } = await searchParams;
  const message =
    error === "rate"
      ? tooManyAttemptsMessage(wait)
      : error
        ? ERROR_COPY[error] ?? "Something went wrong. Please try again."
        : null;

  return (
    <div className="auth-shell">
      <form action={signupAction} className="auth-card">
        <div>
          <span className="label">VESPER</span>
          <h1 className="title" style={{ fontSize: "1.75rem", marginTop: "0.5rem" }}>
            Create account
          </h1>
        </div>

        {message && (
          <p className="form-msg form-msg--error" role="alert">
            {message}
          </p>
        )}

        <input type="hidden" name="next" value={next || "/account"} />

        <div className="field">
          <label htmlFor="name">Name (optional)</label>
          <input id="name" name="name" type="text" autoComplete="name" />
        </div>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" autoComplete="username" required />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required />
        </div>
        <div className="field">
          <label htmlFor="confirmPassword">Confirm password</label>
          <input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
          />
        </div>

        <button type="submit" className="btn btn--full">
          Create account
        </button>

        <p style={{ fontSize: "0.875rem", textAlign: "center", color: "var(--ink-muted)" }}>
          Already have an account?{" "}
          <Link href={`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`} style={{ color: "var(--gold)" }}>
            Log in
          </Link>
        </p>
      </form>
    </div>
  );
}
