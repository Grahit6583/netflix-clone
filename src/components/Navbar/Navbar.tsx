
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

    useEffect(() => {
        async function loadTheme() {
            const { data: { user } } = await supabase.auth.getUser();

            if (!user) return;

            const { data, error } = await supabase
                .from("user_preferences")
                .select("theme")
                .eq("user_id", user.id)
                .maybeSingle();

            if (error) {
                console.error(error.message);
                return;
            }

            const savedTheme: Theme = data?.theme === "light" ? "light" : "dark";

            setTheme(savedTheme);
            document.documentElement.setAttribute("data-theme", savedTheme);
        }

        loadTheme();
    }, []);

    async function handleThemeToggle() {
        const newTheme: Theme = theme === "dark" ? "light" : "dark";

        const { data: { user } } = await supabase.auth.getUser();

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

        if (error) {
            console.error("Theme update failed:", error.message);
            return;
        }

        setTheme(newTheme);
        document.documentElement.setAttribute("data-theme", newTheme);
    }

    return (
        <nav className="main-navbar">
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

                <LogoutButton />
            </div>
        </nav>
    );
}
