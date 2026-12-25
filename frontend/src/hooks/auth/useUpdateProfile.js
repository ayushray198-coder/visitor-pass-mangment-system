import { useApiMutation } from "../useApi.js";
import { queryKeys } from "../../api/queryKeys.js";
import { updateCurrentProfile } from "../../api/auth.api.js";

export const useUpdateProfile = () => useApiMutation(updateCurrentProfile, { invalidate: [queryKeys.profile] });
