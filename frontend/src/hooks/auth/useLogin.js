import { useApiMutation } from "../useApi.js";
import { login } from "../../api/auth.api.js";

export const useLogin = () => useApiMutation(login);
