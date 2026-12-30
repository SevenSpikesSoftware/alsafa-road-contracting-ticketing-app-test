"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AuthShell, { Mark } from "../(component)/AuthShell";

const RegisterPage = () => {
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const router = useRouter();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok)
        throw new Error(data.message || "The account could not be created.");
      setDone(true);
      setTimeout(() => router.push("/login"), 2500);
    } catch (err: any) {
      setError(
        err.message === "Failed to fetch"
          ? "No connection. Check your network and try again."
          : err.message,
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell>
      <Mark className="lg:hidden" />
      <h1 className="display mt-6 text-3xl lg:mt-0">Create an account</h1>
      <p className="mt-2 text-base text-gray-600">
        You can report problems straight away. An administrator can give you
        engineer access later.
      </p>

      {done ? (
        <div className="mt-8">
          <p className="alert-success" role="status">
            Account created. Taking you to sign in...
          </p>
          <Link href="/login" className="btn mt-4 h-12 w-full text-base">
            Sign in now
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-8 space-y-5">
          {error && (
            <p className="alert-error" role="alert">
              {error}
            </p>
          )}
          <div>
            <label htmlFor="name">Full name</label>
            <input
              id="name"
              name="name"
              autoComplete="name"
              value={form.name}
              onChange={handleChange}
              required
            />
          </div>
          <div>
            <label htmlFor="email">Work email</label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              inputMode="email"
              placeholder="name@sevenspikes.ae"
              value={form.email}
              onChange={handleChange}
              required
            />
          </div>
          <div>
            <label htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              minLength={6}
              value={form.password}
              onChange={handleChange}
              required
            />
            <p className="hint">At least 6 characters.</p>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="btn h-12 w-full text-base"
          >
            {loading ? "Creating account..." : "Create account"}
          </button>
        </form>
      )}

      <p className="mt-6 text-sm text-gray-600">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-medium text-blue-700 hover:underline"
        >
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
};

export default RegisterPage;
