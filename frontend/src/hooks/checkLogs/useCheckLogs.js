import { useApiQuery } from "../useApi.js";
import { queryKeys } from "../../api/queryKeys.js";
import { listCheckLogs } from "../../api/checkLogs.api.js";

export const useCheckLogs = (params) => useApiQuery([...queryKeys.checkLogs, params || {}], () => listCheckLogs(params));
