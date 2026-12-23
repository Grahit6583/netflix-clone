
import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export type AIRecommendation = {
  id: number;
  title: string;
  posterPath: string | null;
  releaseDate: string;
  rating: number;
  reason: string;
};

export type RecommendationResponse = {
  mood: string;
  movies: AIRecommendation[];
  tvShows: AIRecommendation[];
};

type RecommendationsState = {
  data: RecommendationResponse | null;
};

const initialState: RecommendationsState = {
  data: null,
};

const recommendationsSlice = createSlice({
  name: "recommendations",
  initialState,
  reducers: {
    setRecommendations: (
      state,
      action: PayloadAction<RecommendationResponse>
    ) => {
      state.data = action.payload;
    },

    clearRecommendations: (state) => {
      state.data = null;
    },
  },
});

export const { setRecommendations, clearRecommendations } =
  recommendationsSlice.actions;

export default recommendationsSlice.reducer;
