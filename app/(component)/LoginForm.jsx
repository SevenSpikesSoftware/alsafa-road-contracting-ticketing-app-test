"use client";

import { useState } from "react";
import { useAuth } from "../contexts/AuthContext";

const LoginForm = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const result = await login(email, password);

    if (!result.success) {
      setError(result.message);
    }

    setLoading(false);
  };

  return (
    <div className="flex justify-center items-center min-h-screen bg-page">
      <form
        className="bg-card p-8 rounded-lg shadow-lg w-96"
        onSubmit={handleSubmit}
      >
        <h2 className="text-2xl mb-6 text-center text-default-text">
          Alsafa Road Contracting Ticketing
        </h2>
        <h3 className="text-lg mb-6 text-center text-default-text">Login</h3>

        {error && (
          <div className="bg-red-500 text-white p-3 rounded mb-4">{error}</div>
        )}

        <div className="mb-4">
          <label className="block mb-2 text-default-text">Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="w-full p-2 rounded bg-white text-black"
            placeholder="Enter your email"
          />
        </div>

        <div className="mb-6">
          <label className="block mb-2 text-default-text">Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="w-full p-2 rounded bg-white text-black"
            placeholder="Enter your password"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-blue-accent hover:bg-blue-accent-hover text-white p-2 rounded transition-colors"
        >
          {loading ? "Logging in..." : "Login"}
        </button>

        <div className="mt-4 text-sm text-default-text">
          <p>Demo accounts:</p>
          <p>Admin: admin@alsafa.com / password123</p>
          <p>Engineer: engineer@alsafa.com / password123</p>
          <p>User: user@alsafa.com / password123</p>
        </div>
      </form>
    </div>
  );
};

export default LoginForm;
