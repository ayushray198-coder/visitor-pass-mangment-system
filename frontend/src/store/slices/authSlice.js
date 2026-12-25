import { createSlice } from "@reduxjs/toolkit";

const readSession = () => {
  try {
    return {
      token: localStorage.getItem("token"),
      user: JSON.parse(localStorage.getItem("user") || "null"),
    };
  } catch {
    return { token: null, user: null };
  }
};

const authSlice = createSlice({
  name: "auth",
  initialState: readSession(),
  reducers: {
    sessionStarted: (_state, action) => action.payload,
    sessionEnded: () => ({ token: null, user: null }),
    tokenUpdated: (state, action) => ({ ...state, token: action.payload }),
    userUpdated: (state, action) => ({ ...state, user: { ...state.user, ...action.payload } }),
  },
});

export const { sessionEnded, sessionStarted, tokenUpdated, userUpdated } = authSlice.actions;
export const selectAuth = (state) => state.auth;
export const selectCurrentUser = (state) => state.auth.user;
export default authSlice.reducer;
