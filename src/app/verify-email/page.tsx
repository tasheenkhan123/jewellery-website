import { confirmEmailAction } from "./actions";

export const metadata = { title: "Confirm Email — VESPER" };

const ERROR_COPY: Record<string, string> = {
  invalid: "That confirmation link is invalid or has expired. Request a new one from your account.",
};

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; error?: string }>;
}) {
  const { token, error } = await searchParams;
  const message = error ? ERROR_COPY[error] ?? "Something went wrong. Please try again." : null;

  return (
    <div className="auth-shell">
      <form action={confirmEmailAction} className="auth-card">
        <div>
          <span className="label">VESPER</span>
          <h1 className="title" style={{ fontSize: "1.75rem", marginTop: "0.5rem" }}>
            Confirm your email
          </h1>
        </div>

        {message ? (
          <p className="form-msg form-msg--error" role="alert">
            {message}
          </p>
        ) : (
          <p style={{ fontSize: "0.9375rem" }}>Confirm this is your email address to finish setting up your account.</p>
        )}

        <input type="hidden" name="token" value={token ?? ""} />

        <button type="submit" className="btn btn--full" disabled={!token}>
          Confirm email address
        </button>
      </form>
    </div>
  );
}
