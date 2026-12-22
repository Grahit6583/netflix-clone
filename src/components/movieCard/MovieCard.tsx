import Image from "next/image";
import "./MovieCard.css";
import Link from "next/link";

type MovieCardProps = {
  id: number;
  mediaType: "movie" | "tv";
  title: string;
  posterPath: string | null;
  releaseDate: string;
  rating: number;
};
const IMAGE_BASE_URL = "https://image.tmdb.org/t/p/w500";

export default function MovieCard({
  id,
  mediaType,
  title,
  posterPath,
  releaseDate,
  rating,
}: MovieCardProps) {
  const posterUrl = posterPath ? `${IMAGE_BASE_URL}${posterPath}` : null;

  return (
    <Link
      href={`/watch/${mediaType}/${id}`}
      className="movie-card"
    >
      {posterUrl ? (
        <Image
          src={posterUrl}
          alt={`${title} poster`}
          className="movie-poster"
          width={180}
          height={270}
          sizes="180px"
          unoptimized
        />
      ) : (
        <div
          className="movie-poster poster-placeholder"
          role="img"
          aria-label={`Poster unavailable for ${title}`}
        >
          <span>{title}</span>
        </div>
      )}

      <div className="movie-info">
        <h3>{title}</h3>
        <p>{releaseDate || "Release date unavailable"}</p>
        <p>⭐ {Number.isFinite(rating) ? rating.toFixed(1) : "N/A"}</p>
      </div>
    </Link>
  );
}
