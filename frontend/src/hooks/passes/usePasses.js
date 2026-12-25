import { useApiQuery } from "../useApi.js";
import { queryKeys } from "../../api/queryKeys.js";
import { listPasses } from "../../api/passes.api.js";

export const usePasses = (params) => useApiQuery([...queryKeys.passes, params || {}], () => listPasses(params));
