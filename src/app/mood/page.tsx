
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import "./mood.css";

type Mood =
  | "happy"
  | "sad"
  | "stressed"
  | "relaxed"
  | "romantic"
  | "adventurous"
  | "bored"
  | "focused";

const moods: { name: Mood; emoji: string; description: string }[] = [
  { name: "happy", emoji: "😊", description: "Something cheerful" },
  { name: "sad", emoji: "😔", description: "Something comforting" },
  { name: "stressed", emoji: "😫", description: "Escape and unwind" },
  { name: "relaxed", emoji: "😌", description: "Take it easy" },
  { name: "romantic", emoji: "❤️", description: "Love is in the air" },
  { name: "adventurous", emoji: "🤩", description: "Excitement and action" },
  { name: "bored", emoji: "🥱", description: "Surprise me!" },
  { name: "focused", emoji: "🧠", description: "Something thought-provoking" },
];

export default function MoodPage() {
  const router = useRouter();
  const supabase = createClient();

  const [selectedMood, setSelectedMood] = useState<Mood | null>(null);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadPreferences() {
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/");
        return;
      }

      const { data, error } = await supabase
        .from("user_preferences")
        .select("current_mood, theme")
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) {
        setError(error.message);
      } else if (data) {
        setSelectedMood(data.current_mood as Mood | null);
        setTheme(data.theme);
      }

      setLoading(false);
    }

    loadPreferences();
  }, [router, supabase]);

  async function handleContinue(mood: Mood | null) {
    setSaving(true);
    setError("");

    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      router.replace("/");
      return;
    }

    const { error } = await supabase
      .from("user_preferences")
      .upsert(
        {
          user_id: user.id,
          current_mood: mood,
          theme,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" }
      );

    setSaving(false);

    if (error) {
      setError(error.message);
      return;
    }

    router.push("/recommendations");
  }

  async function handleThemeToggle() {
    const newTheme = theme === "dark" ? "light" : "dark";

    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return;

    const { error } = await supabase
      .from("user_preferences")
      .upsert(
        {
          user_id: user.id,
          current_mood: selectedMood,
          theme: newTheme,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" }
      );

    if (error) {
      setError(error.message);
      return;
    }

    setTheme(newTheme);
  }

  if (loading) {
    return <div className="mood-loading">Loading your preferences...</div>;
  }

  return (
    <main className={`mood-page ${theme === "dark" ? "theme-dark" : "theme-light"}`}>
      <nav className="mood-navbar">
        <Link href="/recommendations" className="netflix-logo">
          NETFLIX
        </Link>

        <div className="nav-links">
          <Link href="/recommendations">Home</Link>
          <Link href="/profile">Profile</Link>
          <Link href="/settings">Settings</Link>

          <button className="theme-toggle" onClick={handleThemeToggle}>
            {theme === "dark" ? "☀️ Light" : "🌙 Dark"}
          </button>
        </div>
      </nav>

      <section className="mood-content">
        <p className="mood-subtitle">YOUR ENTERTAINMENT, YOUR WAY</p>
        <h1>How are you feeling today?</h1>
        <p className="mood-description">
          Choose your mood and we'll find movies and shows that match it.
        </p>

        <div className="mood-grid">
          {moods.map((mood) => (
            <button
              key={mood.name}
              className={`mood-card ${
                selectedMood === mood.name ? "selected" : ""
              }`}
              onClick={() => setSelectedMood(mood.name)}
              aria-pressed={selectedMood === mood.name}
            >
              <span className="mood-emoji">{mood.emoji}</span>
              <span className="mood-name">
                {mood.name.charAt(0).toUpperCase() + mood.name.slice(1)}
              </span>
              <span className="mood-card-description">
                {mood.description}
              </span>
            </button>
          ))}
        </div>

        {error && <p className="mood-error">{error}</p>}

        <div className="mood-actions">
          <button
            className="continue-button"
            disabled={!selectedMood || saving}
            onClick={() => handleContinue(selectedMood)}
          >
            {saving ? "Saving..." : "Find My Movies"}
          </button>

          <button
            className="skip-button"
            disabled={saving}
            onClick={() => handleContinue(null)}
          >
            Skip for now
          </button>
        </div>
      </section>
    </main>
  );
}
