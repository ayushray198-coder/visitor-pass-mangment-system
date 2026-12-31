import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  user: null,
  authStatus: "initializing",
  isAuthenticated: false,
  isInitializing: true,
  isSessionExpired: false,
  canRecoverSession: false,
  isRefreshing: false,
  isLoggingOut: false,
  sessionError: "",
  accessTokenExpiresAt: null,
  refreshExpiresAt: null,
  refreshSessionAvailable: false,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    sessionAuthenticated: (_state, action) => {
      const payload = action.payload?.user ? action.payload : { user: action.payload };
      return {
        ...initialState,
        user: payload.user,
        authStatus: "authenticated",
        isAuthenticated: true,
        isInitializing: false,
        accessTokenExpiresAt: payload.accessTokenExpiresAt || null,
        refreshExpiresAt: payload.refreshExpiresAt || null,
        refreshSessionAvailable: Boolean(payload.refreshSessionAvailable),
      };
    },
    sessionRecoveryRequired: (state, action) => ({
      ...initialState,
      user: action.payload?.user || state.user,
      authStatus: "session_expired",
      isInitializing: false,
      isSessionExpired: true,
      canRecoverSession: Boolean(action.payload?.canRecoverSession),
      accessTokenExpiresAt: action.payload?.accessTokenExpiresAt || state.accessTokenExpiresAt,
      refreshExpiresAt: action.payload?.refreshExpiresAt || null,
      refreshSessionAvailable: Boolean(action.payload?.canRecoverSession),
    }),
    sessionRefreshing: (state) => ({ ...state, authStatus: "refreshing", isAuthenticated: false, isSessionExpired: true, isRefreshing: true, sessionError: "" }),
    sessionRecoveryFailed: (state, action) => ({ ...state, authStatus: "session_expired", isSessionExpired: true, isRefreshing: false, sessionError: action.payload || "Session recovery failed." }),
    sessionLogoutStarted: () => ({ ...initialState, authStatus: "logging_out", isInitializing: false, isLoggingOut: true }),
    sessionLogoutFailed: (_state, action) => ({ ...initialState, authStatus: "logging_out", isInitializing: false, isLoggingOut: true, sessionError: action.payload || "Logout could not be confirmed." }),
    sessionEnded: () => ({ ...initialState, authStatus: "unauthenticated", isAuthenticated: false, isInitializing: false }),
    userUpdated: (state, action) => ({ ...state, user: { ...state.user, ...action.payload } }),
  },
});

export const {
  sessionAuthenticated,
  sessionRecoveryRequired,
  sessionRefreshing,
  sessionRecoveryFailed,
  sessionLogoutStarted,
  sessionLogoutFailed,
  sessionEnded,
  userUpdated,
} = authSlice.actions;
export const selectAuth = (state) => state.auth;
export const selectCurrentUser = (state) => state.auth.user;
export default authSlice.reducer;
