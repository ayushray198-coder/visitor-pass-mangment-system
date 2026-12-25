# Frontend data and state conventions

## API requests

- Keep the shared Axios instance and query defaults in `src/api/axiosClient.js` and `src/api/queryClient.js`.
- Put endpoint paths in `src/api/apiRoutes.js` and one request module per feature in `src/api/*.api.js`.
- Put React Query hooks under `src/hooks/<feature>/`, with separate hooks for list/detail queries and each mutation.
- Use `src/api/queryKeys.js` for shared cache keys. Mutations should invalidate the feature lists, details, and dependent dashboard summaries.
- Components render query state (`isLoading`, `isFetching`, `isError`) and call mutation `mutateAsync`; they should not make Axios requests directly.

## State ownership

- TanStack Query owns API/server state, request caching, refresh, and mutation invalidation.
- Redux Toolkit owns shared client state: authenticated session and dashboard navigation UI.
- Keep page-local form drafts, dialogs, and transient scanner state local to the page/component.
- Clear the query cache when a session ends or changes so data cannot cross accounts.

## Navigation performance

- Keep route pages lazy-loaded in `AppRoutes`.
- Dashboard links call `prefetchDashboardRoute` on desktop hover/focus and mobile touch to load the route chunk and its first query before navigation.
