"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import MovieCard from "@/components/movieCard/MovieCard";
import { createClient } from "@/lib/supabase/client";
import Navbar from "@/components/Navbar/Navbar";
import "./recommendations.css";
import Link from "next/link";
import { useAppDispatch } from "@/lib/redux/hooks";
import { setRecommendations } from "@/lib/redux/features/recommendations/recommendationsSlice";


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

function isRecommendationResponse(value: unknown): value is RecommendationResponse {
  if (!value || typeof value !== "object") return false;

  const data = value as Record<string, unknown>;
  const isList = (items: unknown): items is AIRecommendation[] =>
    Array.isArray(items) &&
    items.every(
      (item) =>
        item !== null &&
        typeof item === "object" &&
        typeof (item as AIRecommendation).id === "number" &&
        typeof (item as AIRecommendation).title === "string" &&
        (item as AIRecommendation).posterPath !== undefined &&
        typeof (item as AIRecommendation).releaseDate === "string" &&
        typeof (item as AIRecommendation).rating === "number" &&
        typeof (item as AIRecommendation).reason === "string"
    );

  return (
    typeof data.mood === "string" &&
    isList(data.movies) &&
    isList(data.tvShows)
  );
}

export default function Recommendations() {
  const router = useRouter();
  const [movies, setMovies] = useState<Movie[]>([]);
  const [tvShows, setTvShows] = useState<TVShow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedMood, setSelectedMood] = useState<string | null>(null);
  const [aiRecommendations, setAiRecommendations] =
    useState<RecommendationResponse | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");
  const dispatch = useAppDispatch();

  const fetchAIRecommendations = useCallback(async (mood: string) => {
    try {
      setAiLoading(true);
      setAiError("");

      const response = await fetch("/api/recommendations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mood }),
      });

      const data: unknown = await response.json();

      if (!response.ok) {
        const message =
          data && typeof data === "object" &&
            typeof (data as Record<string, unknown>).error === "string"
            ? (data as Record<string, string>).error
            : "Unable to generate recommendations.";
        throw new Error(message);
      }

      if (!isRecommendationResponse(data)) {
        throw new Error("The recommendation service returned an unexpected response.");
      }

      setAiRecommendations(data);
      dispatch(setRecommendations(data));
    } catch (fetchError) {
      console.error("AI recommendation error:", fetchError);
      setAiError(
        fetchError instanceof Error
          ? fetchError.message
          : "Unable to generate recommendations. Please try again."
      );
    } finally {
      setAiLoading(false);
    }
  }, [dispatch]);

  useEffect(() => {
    let active = true;

    async function fetchMood() {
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

        const { data, error: preferenceError } = await supabase
          .from("user_preferences")
          .select("current_mood")
          .eq("user_id", user.id)
          .maybeSingle();

        if (preferenceError) throw preferenceError;

        if (active) {
          setSelectedMood(data?.current_mood ?? null);
          if (data?.current_mood) {
            void fetchAIRecommendations(data.current_mood);
          }
        }
      } catch (fetchError) {
        console.error("Error fetching user mood:", fetchError);
        if (active) setAiError("Unable to load your saved mood. Please try again.");
      }
    }

    void fetchMood();

    return () => {
      active = false;
    };
  }, [router, fetchAIRecommendations]);

  useEffect(() => {
    let active = true;

    async function fetchContent() {
      try {
        const [movieResponse, tvResponse] = await Promise.all([
          fetch("/api/movies"),
          fetch("/api/tv"),
        ]);

        if (!movieResponse.ok || !tvResponse.ok) {
          throw new Error("Unable to fetch movies and TV shows.");
        }

        const [movieData, tvData] = await Promise.all([
          movieResponse.json(),
          tvResponse.json(),
        ]);

        if (active) {
          setMovies(Array.isArray(movieData.results) ? movieData.results : []);
          setTvShows(Array.isArray(tvData.results) ? tvData.results : []);
        }
      } catch (fetchError) {
        console.error("Content loading error:", fetchError);
        if (active) setError("Unable to load content. Please try again.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void fetchContent();

    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="recommendations-page">
      <Navbar />

      {selectedMood && (
        <section className="recommended-section">
          <h1>Recommended for your {selectedMood} mood</h1>

          <h2>Recommended Movies</h2>
          {aiLoading && <p>Generating movie recommendations...</p>}
          {aiError && (
            <div className="recommendation-error" role="alert">
              <p>{aiError}</p>
              <button type="button" onClick={() => void fetchAIRecommendations(selectedMood)}>
                Try again
              </button>
            </div>
          )}

          {aiRecommendations && (
            <div className="movie-row">
              {aiRecommendations.movies.map((movie) => (
                <Link
                  href={`/watch/movie/${movie.id}`}
                  className="ai-recommendation-card"
                  key={movie.id}
                >
                  {movie.posterPath ? (
                    <Image
                      src={`https://image.tmdb.org/t/p/w500${movie.posterPath}`}
                      alt={`movie.title poster`}
                      className="ai-movie-poster"
                      width={180}
                      height={270}
                      sizes="180px"
                      unoptimized
                    />
                  ) : (
                    <div className="ai-movie-poster poster-placeholder">
                      Poster unavailable
                    </div>
                  )}
                  <div className="ai-movie-info">
                    <h3>{movie.title}</h3>
                    <p>⭐ {movie.rating.toFixed(1)}</p>
                    <p>{movie.releaseDate || "Release date unavailable"}</p>
                    <p>{movie.reason}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}

          <h2>Recommended Web Series</h2>
          {aiRecommendations && (
            <div className="movie-row">
              {aiRecommendations.tvShows.map((show) => (
                <Link
  href={`/watch/tv/${show.id}`}
  className="ai-recommendation-card"
  key={show.id}
>
                  {show.posterPath ? (
                    <Image
                      src={`https://image.tmdb.org/t/p/w500${show.posterPath}`}
                      alt={`show.title poster`}
                      className="ai-movie-poster"
                      width={180}
                      height={270}
                      sizes="180px"
                      unoptimized
                    />
                  ) : (
                    <div className="ai-movie-poster poster-placeholder">
                      Poster unavailable
                    </div>
                  )}
                  <div className="ai-movie-info">
                    <h3>{show.title}</h3>
                    <p>⭐ {show.rating.toFixed(1)}</p>
                    <p>{show.releaseDate || "Release date unavailable"}</p>
                    <p>{show.reason}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      )}

      {loading && <p className="content-status">Loading content...</p>}
      {error && <p className="content-status" role="alert">{error}</p>}

      {!loading && !error && (
        <>
          <section>
            <h1>Latest Movies</h1>
            <div className="movie-row">
              {movies.map((movie) => (
                <MovieCard
                  key={movie.id}
                  id={movie.id}
                  mediaType="movie"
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
                  id={show.id}
                  mediaType="tv"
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
