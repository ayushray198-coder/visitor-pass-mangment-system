import { createContext, useCallback, useContext, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { removeToken, setToken } from "../utils/token.js";
import { queryClient } from "../api/queryClient.js";
import { selectAuth, sessionEnded, sessionStarted, tokenUpdated, userUpdated } from "../store/slices/authSlice.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const dispatch = useDispatch();
  const { token, user } = useSelector(selectAuth);

  const login = useCallback((data) => {
    const nextUser = data.user || data;
    const nextToken = data.token || null;
    queryClient.clear();
    if (nextToken) setToken(nextToken);
    localStorage.setItem("user", JSON.stringify(nextUser));
    dispatch(sessionStarted({ token: nextToken, user: nextUser }));
  }, [dispatch]);

  const updateUser = useCallback((patch, clearCache = false) => {
    if (clearCache) queryClient.clear();
    const nextUser = { ...(user || {}), ...patch };
    localStorage.setItem("user", JSON.stringify(nextUser));
    dispatch(userUpdated(patch));
  }, [dispatch, user]);

  const updateToken = useCallback((nextToken) => {
    setToken(nextToken);
    dispatch(tokenUpdated(nextToken));
  }, [dispatch]);

  const logout = useCallback(() => {
    queryClient.clear();
    removeToken();
    localStorage.removeItem("user");
    dispatch(sessionEnded());
  }, [dispatch]);

  const value = useMemo(() => ({ user, token, login, logout, updateUser, updateToken, loading: false }), [user, token, login, logout, updateUser, updateToken]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);
