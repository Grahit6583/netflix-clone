
"use client";

import "./search.css";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/Navbar/Navbar";

type SearchResult = {
  id: number;
  media_type: "movie" | "tv";
  title?: string;
  name?: string;
  poster_path: string | null;
  release_date?: string;
  first_air_date?: string;
  vote_average: number;
};

export default function SearchContent() {
  const searchParams = useSearchParams();
  const query = searchParams.get("query") || "";

  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function searchMovies() {
      if (!query.trim()) {
        setResults([]);
        setError("");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `/api/search?query=${encodeURIComponent(query)}`,
          { cache: "no-store" }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.error || `Search failed with status ${response.status}`
          );
        }

        if (active) {
          setResults(data.results || []);
        }
      } catch (error) {
        console.error("Search page error:", error);

        if (active) {
          setError(
            error instanceof Error
              ? error.message
              : "Unable to load search results."
          );
          setResults([]);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void searchMovies();

    return () => {
      active = false;
    };
  }, [query]);

  return (
    <>
      <Navbar />

      <main className="search-page">
        <h1>Search Results for "{query}"</h1>

        {loading && <p>Searching...</p>}

        {error && <p className="search-error">{error}</p>}

        {!loading && !error && !query.trim() && (
          <p>Enter a movie or TV show name to search.</p>
        )}

        {!loading && !error && query.trim() && results.length === 0 && (
          <p>No results found.</p>
        )}

        {!loading && !error && results.length > 0 && (
          <div className="search-results">
            {results.map((item) => {
              const title = item.title || item.name || "Untitled";
              const releaseDate =
                item.release_date || item.first_air_date || "";

              return (
                <Link
                  href={`/watch/${item.media_type}/${item.id}`}
                  className="search-result-card"
                  key={`${item.media_type}-${item.id}`}
                >
                  {item.poster_path ? (
                    <img
                      src={`https://image.tmdb.org/t/p/w500${item.poster_path}`}
                      alt={`${title} poster`}
                    />
                  ) : (
                    <div className="no-poster">
                      No poster available
                    </div>
                  )}

                  <h3>{title}</h3>

                  <p>
                    {item.media_type === "movie" ? "Movie" : "TV Series"}
                  </p>

                  <p>{releaseDate.slice(0, 4) || "Year unavailable"}</p>

                  <p>⭐ {item.vote_average.toFixed(1)}</p>
                </Link>
              );
            })}
          </div>
        )}
      </main>
    </>
  );
}
