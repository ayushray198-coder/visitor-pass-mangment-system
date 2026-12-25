import { useApiMutation } from "../useApi.js";
import { queryKeys } from "../../api/queryKeys.js";
import { generatePass } from "../../api/passes.api.js";

export const useGeneratePass = () => useApiMutation(generatePass, { invalidate: [queryKeys.passes] });
