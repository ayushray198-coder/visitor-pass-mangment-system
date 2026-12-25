import { useApiMutation } from "../useApi.js";
import { changePassword } from "../../api/auth.api.js";

export const useChangePassword = () => useApiMutation(changePassword);
