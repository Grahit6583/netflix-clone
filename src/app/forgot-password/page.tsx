
"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const supabase = createClient();

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();

    setLoading(true);
    setMessage("");
    console.log("Reset redirect:", "http://192.168.29.45:3000/auth/callback?next=/reset-password");
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
  redirectTo: "http://192.168.29.45:3000/auth/callback?next=/reset-password",
});

    setLoading(false);

    if (error) {
      setMessage(error.message);
      return;
    }

    setMessage(
      "If an account exists with this email, a password reset link will be sent."
    );
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#141414] px-4 text-white">
      <div className="w-full max-w-md rounded-md bg-black/80 p-10">

        <h1 className="mb-3 text-3xl font-bold">
          Forgot Password?
        </h1>

        <p className="mb-8 text-gray-400">
          Enter your registered email address.
          We'll send you a link to reset your password.
        </p>

        <form onSubmit={handleReset} className="space-y-5">

          <input
            type="email"
            required
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded bg-[#333] px-4 py-4 outline-none"
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded bg-red-600 py-3 font-bold hover:bg-red-700 disabled:opacity-50"
          >
            {loading ? "Sending..." : "Send Reset Link"}
          </button>

        </form>

        {message && (
          <p className="mt-5 text-sm text-gray-300">
            {message}
          </p>
        )}

        <Link
          href="/"
          className="mt-8 inline-block text-gray-400 hover:text-white"
        >
          ← Back to Sign In
        </Link>

      </div>
    </main>
  );
}
