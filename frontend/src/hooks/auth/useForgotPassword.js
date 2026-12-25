import { useApiMutation } from "../useApi.js";
import { forgotPassword } from "../../api/auth.api.js";

export const useForgotPassword = () => useApiMutation(forgotPassword);
