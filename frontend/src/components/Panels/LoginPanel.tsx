import { useState } from "react";
import { login, register, type AuthUser } from "../../api";
import { passwordStrength } from "../../passwordStrength";

type Mode = "login" | "register";

interface Props {
  setLoginOpen: (open: boolean) => void;
  onAuthed: (user: AuthUser) => void;
}

export default function LoginPanel({ setLoginOpen, onAuthed }: Props) {
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const isLogin = mode === "login";
  const strength = passwordStrength(password);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const user =
        mode === "login"
          ? await login(email, password)
          : await register(email, password, username);
      onAuthed(user);
      setLoginOpen(false);
    } catch (err: any) {
      console.log(err);
      const detail = err?.response?.data?.detail;
      setError(
        typeof detail === "string"
          ? detail
          : "Please enter a valid email and a password of at least 8 characters.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-overlay" onClick={() => setLoginOpen(false)}>
      <div
        className="login-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="login-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="login-header">
          <h2 id="login-title">
            {isLogin ? "Welcome back" : "Create account"}
          </h2>
          <button
            className="login-close"
            aria-label="Close"
            onClick={() => setLoginOpen(false)}
          >
            ✕
          </button>
        </div>

        <form className="login-form" onSubmit={handleSubmit}>
          <label htmlFor="login-email">Email</label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          {!isLogin && (
            <>
              <label htmlFor="login-username">Username (optional)</label>
              <input
                id="login-username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </>
          )}

          <label htmlFor="login-password">Password</label>
          <div className="login-password">
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete={isLogin ? "current-password" : "new-password"}
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              className="login-reveal"
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword((s) => !s)}
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>

          {!isLogin && password && (
            <div className="pw-meter" aria-live="polite">
              <div className="pw-bars" data-score={strength.score}>
                {[1, 2, 3].map((i) => (
                  <span
                    key={i}
                    className={i <= strength.score ? "filled" : ""}
                  />
                ))}
              </div>
              {(strength.label || strength.hint) && (
                <p className="pw-meter-text">
                  {strength.label}
                  {strength.hint ? ` — ${strength.hint}` : ""}
                </p>
              )}
            </div>
          )}

          {error && (
            <p className="login-error" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="login-submit"
            disabled={loading || (!isLogin && strength.score < 3)}
          >
            {loading ? (
              <span className="spinner" />
            ) : isLogin ? (
              "Log in"
            ) : (
              "Sign up"
            )}
          </button>
        </form>

        <button
          type="button"
          className="login-toggle"
          onClick={() => {
            setMode(isLogin ? "register" : "login");
            setError("");
          }}
        >
          {isLogin
            ? "Need an account? Sign up"
            : "Already have an account? Log in"}
        </button>
      </div>
    </div>
  );
}
