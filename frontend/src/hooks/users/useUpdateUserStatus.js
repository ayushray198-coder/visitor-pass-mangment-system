import { useApiMutation } from "../useApi.js";
import { queryKeys } from "../../api/queryKeys.js";
import { updateUserStatus } from "../../api/users.api.js";

export const useUpdateUserStatus = () => useApiMutation(({ id, isActive }) => updateUserStatus(id, isActive), { invalidate: [queryKeys.users] });
