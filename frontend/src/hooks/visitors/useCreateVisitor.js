import { useApiMutation } from "../useApi.js";
import { queryKeys } from "../../api/queryKeys.js";
import { createVisitor } from "../../api/visitors.api.js";

export const useCreateVisitor = () => useApiMutation(createVisitor, { invalidate: [queryKeys.visitors, queryKeys.analytics] });
