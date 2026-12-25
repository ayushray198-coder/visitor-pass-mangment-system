import { useApiMutation } from "../useApi.js";
import { verifyOtp } from "../../api/auth.api.js";

export const useVerifyOtp = () => useApiMutation(verifyOtp);
