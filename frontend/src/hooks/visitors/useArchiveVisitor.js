import { useApiMutation } from "../useApi.js";
import { queryKeys } from "../../api/queryKeys.js";
import { archiveVisitor } from "../../api/visitors.api.js";

export const useArchiveVisitor = (id) => useApiMutation(() => archiveVisitor(id), { invalidate: [queryKeys.visitors, queryKeys.visitor(id), queryKeys.analytics] });
