import { useApiMutation } from "../useApi.js";
import { queryKeys } from "../../api/queryKeys.js";
import { updateUserRole } from "../../api/users.api.js";

export const useUpdateUserRole = () => useApiMutation(({ id, role }) => updateUserRole(id, role), { invalidate: [queryKeys.users] });
