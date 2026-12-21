"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

const supabase = createClient();

export default function ResetPassword() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [recoveryVerified, setRecoveryVerified] = useState(false);

  useEffect(() => {
    let active = true;

    async function verifyExistingSession() {
      try {
        const hasRecoveryMarker = document.cookie
          .split("; ")
          .some((cookie) => cookie === "password_recovery=1");

        if (!hasRecoveryMarker) {
          if (active) setRecoveryVerified(false);
          return;
        }

        document.cookie =
          "password_recovery=; Max-Age=0; Path=/; SameSite=Lax";

        const { data, error } = await supabase.auth.getUser();

        if (error) {
          console.error("Unable to verify password recovery session:", error.message);
        }

        if (active && data.user) {
          setRecoveryVerified(true);
        }
      } finally {
        if (active) setCheckingSession(false);
      }
    }

    void verifyExistingSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (active && session && event === "PASSWORD_RECOVERY") {
        setRecoveryVerified(true);
        setCheckingSession(false);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const handleReset = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setMessage("");

    if (password.length < 8) {
      setMessage("Password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setMessage("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.auth.updateUser({ password });

      if (error) {
        setMessage(error.message);
        return;
      }

      setMessage("Password updated successfully!");
      setPassword("");
      setConfirmPassword("");
    } catch (error) {
      console.error("Password update failed:", error);
      setMessage("Unable to update your password. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (checkingSession) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#141414] px-4 text-white">
        <p>Verifying your reset link...</p>
      </main>
    );
  }

  if (!recoveryVerified) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#141414] px-4 text-white">
        <div className="max-w-md rounded-md bg-black/80 p-10">
          <h1 className="mb-4 text-2xl font-bold">Verify your reset link</h1>
          <p className="text-gray-400">
            This reset link is invalid, expired, or has already been used. Request a new one to continue.
          </p>
          <Link href="/forgot-password" className="mt-6 inline-block text-white underline">
            Request another link
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#141414] px-4 text-white">
      <div className="w-full max-w-md rounded-md bg-black/80 p-10">
        <h1 className="mb-3 text-3xl font-bold">Reset Password</h1>
        <p className="mb-8 text-gray-400">Enter your new password below.</p>

        <form onSubmit={handleReset} className="space-y-5">
          <input
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            placeholder="New Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded bg-[#333] px-4 py-4 outline-none"
          />

          <input
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            placeholder="Confirm New Password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full rounded bg-[#333] px-4 py-4 outline-none"
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded bg-red-600 py-3 font-bold hover:bg-red-700 disabled:opacity-50"
          >
            {loading ? "Updating..." : "Update Password"}
          </button>
        </form>

        {message && (
          <p role="status" aria-live="polite" className="mt-5 text-sm text-gray-300">
            {message}
          </p>
        )}

        {message === "Password updated successfully!" && (
          <Link href="/" className="mt-5 inline-block text-white underline">
            Go to Sign In
          </Link>
        )}
      </div>
    </main>
  );
}
