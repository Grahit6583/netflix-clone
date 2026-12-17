
"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function Signup() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const supabase = createClient();

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage("");

    if (password !== confirmPassword) {
      setMessage("Passwords do not match.");
      return;
    }

    if (password.length < 8) {
      setMessage("Password must contain at least 8 characters.");
      return;
    }

    setLoading(true);

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: name,
        },
      },
    });

    setLoading(false);

    if (error) {
      setMessage(error.message);
      return;
    }

    if (data.session) {
      setMessage("Account created successfully!");
    } else {
      setMessage(
        "Account created! Please check your email to confirm your account."
      );
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#141414] px-4 text-white">
      <div className="w-full max-w-md rounded-md bg-black/80 p-10">

        <h1 className="mb-8 text-3xl font-bold">
          Create Account
        </h1>

        <form onSubmit={handleSignup} className="space-y-5">

          <input
            type="text"
            required
            placeholder="Full Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded bg-[#333] px-4 py-4 outline-none"
          />

          <input
            type="email"
            required
            placeholder="Email Address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded bg-[#333] px-4 py-4 outline-none"
          />

          <input
            type="password"
            required
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded bg-[#333] px-4 py-4 outline-none"
          />

          <input
            type="password"
            required
            placeholder="Confirm Password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full rounded bg-[#333] px-4 py-4 outline-none"
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded bg-red-600 py-3 font-bold hover:bg-red-700 disabled:opacity-50"
          >
            {loading ? "Creating Account..." : "Sign Up"}
          </button>

        </form>

        {message && (
          <p className="mt-5 text-sm text-gray-300">
            {message}
          </p>
        )}

        <p className="mt-8 text-gray-400">
          Already have an account?{" "}
          <Link href="/" className="text-white hover:underline">
            Sign In
          </Link>
        </p>

      </div>
    </main>
  );
}
