import { useApiMutation } from "../useApi.js";
import { resetPassword } from "../../api/auth.api.js";

export const useResetPassword = (token) => useApiMutation((password) => resetPassword(token, password));
