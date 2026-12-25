import { useApiMutation } from "../useApi.js";
import { queryKeys } from "../../api/queryKeys.js";
import { recordCheckAction } from "../../api/checkLogs.api.js";

export const useCheckAction = () => useApiMutation(recordCheckAction, { invalidate: [queryKeys.checkLogs, queryKeys.passes, queryKeys.visitors, queryKeys.analytics] });
