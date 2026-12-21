"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar/Navbar";
import { createClient } from "@/lib/supabase/client";
import "./profile.css";

const supabase = createClient();

type Profile = {
  email: string;
  fullName: string;
};

export default function ProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        const { data, error: authError } = await supabase.auth.getUser();

        if (authError) throw authError;

        if (!data.user) {
          router.replace("/");
          return;
        }

        if (active) {
          setProfile({
            email: data.user.email ?? "Email unavailable",
            fullName:
              typeof data.user.user_metadata?.full_name === "string"
                ? data.user.user_metadata.full_name
                : "Not provided",
          });
        }
      } catch (loadError) {
        console.error("Unable to load profile:", loadError);
        if (active) setError("Unable to load your profile. Please try again.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadProfile();

    return () => {
      active = false;
    };
  }, [router]);

  return (
    <main className="account-page">
      <Navbar />
      <section className="account-content">
        <h1>My Profile</h1>
        {loading && <p>Loading profile...</p>}
        {error && <p className="account-error" role="alert">{error}</p>}
        {profile && (
          <div className="account-panel">
            <div>
              <span className="account-label">Full name</span>
              <p>{profile.fullName}</p>
            </div>
            <div>
              <span className="account-label">Email address</span>
              <p>{profile.email}</p>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
