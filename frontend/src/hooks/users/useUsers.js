import { useApiQuery } from "../useApi.js";
import { queryKeys } from "../../api/queryKeys.js";
import { listUsers } from "../../api/users.api.js";

export const useUsers = (params) => useApiQuery([...queryKeys.users, params || {}], () => listUsers(params));
