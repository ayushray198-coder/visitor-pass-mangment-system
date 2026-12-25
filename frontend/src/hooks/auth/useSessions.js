import { useApiMutation, useApiQuery } from "../useApi.js";
import { queryKeys } from "../../api/queryKeys.js";
import { getSessions, revokeSession } from "../../api/auth.api.js";

export const useSessions = () => useApiQuery(queryKeys.sessions, getSessions);
export const useRevokeSession = () => useApiMutation(revokeSession, { invalidate: [queryKeys.sessions] });
