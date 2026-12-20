
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const today = new Date().toISOString().split("T")[0];

    const url = new URL("https://api.themoviedb.org/3/discover/tv");

    url.searchParams.set("language", "en-US");
    url.searchParams.set("sort_by", "first_air_date.desc");
    url.searchParams.set("first_air_date.lte", today);
    url.searchParams.set("include_null_first_air_dates", "false");
    url.searchParams.set("page", "1");

    const response = await fetch(url.toString(), {
      headers: {
        Authorization: `Bearer ${process.env.TMDB_ACCESS_TOKEN}`,
        accept: "application/json",
      },
      next: { revalidate: 3600 },
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: "Failed to fetch latest TV shows" },
        { status: response.status }
      );
    }

    const data = await response.json();

    return NextResponse.json(data);
  } catch {
    return NextResponse.json(
      { error: "Something went wrong while fetching TV shows" },
      { status: 500 }
    );
  }
}
