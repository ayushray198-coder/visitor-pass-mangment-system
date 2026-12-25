import { useApiQuery } from "../useApi.js";
import { queryKeys } from "../../api/queryKeys.js";
import { getDashboardAnalytics } from "../../api/analytics.api.js";

export const useDashboardAnalytics = () => useApiQuery(queryKeys.analytics, getDashboardAnalytics);
