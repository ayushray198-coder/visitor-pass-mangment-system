import { useApiMutation } from "../useApi.js";
import { queryKeys } from "../../api/queryKeys.js";
import { revokePass } from "../../api/passes.api.js";

export const useRevokePass = (id) => useApiMutation(() => revokePass(id), { invalidate: [queryKeys.passes, queryKeys.pass(id), queryKeys.analytics] });
