"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import LogoutButton from "@/components/LogoutButton/LogoutButton";
import "./navbar.css";

const supabase = createClient();

type Theme = "dark" | "light";

export default function Navbar() {
  const [theme, setTheme] = useState<Theme>("dark");
  const [themeLoading, setThemeLoading] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadTheme() {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) return;

      const { data, error } = await supabase
        .from("user_preferences")
        .select("theme")
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) {
        console.error("Unable to load saved theme:", error.message);
        return;
      }

      const savedTheme: Theme = data?.theme === "light" ? "light" : "dark";

      if (active) {
        setTheme(savedTheme);
        document.documentElement.dataset.theme = savedTheme;
      }
    }

    void loadTheme();

    return () => {
      active = false;
    };
  }, []);

  async function handleThemeToggle() {
    if (themeLoading) return;

    const newTheme: Theme = theme === "dark" ? "light" : "dark";
    setThemeLoading(true);

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;
      if (!user) return;

      const { error } = await supabase
        .from("user_preferences")
        .upsert(
          {
            user_id: user.id,
            theme: newTheme,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "user_id" }
        );

      if (error) throw error;

      setTheme(newTheme);
      document.documentElement.dataset.theme = newTheme;
    } catch (error) {
      console.error("Theme update failed:", error);
    } finally {
      setThemeLoading(false);
    }
  }

  return (
    <nav className="main-navbar" aria-label="Main navigation">
      <Link href="/recommendations" className="netflix-logo">
        NETFLIX
      </Link>

      <div className="nav-links">
        <Link href="/recommendations">Home</Link>
        <Link href="/profile">Profile</Link>
        <Link href="/settings">Settings</Link>

        <button
          type="button"
          className="theme-toggle"
          onClick={handleThemeToggle}
          disabled={themeLoading}
          aria-label={\`Switch to \${theme === "dark" ? "light" : "dark"} theme\`}
        >
          {theme === "dark" ? "☀️ Light" : "🌙 Dark"}
        </button>

        <LogoutButton />
      </div>
    </nav>
  );
}
