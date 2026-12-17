
"use client";

import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";

export default function Home() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const supabase = createClient();

  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [supabase]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      alert(error.message);
      return;
    }

    alert("Login successful!");
  };

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();

    if (error) {
      alert(error.message);
      return;
    }

    alert("Logged out successfully!");
  };

  if (loading) {
    return <p className="p-10 text-white">Checking session...</p>;
  }

  if (user) {
    return (
      <main className="min-h-screen bg-[#141414] p-10 text-white">
        <h1 className="text-3xl font-bold">
          Welcome, {user.email}
        </h1>

        <button
          onClick={handleLogout}
          className="mt-6 rounded bg-red-600 px-6 py-3"
        >
          Logout
        </button>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#141414] text-white">

      {/* Netflix Logo */}
      <header className="px-12 py-6">
        <h1 className="text-4xl font-extrabold text-red-600">
          NETFLIX
        </h1>
      </header>

      {/* Login Form */}
      <div className="flex justify-center px-4 py-10">
        <div className="w-full max-w-md rounded-md bg-black/80 px-10 py-12">

          <h2 className="mb-8 text-3xl font-bold">
            Sign In
          </h2>

          <form onSubmit={handleLogin} className="space-y-5">

            <input
              type="email"
              placeholder="Email or phone number"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded bg-[#333] px-4 py-4 outline-none"
            />

            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded bg-[#333] px-4 py-4 outline-none"
            />

            <button
              type="submit"
              className="w-full rounded bg-red-600 py-3 font-bold hover:bg-red-700"
            >
              Sign In
            </button>

            <div className="text-right">
              <a
                href="/forgot-password"
                className="text-sm text-gray-400 hover:text-white hover:underline"
              >
                Forgot password?
              </a>
            </div>

          </form>

          <p className="mt-8 text-gray-400">
            New to Netflix?{" "}
            <a href="/signup" className="cursor-pointer text-white hover:underline">
              Sign up now
            </a>
          </p>

        </div>
      </div>

    </main>
  );
}
