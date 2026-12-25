import { useApiQuery } from "../useApi.js";
import { queryKeys } from "../../api/queryKeys.js";
import { getCurrentProfile } from "../../api/auth.api.js";

export const useMe = () => useApiQuery(queryKeys.profile, getCurrentProfile);
