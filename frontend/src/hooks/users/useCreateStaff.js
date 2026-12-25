import { useApiMutation } from "../useApi.js";
import { queryKeys } from "../../api/queryKeys.js";
import { createStaff } from "../../api/users.api.js";

export const useCreateStaff = () => useApiMutation(createStaff, { invalidate: [queryKeys.users] });
