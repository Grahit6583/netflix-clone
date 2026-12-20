
import { NextResponse } from "next/server";

const TMDB_BASE_URL = "https://api.themoviedb.org/3";

type AIRecommendation = {
  title: string;
  reason: string;
};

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
      throw new Error(`TMDB search failed for ${recommendation.title}`);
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
    const { mood } = await request.json();

    const validMoods = [
      "happy",
      "sad",
      "stressed",
      "relaxed",
      "romantic",
      "adventurous",
      "bored",
      "focused",
    ];

    if (!validMoods.includes(mood)) {
      return NextResponse.json(
        { error: "Invalid mood provided" },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey || !process.env.TMDB_ACCESS_TOKEN) {
      return NextResponse.json(
        { error: "API credentials are missing" },
        { status: 500 }
      );
    }

    const prompt = `
      The user's current mood is: ${mood}.

      Recommend exactly 5 movies and 5 web series
      that match this mood.

      Return JSON with this structure:
      {
        "mood": "${mood}",
        "movies": [
          {
            "title": "Movie title",
            "reason": "Why it matches the mood"
          }
        ],
        "tvShows": [
          {
            "title": "TV show title",
            "reason": "Why it matches the mood"
          }
        ]
      }

      Return only valid JSON.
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
          contents: [
            {
              parts: [{ text: prompt }],
            },
          ],
          generationConfig: {
            responseMimeType: "application/json",
          },
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("Gemini API error:", data);

      return NextResponse.json(
        { error: "Gemini API request failed" },
        { status: response.status }
      );
    }

    const generatedText =
      data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!generatedText) {
      return NextResponse.json(
        { error: "Gemini returned an empty response" },
        { status: 502 }
      );
    }

    const recommendations = JSON.parse(generatedText);

    const [movies, tvShows] = await Promise.all([
      Promise.all(
        recommendations.movies.map(
          (movie: AIRecommendation, index: number) =>
            searchTMDB(movie, "movie", index)
        )
      ),
      Promise.all(
        recommendations.tvShows.map(
          (show: AIRecommendation, index: number) =>
            searchTMDB(show, "tv", index)
        )
      ),
    ]);

    return NextResponse.json({
      mood,
      movies,
      tvShows,
    });

  } catch (error) {
    console.error("Recommendation API error:", error);

    return NextResponse.json(
      { error: "Failed to generate recommendations" },
      { status: 500 }
    );
  }
}
