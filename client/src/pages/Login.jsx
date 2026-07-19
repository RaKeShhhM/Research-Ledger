import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(email, password);
      navigate("/dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 bg-ink-bg text-text-primary">
      <div className="bg-ink-surface border border-ink-border rounded p-9 w-full max-w-[380px] shadow-xl">
        <h1 className="font-display text-2xl font-semibold mb-1 text-text-primary">Welcome back</h1>
        <p className="text-text-muted text-sm mb-6">Log in to your research ledger.</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="email" className="text-xs font-medium text-text-muted">Email</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full bg-ink-bg border border-ink-border text-text-primary rounded-sm py-2.5 px-3 focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent transition-all"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="password" className="text-xs font-medium text-text-muted">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full bg-ink-bg border border-ink-border text-text-primary rounded-sm py-2.5 px-3 focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent transition-all"
            />
          </div>

          {error && <p className="text-danger text-xs font-medium">{error}</p>}

          <button
            className="w-full mt-2 bg-accent text-ink-bg rounded-sm py-2.5 px-4 font-semibold text-[15px] hover:bg-[#d9b661] disabled:bg-ink-surface-raised disabled:text-text-muted disabled:cursor-not-allowed transition-colors"
            type="submit"
            disabled={loading}
          >
            {loading ? "Logging in…" : "Log in"}
          </button>
        </form>

        <p className="mt-5 text-sm text-text-muted text-center">
          No account yet? <Link to="/register" className="text-accent hover:underline">Create one</Link>
        </p>
      </div>
    </div>
  );
}
