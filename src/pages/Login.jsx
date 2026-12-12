import { useState } from "react";
import { FileSpreadsheet, LockKeyhole } from "lucide-react";
import "./Login.css";

function Login({ authError = "", onAuthenticated }) {
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(authError);
  const [submitting, setSubmitting] = useState(false);

  const submitLogin = async (event) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ loginId, password }),
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Could not sign in.");
      }

      setPassword("");
      onAuthenticated(result.loginId);
    } catch (loginError) {
      setError(
        loginError instanceof Error
          ? loginError.message
          : "Could not connect to the login server."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="account-login-page">
      <section className="account-login-card" aria-labelledby="account-login-title">
        <div className="account-login-brand">
          <div className="account-login-brand-icon">
            <FileSpreadsheet size={25} aria-hidden="true" />
          </div>
          <div>
            <strong>Bill2Excel</strong>
            <small>Administrator sign in</small>
          </div>
        </div>

        <div className="account-login-icon">
          <LockKeyhole size={23} aria-hidden="true" />
        </div>
        <h1 id="account-login-title">Welcome back</h1>
        <p className="account-login-description">
          Sign in with your administrator login ID and password.
        </p>

        {error && (
          <p className="account-login-error" role="alert">
            {error}
          </p>
        )}

        <form onSubmit={submitLogin}>
          <label htmlFor="login-id">Login ID</label>
          <input
            id="login-id"
            name="username"
            type="text"
            autoComplete="username"
            value={loginId}
            onChange={(event) => setLoginId(event.target.value)}
            required
            disabled={submitting}
          />

          <label htmlFor="login-password">Password</label>
          <input
            id="login-password"
            name="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
            disabled={submitting}
          />

          <button type="submit" disabled={submitting || !loginId || !password}>
            {submitting ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <p className="account-login-footnote">
          This administrator account is configured on the server. Contact your
          administrator if you need access.
        </p>
      </section>
    </main>
  );
}

export default Login;
