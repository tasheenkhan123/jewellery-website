import { requestResetAction } from "./actions";

export const metadata = { title: "Reset Password — VESPER" };

export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ sent?: string }>;
}) {
  const { sent } = await searchParams;

  return (
    <div className="auth-shell">
      <form action={requestResetAction} className="auth-card">
        <div>
          <span className="label">VESPER</span>
          <h1 className="title" style={{ fontSize: "1.75rem", marginTop: "0.5rem" }}>
            Reset password
          </h1>
        </div>

        {sent ? (
          <p className="form-msg form-msg--ok" role="status">
            If an account exists for that email, a reset link is on its way.
          </p>
        ) : (
          <p style={{ fontSize: "0.9375rem" }}>
            Enter your account email and we&apos;ll send a link to reset your password.
          </p>
        )}

        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" autoComplete="username" required />
        </div>

        <button type="submit" className="btn btn--full">
          Send reset link
        </button>
      </form>
    </div>
  );
}
