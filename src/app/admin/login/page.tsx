import { loginAction } from "./actions";
import { tooManyAttemptsMessage } from "@/lib/rate-limit-message";

export const metadata = { title: "Admin Login — VESPER" };

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string; wait?: string }>;
}) {
  const { error, next, wait } = await searchParams;

  return (
    <div className="admin-login">
      <form action={loginAction} className="admin-login-card">
        <div>
          <span className="label">VESPER</span>
          <h1 className="title" style={{ fontSize: "1.75rem", marginTop: "0.5rem" }}>
            Admin
          </h1>
        </div>

        {error && (
          <p className="admin-msg admin-msg--error" role="alert">
            {error === "rate" ? tooManyAttemptsMessage(wait) : "Incorrect email or password."}
          </p>
        )}

        <input type="hidden" name="next" value={next || "/admin"} />

        <div className="admin-field">
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" autoComplete="username" required />
        </div>
        <div className="admin-field">
          <label htmlFor="password">Password</label>
          <input id="password" name="password" type="password" autoComplete="current-password" required />
        </div>

        <button type="submit" className="btn btn--full">
          Sign in
        </button>
      </form>
    </div>
  );
}
