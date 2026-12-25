import { useApiMutation } from "../useApi.js";
import { queryKeys } from "../../api/queryKeys.js";
import { removeUserAccess } from "../../api/users.api.js";

export const useRemoveUserAccess = () => useApiMutation(removeUserAccess, { invalidate: [queryKeys.users] });
