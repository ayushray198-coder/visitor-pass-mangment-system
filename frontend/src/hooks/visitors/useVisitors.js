import { useApiQuery } from "../useApi.js";
import { queryKeys } from "../../api/queryKeys.js";
import { listVisitors } from "../../api/visitors.api.js";

export const useVisitors = (params) => useApiQuery([...queryKeys.visitors, params || {}], () => listVisitors(params));
