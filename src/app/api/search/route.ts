import { NextResponse } from "next/server";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get("query")?.trim();

    if (!query) {
      return NextResponse.json(
        { error: "Search query is required" },
        { status: 400 }
      );
    }

    const url = new URL("https://api.themoviedb.org/3/search/multi");

    url.searchParams.set("query", query);
    url.searchParams.set("include_adult", "false");
    url.searchParams.set("language", "en-US");
    url.searchParams.set("page", "1");

    const response = await fetch(url.toString(), {
      headers: {
        Authorization: `Bearer ${process.env.TMDB_ACCESS_TOKEN}`,
        accept: "application/json",
      },
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: "Failed to search TMDB" },
        { status: response.status }
      );
    }

    const data = await response.json();

    const results = data.results.filter(
      (item: { media_type: string }) =>
        item.media_type === "movie" || item.media_type === "tv"
    );

    return NextResponse.json({
      results,
      total_results: data.total_results,
      total_pages: data.total_pages,
    });
  } catch (error) {
  console.error("Search API Error:", error);

  return NextResponse.json(
    { error: "Something went wrong while searching" },
    { status: 500 }
  );
}
}
