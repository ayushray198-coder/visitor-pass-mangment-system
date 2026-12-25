import { useApiQuery } from "../useApi.js";
import { queryKeys } from "../../api/queryKeys.js";
import { getVisitor } from "../../api/visitors.api.js";

export const useVisitor = (id) => useApiQuery(queryKeys.visitor(id), () => getVisitor(id), { enabled: Boolean(id) });
