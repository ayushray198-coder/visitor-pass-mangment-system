import { useApiMutation } from "../useApi.js";
import { register } from "../../api/auth.api.js";

export const useRegister = () => useApiMutation(register);
