import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import { Alert } from "../components/Helpers";

const Auth = () => {
  const { login, register, user } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const [mode, setMode] = useState(
    params.get("mode") === "register" ? "register" : "login"
  );

  const [role, setRole] = useState("STUDENT");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (params.get("expired")) {
      setError("Your session expired. Please sign in again.");
    }
  }, [params]);

  // Already signed in? Don't show the form again.
  useEffect(() => {
    if (user) {
      navigate(user.role === "ADMIN" ? "/admin" : "/student", {
        replace: true
      });
    }
  }, [user, navigate]);

  const switchMode = (next) => {
    setMode(next);
    setError("");
    setSuccess("");
    setPassword("");
    setConfirm("");
  };

  const handleLogin = async (event) => {
    event.preventDefault();
    setError("");
    setBusy(true);

    try {
      const account = await login(email.trim(), password, role);

      if (account.role === "ADMIN") {
        navigate("/admin", { replace: true });
      } else {
        // No profile yet means no eligibility can be calculated,
        // so send them straight to the profile form.
        navigate(account.profileCompleted ? "/student" : "/student/profile", {
          replace: true
        });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    setBusy(true);

    try {
      await register(email.trim(), password);

      setSuccess("Account created. You can sign in now.");
      setPassword("");
      setConfirm("");
      setMode("login");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <h1>CPMS</h1>
        <p className="muted small">
          College Placement Management System
        </p>

        <div className="tabs" style={{ marginTop: "1.2rem" }}>
          <button
            type="button"
            className={mode === "login" ? "on" : ""}
            onClick={() => switchMode("login")}
          >
            Sign in
          </button>
          <button
            type="button"
            className={mode === "register" ? "on" : ""}
            onClick={() => switchMode("register")}
          >
            Register
          </button>
        </div>

        <Alert kind="error">{error}</Alert>
        <Alert kind="ok">{success}</Alert>

        {mode === "login" ? (
          <form onSubmit={handleLogin}>
            <div className="field">
              <label htmlFor="role">I am a</label>
              <select
                id="role"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              >
                <option value="STUDENT">Student</option>
                <option value="ADMIN">Placement Department</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="email">College email</label>
              <input
                id="email"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <button className="btn" style={{ width: "100%" }} disabled={busy}>
              {busy ? "Signing in…" : "Sign in"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegister}>
            <div className="alert info">
              Registration is open only to students whose email the placement
              department has already uploaded.
            </div>

            <div className="field">
              <label htmlFor="remail">College email</label>
              <input
                id="remail"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="rpassword">Password</label>
              <input
                id="rpassword"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="rconfirm">Confirm password</label>
              <input
                id="rconfirm"
                type="password"
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                required
              />
            </div>

            <button className="btn" style={{ width: "100%" }} disabled={busy}>
              {busy ? "Creating account…" : "Create account"}
            </button>
          </form>
        )}

        <p className="small muted center" style={{ marginTop: "1.2rem" }}>
          <Link to="/">Back to home</Link>
        </p>
      </div>
    </div>
  );
};

export default Auth;
