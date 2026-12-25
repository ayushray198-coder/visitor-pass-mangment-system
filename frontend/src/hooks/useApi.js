import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export function useApiQuery(queryKey, queryFn, options = {}) {
  return useQuery({ queryKey, queryFn, ...options });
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
