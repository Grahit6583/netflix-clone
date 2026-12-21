"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Navbar from "@/components/Navbar/Navbar";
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

const supabase = createClient();

export default function MoodPage() {
  const router = useRouter();
  const [selectedMood, setSelectedMood] = useState<Mood | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadPreferences() {
      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError) throw authError;

        if (!user) {
          router.replace("/");
          return;
        }

        const { data, error: preferencesError } = await supabase
          .from("user_preferences")
          .select("current_mood")
          .eq("user_id", user.id)
          .maybeSingle();

        if (preferencesError) throw preferencesError;

        if (active && data) {
          setSelectedMood(data.current_mood as Mood | null);
        }
      } catch (loadError) {
        console.error("Failed to load user preferences:", loadError);
        if (active) setError("Unable to load your preferences. Please refresh.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadPreferences();

    return () => {
      active = false;
    };
  }, [router]);

  async function handleContinue(mood: Mood | null) {
    setSaving(true);
    setError("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (!user) {
        router.replace("/");
        return;
      }

      const { error: saveError } = await supabase
        .from("user_preferences")
        .upsert(
          {
            user_id: user.id,
            current_mood: mood,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "user_id" }
        );

      if (saveError) throw saveError;

      router.push("/recommendations");
    } catch (saveError) {
      console.error("Failed to save mood:", saveError);
      setError("Unable to save your mood. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="mood-loading">Loading your preferences...</div>;
  }

  return (
    <main className="mood-page">
      <Navbar />

      <section className="mood-content">
        <p className="mood-subtitle">YOUR ENTERTAINMENT, YOUR WAY</p>
        <h1>How are you feeling today?</h1>
        <p className="mood-description">
          Choose your mood and we&apos;ll find movies and shows that match it.
        </p>

        <div className="mood-grid">
          {moods.map((mood) => (
            <button
              key={mood.name}
              type="button"
              className={`mood-card ${selectedMood === mood.name ? "selected" : ""}`}
              onClick={() => setSelectedMood(mood.name)}
              aria-pressed={selectedMood === mood.name}
            >
              <span className="mood-emoji">{mood.emoji}</span>
              <span className="mood-name">
                {mood.name.charAt(0).toUpperCase() + mood.name.slice(1)}
              </span>
              <span className="mood-card-description">{mood.description}</span>
            </button>
          ))}
        </div>

        {error && <p className="mood-error" role="alert">{error}</p>}

        <div className="mood-actions">
          <button
            type="button"
            className="continue-button"
            disabled={!selectedMood || saving}
            onClick={() => handleContinue(selectedMood)}
          >
            {saving ? "Saving..." : "Find My Movies"}
          </button>

          <button
            type="button"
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
