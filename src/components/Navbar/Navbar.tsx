
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { FormEvent, KeyboardEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import LogoutButton from "@/components/LogoutButton/LogoutButton";
import "./navbar.css";

type Theme = "dark" | "light";

const supabase = createClient();

export default function Navbar() {
  const router = useRouter();

  const [theme, setTheme] = useState<Theme>("dark");
  const [themeLoading, setThemeLoading] = useState(false);

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    let active = true;

    async function loadTheme() {
      try {
        const {
          data: { user },
          error,
        } = await supabase.auth.getUser();

        // No session? Keep the default local theme.
        if (error || !user) return;

        const { data, error: preferenceError } = await supabase
          .from("user_preferences")
          .select("theme")
          .eq("user_id", user.id)
          .maybeSingle();

        if (preferenceError) {
          console.error("Unable to load saved theme:", preferenceError.message);
          return;
        }

        const savedTheme: Theme =
          data?.theme === "light" ? "light" : "dark";

        if (active) {
          setTheme(savedTheme);
          document.documentElement.dataset.theme = savedTheme;
        }
      } catch (error) {
        console.error("Unable to load theme:", error);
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

    // Apply theme immediately, even without a login session.
    setTheme(newTheme);
    document.documentElement.dataset.theme = newTheme;

    setThemeLoading(true);

    try {
      const {
        data: { user },
        error,
      } = await supabase.auth.getUser();

      // A guest can still use the theme toggle.
      if (error || !user) return;

      const { error: updateError } = await supabase
        .from("user_preferences")
        .upsert(
          {
            user_id: user.id,
            theme: newTheme,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "user_id" }
        );

      if (updateError) {
        console.error("Unable to save theme:", updateError.message);
      }
    } catch (error) {
      console.error("Theme update failed:", error);
    } finally {
      setThemeLoading(false);
    }
  }

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedQuery = searchQuery.trim();

    if (!trimmedQuery) return;

    router.push(`/search?query=${encodeURIComponent(trimmedQuery)}`);
    setIsSearchOpen(false);
  }

  function handleSearchKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setIsSearchOpen(false);
      setSearchQuery("");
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

        {isSearchOpen && (
          <form
            className="navbar-search-form"
            onSubmit={handleSearchSubmit}
          >
            <input
              type="search"
              className="navbar-search-input"
              placeholder="Search movies or TV shows..."
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              onKeyDown={handleSearchKeyDown}
              autoFocus
            />
          </form>
        )}

        <button
          type="button"
          className="navbar-search-button"
          onClick={() => {
            setIsSearchOpen((previous) => !previous);
            setSearchQuery("");
          }}
          aria-label={isSearchOpen ? "Close search" : "Open search"}
        >
          {isSearchOpen ? "✕" : "⌕"}
        </button>

        <button
          type="button"
          className="theme-toggle"
          onClick={handleThemeToggle}
          disabled={themeLoading}
          aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
        >
          {theme === "dark" ? "☀️ Light" : "🌙 Dark"}
        </button>

        <LogoutButton />
      </div>
    </nav>
  );
}
