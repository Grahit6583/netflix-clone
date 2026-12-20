
"use client";

import { useEffect, useState } from "react";
import MovieCard from "@/components/movieCard/MovieCard";
import { createClient } from "@/lib/supabase/client";
import "./recommendations.css";

type Movie = {
    id: number;
    title: string;
    poster_path: string | null;
    release_date: string;
    vote_average: number;
};

type TVShow = {
    id: number;
    name: string;
    poster_path: string | null;
    first_air_date: string;
    vote_average: number;
};

export default function Recommendations() {
    const [movies, setMovies] = useState<Movie[]>([]);
    const [tvShows, setTvShows] = useState<TVShow[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const supabase = createClient();

    const [selectedMood, setSelectedMood] = useState<string | null>(null);

    useEffect(() => {
        async function fetchMood() {
            const {
                data: { user },
            } = await supabase.auth.getUser();

            if (!user) return;

            const { data, error } = await supabase
                .from("user_preferences")
                .select("current_mood")
                .eq("user_id", user.id)
                .maybeSingle();

            if (error) {
                console.error("Error fetching mood:", error.message);
                return;
            }

            setSelectedMood(data?.current_mood ?? null);
        }

        fetchMood();
    }, []);

    useEffect(() => {
        async function fetchContent() {
            try {
                const [movieResponse, tvResponse] = await Promise.all([
                    fetch("/api/movies"),
                    fetch("/api/tv"),
                ]);

                if (!movieResponse.ok || !tvResponse.ok) {
                    throw new Error("Failed to fetch content");
                }

                const movieData = await movieResponse.json();
                const tvData = await tvResponse.json();

                setMovies(movieData.results || []);
                setTvShows(tvData.results || []);
            } catch {
                setError("Unable to load content. Please try again.");
            } finally {
                setLoading(false);
            }
        }

        fetchContent();
    }, []);

    return (
        <main className="recommendations-page">
            {selectedMood && (
                <section className="recommended-section">
                    <h1>Recommended for your {selectedMood} mood</h1>

                    <h2>Recommended Movies</h2>

                    <h2>Recommended Web Series</h2>
                </section>
            )}
            {loading && <p>Loading content...</p>}

            {error && <p>{error}</p>}

            {!loading && !error && (
                <>
                    <section>
                        <h1>Latest Movies</h1>

                        <div className="movie-row">
                            {movies.map((movie) => (
                                <MovieCard
                                    key={movie.id}
                                    title={movie.title}
                                    posterPath={movie.poster_path}
                                    releaseDate={movie.release_date}
                                    rating={movie.vote_average}
                                />
                            ))}
                        </div>
                    </section>

                    <section>
                        <h1>Latest Web Series</h1>

                        <div className="movie-row">
                            {tvShows.map((show) => (
                                <MovieCard
                                    key={show.id}
                                    title={show.name}
                                    posterPath={show.poster_path}
                                    releaseDate={show.first_air_date}
                                    rating={show.vote_average}
                                />
                            ))}
                        </div>
                    </section>
                </>
            )}
        </main>
    );
}
