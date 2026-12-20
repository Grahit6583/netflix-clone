"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import "./logoutButton.css";

const supabase = createClient();

export default function LogoutButton() {
    const router = useRouter();

    async function handleLogout() {
        const { error } = await supabase.auth.signOut();

        if (error) {
            console.error("Logout failed:", error.message);
            return;
        }

        router.replace("/");
    }

    return (
        <button className="logout-button" onClick={handleLogout}>
            Logout
        </button>
    );
}
