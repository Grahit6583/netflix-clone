
"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import "./watch.css";
import Image from "next/image";
import Link from "next/link";
import { useAppSelector } from "@/lib/redux/hooks";
import type { RecommendationResponse } from "@/lib/redux/features/recommendations/recommendationsSlice";


type Trailer = {
  key: string;
  name: string;
  site: string;
  type: string;
  official: boolean;
};

type TitleDetails = {
  id: number;
  mediaType: "movie" | "tv";
  title: string;
  overview: string;
  rating: number;
  releaseDate: string;
  releaseYear: string | null;
};

type TrailerResponse = {
  trailer: Trailer;
};

export default function WatchPage() {
  const params = useParams<{ mediaType: string; id: string }>();

  const mediaType = params.mediaType;
  const id = params.id;

  const [trailer, setTrailer] = useState<Trailer | null>(null);
  const [details, setDetails] = useState<TitleDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const recommendations = useAppSelector(
    (state) => state.recommendations.data
  );

  useEffect(() => {
    async function fetchWatchData() {
      try {
        setLoading(true);
        setError("");

        if (
          !id ||
          !/^\d+$/.test(id) ||
          (mediaType !== "movie" && mediaType !== "tv")
        ) {
          throw new Error("Invalid movie or TV show URL.");
        }

        const query = `id=${encodeURIComponent(id)}&mediaType=${encodeURIComponent(mediaType)}`;

        const [trailerResponse, detailsResponse] = await Promise.all([
          fetch(`/api/trailer?${query}`),
          fetch(`/api/details?${query}`),
        ]);

        const trailerData = await trailerResponse.json();
        const detailsData = await detailsResponse.json();

        if (!trailerResponse.ok) {
          throw new Error(
            trailerData.error || "Unable to load trailer."
          );
        }

        if (!detailsResponse.ok) {
          throw new Error(
            detailsData.error || "Unable to load title details."
          );
        }

        setTrailer((trailerData as TrailerResponse).trailer);
        setDetails(detailsData);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong."
        );
      } finally {
        setLoading(false);
      }
    }

    fetchWatchData();
  }, [id, mediaType]);

  if (loading) {
    return <main className="watch-page"><p>Loading...</p></main>;
  }

  if (error || !trailer || !details) {
    return (
      <main className="watch-page">
        <p className="watch-error">
          {error || "Content could not be loaded."}
        </p>
      </main>
    );
  }

  return (
    <main className="watch-page">
      <section className="video-section">
        <div className="video-container">
          <iframe
            src={`https://www.youtube.com/embed/${trailer.key}?autoplay=1&rel=0`}
            title={`${details.title} trailer`}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        </div>
      </section>

      <section className="watch-details">
        <h1>{details.title}</h1>

        <div className="watch-meta">
          <span>{details.releaseYear || "Year unavailable"}</span>
          <span>⭐ {details.rating.toFixed(1)} / 10</span>
          <span>{mediaType === "movie" ? "Movie" : "TV Show"}</span>
        </div>

        <h2>Overview</h2>
        <p>{details.overview || "No overview available."}</p>
      </section>

      {recommendations && (
        <section className="watch-recommendations">
          <h2>Recommended Movies</h2>

          <div className="watch-recommendation-row">
            {recommendations.movies.map((movie) => (
              <Link
                href={`/watch/movie/${movie.id}`}
                className="watch-recommendation-card"
                key={movie.id}
              >
                {movie.posterPath ? (
                  <Image
                    src={`https://image.tmdb.org/t/p/w500${movie.posterPath}`}
                    alt={`${movie.title} poster`}
                    width={180}
                    height={270}
                    unoptimized
                  />
                ) : (
                  <div className="watch-poster-placeholder">
                    Poster unavailable
                  </div>
                )}

                <div>
                  <h3>{movie.title}</h3>
                  <p>⭐ {movie.rating.toFixed(1)}</p>
                  <p>{movie.releaseDate || "Release date unavailable"}</p>
                  <p>{movie.reason}</p>
                </div>
              </Link>
            ))}
          </div>

          <h2>Recommended Web Series</h2>

          <div className="watch-recommendation-row">
            {recommendations.tvShows.map((show) => (
              <Link
                href={`/watch/tv/${show.id}`}
                className="watch-recommendation-card"
                key={show.id}
              >
                {show.posterPath ? (
                  <Image
                    src={`https://image.tmdb.org/t/p/w500${show.posterPath}`}
                    alt={`${show.title} poster`}
                    width={180}
                    height={270}
                    unoptimized
                  />
                ) : (
                  <div className="watch-poster-placeholder">
                    Poster unavailable
                  </div>
                )}

                <div>
                  <h3>{show.title}</h3>
                  <p>⭐ {show.rating.toFixed(1)}</p>
                  <p>{show.releaseDate || "Release date unavailable"}</p>
                  <p>{show.reason}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

    </main>
  );
}
