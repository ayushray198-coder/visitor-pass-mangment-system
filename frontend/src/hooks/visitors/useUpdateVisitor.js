import { useApiMutation } from "../useApi.js";
import { queryKeys } from "../../api/queryKeys.js";
import { updateVisitor } from "../../api/visitors.api.js";

export const useUpdateVisitor = (id) => useApiMutation((body) => updateVisitor(id, body), { invalidate: [queryKeys.visitors, queryKeys.visitor(id)] });
