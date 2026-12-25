import { useApiQuery } from "../useApi.js";
import { queryKeys } from "../../api/queryKeys.js";
import { getPass } from "../../api/passes.api.js";

export const usePass = (id) => useApiQuery(queryKeys.pass(id), () => getPass(id), { enabled: Boolean(id) });
