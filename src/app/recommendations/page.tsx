
"use client";

import { useEffect, useState } from "react";
import MovieCard from "@/components/movieCard/MovieCard";
import LogoutButton from "@/components/LogoutButton/LogoutButton";
import { createClient } from "@/lib/supabase/client";
import Navbar from "@/components/Navbar/Navbar";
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

type AIRecommendation = {
    id: number;
    title: string;
    posterPath: string | null;
    releaseDate: string;
    rating: number;
    reason: string;
};

type RecommendationResponse = {
    mood: string;
    movies: AIRecommendation[];
    tvShows: AIRecommendation[];
};

const supabase = createClient();

export default function Recommendations() {
    const [movies, setMovies] = useState<Movie[]>([]);
    const [tvShows, setTvShows] = useState<TVShow[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [selectedMood, setSelectedMood] = useState<string | null>(null);
    const [aiRecommendations, setAiRecommendations] =
        useState<RecommendationResponse | null>(null);
    const [aiLoading, setAiLoading] = useState(false);

    const fetchAIRecommendations = async (mood: string) => {
        try {
            setAiLoading(true);

            const response = await fetch("/api/recommendations", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ mood }),
            });

            if (!response.ok) {
                throw new Error("Failed to generate AI recommendations");
            }

            const data: RecommendationResponse = await response.json();

            setAiRecommendations(data);
        } catch (error) {
            console.error("AI recommendation error:", error);
        } finally {
            setAiLoading(false);
        }
    };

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

            if (data?.current_mood) {
                fetchAIRecommendations(data.current_mood);
            }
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
            <Navbar />
            {selectedMood && (
                <section className="recommended-section">
                    <h1>Recommended for your {selectedMood} mood</h1>

                    <h2>Recommended Movies</h2>

                    {aiLoading && <p>Generating movie recommendations...</p>}

                    {aiRecommendations && (
                        <div className="movie-row">
                            {aiRecommendations.movies.map((movie) => (
                                <div
                                    className="ai-recommendation-card"
                                    key={movie.id}
                                >
                                    {movie.posterPath ? (
                                        <img
                                            src={`https://image.tmdb.org/t/p/w500${movie.posterPath}`}
                                            alt={movie.title}
                                            className="ai-movie-poster"
                                        />
                                    ) : (
                                        <div className="ai-movie-poster poster-placeholder">
                                            Poster unavailable
                                        </div>
                                    )}

                                    <div className="ai-movie-info">
                                        <h3>{movie.title}</h3>
                                        <p>⭐ {movie.rating.toFixed(1)}</p>
                                        <p>
                                            {movie.releaseDate ||
                                                "Release date unavailable"}
                                        </p>
                                        <p>{movie.reason}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    <h2>Recommended Web Series</h2>

                    {aiRecommendations && (
                        <div className="movie-row">
                            {aiRecommendations.tvShows.map((show) => (
                                <div
                                    className="ai-recommendation-card"
                                    key={show.id}
                                >
                                    {show.posterPath ? (
                                        <img
                                            src={`https://image.tmdb.org/t/p/w500${show.posterPath}`}
                                            alt={show.title}
                                            className="ai-movie-poster"
                                        />
                                    ) : (
                                        <div className="ai-movie-poster poster-placeholder">
                                            Poster unavailable
                                        </div>
                                    )}

                                    <div className="ai-movie-info">
                                        <h3>{show.title}</h3>
                                        <p>⭐ {show.rating.toFixed(1)}</p>
                                        <p>
                                            {show.releaseDate ||
                                                "Release date unavailable"}
                                        </p>
                                        <p>{show.reason}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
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
