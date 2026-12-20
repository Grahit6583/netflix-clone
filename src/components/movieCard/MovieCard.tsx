
import "./MovieCard.css";

type MovieCardProps = {
    title: string;
    posterPath: string | null;
    releaseDate: string;
    rating: number;
};

const IMAGE_BASE_URL = "https://image.tmdb.org/t/p/w500";

export default function MovieCard({
    title,
    posterPath,
    releaseDate,
    rating,
}: MovieCardProps) {
    const posterUrl = posterPath
        ? `${IMAGE_BASE_URL}${posterPath}`
        : "/no-poster.png";

    return (
        <div className="movie-card">
            {posterPath ? (
                <img src={posterUrl} alt={title} className="movie-poster" />
            ) : (
                <div className="movie-poster poster-placeholder">
                    <span>{title}</span>
                </div>
            )}

            <div className="movie-info">
                <h3>{title}</h3>
                <p>{releaseDate || "Release date unavailable"}</p>
                <p>⭐ {rating.toFixed(1)}</p>
            </div>
        </div>
    );
}
