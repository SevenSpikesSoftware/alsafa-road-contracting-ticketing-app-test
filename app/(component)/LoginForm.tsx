"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import AuthShell, { Mark } from "./AuthShell";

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
    if (!result.success)
      setError(result.message || "That email and password did not match.");
    setLoading(false);
  };

  return (
    <AuthShell>
      <Mark className="lg:hidden" />
      <h1 className="display mt-6 text-3xl lg:mt-0">Sign in</h1>
      <p className="mt-2 text-base text-gray-600">
        Use your Seven Spikes work email or employee ID.
      </p>

      <form
        className="mt-8 space-y-5"
        onSubmit={handleSubmit}
        noValidate={false}
      >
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
            placeholder="name@sevenspikes.ae"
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
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="btn h-12 w-full text-base"
        >
          {loading ? (
            <>
              <span
                className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
                aria-hidden
              />
              Signing in...
            </>
          ) : (
            "Sign in"
          )}
        </button>
      </form>

      <p className="mt-6 text-sm text-gray-600">
        New here?{" "}
        <Link
          href="/register"
          className="font-medium text-blue-700 hover:underline"
        >
          Create an account
        </Link>
      </p>
    </AuthShell>
  );
};

export default LoginForm;
