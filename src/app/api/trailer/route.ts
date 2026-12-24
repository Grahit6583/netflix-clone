
import { NextResponse } from "next/server";

const TMDB_BASE_URL = "https://api.themoviedb.org/3";

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);

        const id = searchParams.get("id");
        const mediaType = searchParams.get("mediaType");

        // Validate the movie or TV show ID.
        if (!id || !/^\d+$/.test(id)) {
            return NextResponse.json(
                { error: "A valid TMDB ID is required." },
                { status: 400 }
            );
        }

        // Validate the media type.
        if (mediaType !== "movie" && mediaType !== "tv") {
            return NextResponse.json(
                { error: "mediaType must be either movie or tv." },
                { status: 400 }
            );
        }

        const tmdbToken = process.env.TMDB_ACCESS_TOKEN;

        if (!tmdbToken) {
            return NextResponse.json(
                { error: "TMDB API credentials are not configured." },
                { status: 500 }
            );
        }

        const response = await fetch(
            `${TMDB_BASE_URL}/${mediaType}/${id}/videos?language=en-US`,
            {
                headers: {
                    Authorization: `Bearer ${tmdbToken}`,
                    accept: "application/json",
                },
                next: { revalidate: 3600 },
            }
        );

        if (!response.ok) {
            return NextResponse.json(
                { error: "Failed to fetch videos from TMDB." },
                { status: response.status }
            );
        }

        const data = await response.json();

        // Prefer an official YouTube trailer.

        type TMDBVideo = {
            key: string;
            name: string;
            site: string;
            type: string;
            official: boolean;
        };

        const videos: TMDBVideo[] = Array.isArray(data.results)
            ? data.results
            : [];

        const youtubeVideos = videos.filter(
            (video) => video.site === "YouTube" && video.key
        );

        // Priority:
        // 1. Official Trailer
        // 2. Any Trailer
        // 3. Official Teaser
        // 4. Any Teaser
        const trailer =
            youtubeVideos.find(
                (video) => video.type === "Trailer" && video.official
            ) ??
            youtubeVideos.find(
                (video) => video.type === "Trailer"
            ) ??
            youtubeVideos.find(
                (video) => video.type === "Teaser" && video.official
            ) ??
            youtubeVideos.find(
                (video) => video.type === "Teaser"
            );


        if (!trailer) {
            return NextResponse.json(
                { error: "No YouTube trailer is available for this title." },
                { status: 404 }
            );
        }

        return NextResponse.json({
            id,
            mediaType,
            trailer: {
                key: trailer.key,
                name: trailer.name,
                site: trailer.site,
                type: trailer.type,
                official: trailer.official,
            },
        });
    } catch (error) {
        console.error("Trailer API error:", error);

        return NextResponse.json(
            { error: "Something went wrong while fetching the trailer." },
            { status: 500 }
        );
    }
}
