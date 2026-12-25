import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSelector } from "react-redux";
import { selectAuth } from "../store/slices/authSlice.js";

export function useApiQuery(queryKey, queryFn, options = {}) {
  const { authStatus } = useSelector(selectAuth);
  const { requiresAuth = true, enabled = true, ...queryOptions } = options;
  return useQuery({ queryKey, queryFn, ...queryOptions, enabled: Boolean(enabled && (!requiresAuth || authStatus === "authenticated")) });
}

export function useApiMutation(mutationFn, { invalidate = [], onSuccess, ...options } = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    ...options,
    onSuccess: async (...args) => {
      await Promise.all(invalidate.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
      await onSuccess?.(...args);
    },
  });
}
