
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
      `${TMDB_BASE_URL}/${mediaType}/${id}/recommendations?language=en-US&page=1`,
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
        { error: "Failed to fetch related content from TMDB." },
        { status: response.status }
      );
    }

    const data = await response.json();

    const recommendations = (data.results ?? [])
      .filter((item: { id: number }) =>
        Number.isInteger(item.id) && item.id > 0 && item.id !== Number(id)
      )
      .map((item: Record<string, unknown>) => ({
        id: item.id,
        title:
          mediaType === "movie" ? item.title : item.name,
        posterPath: item.poster_path ?? null,
        releaseDate:
          mediaType === "movie"
            ? item.release_date ?? ""
            : item.first_air_date ?? "",
        rating: item.vote_average ?? 0,
        overview: item.overview ?? "",
      }));

    return NextResponse.json({
      id: Number(id),
      mediaType,
      recommendations,
    });
  } catch (error) {
    console.error("Title recommendations API error:", error);

    return NextResponse.json(
      { error: "Something went wrong while fetching recommendations." },
      { status: 500 }
    );
  }
}
