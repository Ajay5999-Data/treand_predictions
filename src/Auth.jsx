import { useState } from "react";
import "./Auth.css";

const API_URL = "http://127.0.0.1:8000/auth";

function Auth({ onLogin }) {
  const [mode, setMode] = useState("login");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const isRegister = mode === "register";
      const endpoint = isRegister ? "/register" : "/login";

      const body = isRegister
        ? { username, email, password }
        : { username_or_email: username, password };

      const response = await fetch(`${API_URL}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Request failed");
      }

      if (isRegister) {
        setSuccess("Registration successful! Please login.");
        setMode("login");
        setPassword("");
        return;
      }

      if (!data.access_token) {
        throw new Error("Access token not received from server.");
      }

      const loggedInUsername = data.username || username;

      sessionStorage.setItem("fashion_token", data.access_token);
      sessionStorage.setItem("fashion_username", loggedInUsername);

      onLogin({
        username: loggedInUsername,
        token: data.access_token
      });
    } catch (err) {
      setError(err.message || "Unable to connect to server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-logo">
          <span>👗</span>
          <h1>Fashion AI</h1>
        </div>

        <h2>{mode === "login" ? "Welcome Back!" : "Create Account"}</h2>
        <p className="auth-subtitle">
          AI Fashion Trend Forecasting System
        </p>

        <form onSubmit={handleSubmit}>
          <label>
            {mode === "login" ? "Username or Email" : "Username"}
          </label>
          <input
            type="text"
            placeholder="Enter username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />

          {mode === "register" && (
            <>
              <label>Email Address</label>
              <input
                type="email"
                placeholder="Enter email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </>
          )}

          <label>Password</label>
          <input
            type="password"
            placeholder="Enter password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={6}
            required
          />

          {error && <div className="auth-error">{error}</div>}
          {success && <div className="auth-success">{success}</div>}

          <button className="auth-button" type="submit" disabled={loading}>
            {loading
              ? "Please wait..."
              : mode === "login"
                ? "Login"
                : "Create Account"}
          </button>
        </form>

        <div className="auth-switch">
          {mode === "login"
            ? "Don't have an account? "
            : "Already have an account? "}
          <button
            type="button"
            onClick={() => {
              setMode(mode === "login" ? "register" : "login");
              setError("");
              setSuccess("");
            }}
          >
            {mode === "login" ? "Sign Up" : "Login"}
          </button>
        </div>

        <div className="auth-footer">
          AI Powered Fashion Trend Forecasting
        </div>
      </div>
    </div>
  );
}

export default Auth;
