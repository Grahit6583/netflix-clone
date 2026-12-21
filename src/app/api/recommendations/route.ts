import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const TMDB_BASE_URL = "https://api.themoviedb.org/3";

type AIRecommendation = {
  title: string;
  reason: string;
};

type GeminiRecommendationPayload = {
  movies: AIRecommendation[];
  tvShows: AIRecommendation[];
};

function isRecommendationList(value: unknown): value is AIRecommendation[] {
  return (
    Array.isArray(value) &&
    value.length === 5 &&
    value.every(
      (item) =>
        item !== null &&
        typeof item === "object" &&
        typeof (item as AIRecommendation).title === "string" &&
        (item as AIRecommendation).title.trim().length > 0 &&
        typeof (item as AIRecommendation).reason === "string" &&
        (item as AIRecommendation).reason.trim().length > 0
    )
  );
}

function parseGeminiResponse(value: unknown): GeminiRecommendationPayload | null {
  if (!value || typeof value !== "object") return null;
  const payload = value as Record<string, unknown>;

  if (!isRecommendationList(payload.movies) || !isRecommendationList(payload.tvShows)) {
    return null;
  }

  return { movies: payload.movies, tvShows: payload.tvShows };
}

async function searchTMDB(
  recommendation: AIRecommendation,
  mediaType: "movie" | "tv",
  index: number
) {
  try {
    const response = await fetch(
      `${TMDB_BASE_URL}/search/${mediaType}?query=${encodeURIComponent(
        recommendation.title
      )}&language=en-US&page=1`,
      {
        headers: {
          Authorization: `Bearer ${process.env.TMDB_ACCESS_TOKEN}`,
          accept: "application/json",
        },
        next: { revalidate: 86400 },
      }
    );

    if (!response.ok) {
      throw new Error(`TMDB search failed with status ${response.status}`);
    }

    const data = await response.json();
    const result = data.results?.[0];

    return {
      id: result?.id ?? index,
      title: recommendation.title,
      posterPath: result?.poster_path ?? null,
      releaseDate: result?.release_date ?? result?.first_air_date ?? "",
      rating: result?.vote_average ?? 0,
      reason: recommendation.reason,
    };
  } catch (error) {
    console.error("TMDB search error:", error);

    return {
      id: index,
      title: recommendation.title,
      posterPath: null,
      releaseDate: "",
      rating: 0,
      reason: recommendation.reason,
    };
  }
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "You must be signed in to request recommendations." },
        { status: 401 }
      );
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Request body must be valid JSON" }, { status: 400 });
    }

    const mood =
      body && typeof body === "object"
        ? (body as Record<string, unknown>).mood
        : undefined;

    const validMoods = [
      "happy", "sad", "stressed", "relaxed",
      "romantic", "adventurous", "bored", "focused",
    ];

    if (typeof mood !== "string" || !validMoods.includes(mood)) {
      return NextResponse.json({ error: "Invalid mood provided" }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    const tmdbToken = process.env.TMDB_ACCESS_TOKEN;

    if (!apiKey || !tmdbToken) {
      console.error("Recommendation API credentials are not configured.");
      return NextResponse.json(
        { error: "Recommendation service is not configured" },
        { status: 503 }
      );
    }

    const prompt = `
      The user's current mood is: ${mood}.
      Recommend exactly 5 movies and 5 web series that match this mood.
      Return JSON with this structure:
      {
        "movies": [{"title": "Movie title", "reason": "Why it matches the mood"}],
        "tvShows": [{"title": "TV show title", "reason": "Why it matches the mood"}]
      }
      Each array must contain exactly 5 objects. Return only valid JSON.
    `;

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: "application/json" },
        }),
        signal: AbortSignal.timeout(30000),
      }
    );

    if (!response.ok) {
      const errorBody = await response.text();
      console.error("Gemini API request failed:", response.status, errorBody.slice(0, 1000));
      return NextResponse.json(
        { error: "AI recommendations are temporarily unavailable. Please try again." },
        { status: 502 }
      );
    }

    const data = await response.json();
    const generatedText = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (typeof generatedText !== "string" || !generatedText.trim()) {
      return NextResponse.json(
        { error: "The AI service returned an empty response. Please try again." },
        { status: 502 }
      );
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(generatedText);
    } catch {
      console.error("Gemini returned malformed JSON.");
      return NextResponse.json(
        { error: "The AI service returned an invalid response. Please try again." },
        { status: 502 }
      );
    }

    const recommendations = parseGeminiResponse(parsed);

    if (!recommendations) {
      console.error("Gemini response did not match the expected recommendation schema.");
      return NextResponse.json(
        { error: "The AI service returned incomplete recommendations. Please try again." },
        { status: 502 }
      );
    }

    const [movies, tvShows] = await Promise.all([
      Promise.all(recommendations.movies.map((movie, index) =>
        searchTMDB(movie, "movie", index)
      )),
      Promise.all(recommendations.tvShows.map((show, index) =>
        searchTMDB(show, "tv", index)
      )),
    ]);

    return NextResponse.json({ mood, movies, tvShows });
  } catch (error) {
    console.error("Recommendation API error:", error);
    return NextResponse.json(
      { error: "Failed to generate recommendations. Please try again." },
      { status: 500 }
    );
  }
}
