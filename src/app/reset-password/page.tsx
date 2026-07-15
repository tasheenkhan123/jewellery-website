import { resetPasswordAction } from "./actions";

export const metadata = { title: "Set New Password — VESPER" };

const ERROR_COPY: Record<string, string> = {
  "1": "Passwords must match and be at least 8 characters.",
  invalid: "That reset link is invalid or has expired. Request a new one.",
};

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; error?: string }>;
}) {
  const { token, error } = await searchParams;
  const message = error ? ERROR_COPY[error] ?? "Something went wrong. Please try again." : null;

  return (
    <div className="auth-shell">
      <form action={resetPasswordAction} className="auth-card">
        <div>
          <span className="label">VESPER</span>
          <h1 className="title" style={{ fontSize: "1.75rem", marginTop: "0.5rem" }}>
            Set new password
          </h1>
        </div>

        {message && (
          <p className="form-msg form-msg--error" role="alert">
            {message}
          </p>
        )}

        <input type="hidden" name="token" value={token ?? ""} />

        <div className="field">
          <label htmlFor="password">New password</label>
          <input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required />
        </div>
        <div className="field">
          <label htmlFor="confirmPassword">Confirm new password</label>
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
          Set password
        </button>
      </form>
    </div>
  );
}
