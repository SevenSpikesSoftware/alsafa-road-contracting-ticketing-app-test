"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import AuthShell, { Mark } from "./AuthShell";

const DEMO = [
  { role: "Administrator", email: "Emmanuel.Lim@alsafa.com" },
  { role: "Engineer", email: "engineer@alsafa.com" },
  { role: "Staff member", email: "user@alsafa.com" },
];

const LoginForm: React.FC = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { login } = useAuth();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    const result = await login(email, password);
    if (!result.success) setError(result.message || "That email and password did not match.");
    setLoading(false);
  };

  return (
    <AuthShell>
      <Mark className="lg:hidden" />
      <h1 className="display mt-6 text-3xl lg:mt-0">Sign in</h1>
      <p className="mt-2 text-base text-gray-600">Use your Al Safa work email.</p>

      <form className="mt-8 space-y-5" onSubmit={handleSubmit} noValidate={false}>
        {error && (
          <p className="alert-error" role="alert">
            {error}
          </p>
        )}

        <div>
          <label htmlFor="email">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@alsafa.com"
          />
        </div>

        <div>
          <label htmlFor="password">Password</label>
          <div className="relative">
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="!pr-12"
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              className="absolute bottom-0 right-0 flex h-11 w-11 items-center justify-center text-gray-400 hover:text-gray-700"
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <button type="submit" disabled={loading} className="btn h-12 w-full text-base">
          {loading ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden />
              Signing in...
            </>
          ) : (
            "Sign in"
          )}
        </button>
      </form>

      <p className="mt-6 text-sm text-gray-600">
        New here?{" "}
        <Link href="/register" className="font-medium text-blue-700 hover:underline">
          Create an account
        </Link>
      </p>

      <details className="group mt-10 border-t border-gray-100 pt-6">
        <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-medium text-gray-700 marker:hidden">
          Try a demo account
          <span className="text-gray-400 transition-transform group-open:rotate-45" aria-hidden>
            +
          </span>
        </summary>
        <p className="mt-2 text-sm text-gray-500">Tap one to fill in the form. The password is password123.</p>
        <ul className="mt-3 space-y-1">
          {DEMO.map((d) => (
            <li key={d.email}>
              <button
                type="button"
                onClick={() => {
                  setEmail(d.email);
                  setPassword("password123");
                  setError("");
                }}
                className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left transition-colors hover:bg-gray-50"
              >
                <span className="truncate text-sm text-gray-900">{d.email}</span>
                <span className="shrink-0 text-xs text-gray-500">{d.role}</span>
              </button>
            </li>
          ))}
        </ul>
      </details>
    </AuthShell>
  );
};

export default LoginForm;
