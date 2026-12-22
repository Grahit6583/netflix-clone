import { NextResponse } from "next/server";

const TMDB_BASE_URL = "https://api.themoviedb.org/3";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);

    const id = searchParams.get("id");
    const mediaType = searchParams.get("mediaType");

    if (!id || !/^\d+$/.test(id)) {
      return NextResponse.json(
        { error: "A valid TMDB ID is required." },
        { status: 400 }
      );
    }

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
      `${TMDB_BASE_URL}/${mediaType}/${id}?language=en-US`,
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
        { error: "Failed to fetch title details from TMDB." },
        { status: response.status }
      );
    }

    const data = await response.json();

    const releaseDate =
      mediaType === "movie" ? data.release_date : data.first_air_date;

    return NextResponse.json({
      id: data.id,
      mediaType,
      title: mediaType === "movie" ? data.title : data.name,
      overview: data.overview,
      rating: data.vote_average,
      releaseDate,
      releaseYear: releaseDate ? releaseDate.substring(0, 4) : null,
    });
  } catch (error) {
    console.error("Details API error:", error);

    return NextResponse.json(
      { error: "Something went wrong while fetching title details." },
      { status: 500 }
    );
  }
}