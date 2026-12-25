import { apiGet, apiPatch, apiPost } from "../services/api.service.js";
import API_ROUTES from "./apiRoutes.js";

export const login = (body) => apiPost(API_ROUTES.AUTH.LOGIN, body);
export const register = (body) => apiPost(API_ROUTES.AUTH.REGISTER, body, { headers: { "Content-Type": "multipart/form-data" } });
export const verifyOtp = (body) => apiPost(API_ROUTES.AUTH.VERIFY_OTP, body);
export const forgotPassword = (email) => apiPost(API_ROUTES.AUTH.FORGOT_PASSWORD, { email });
export const resetPassword = (token, password) => apiPost(API_ROUTES.AUTH.RESET_PASSWORD(token), { password });
export const getCurrentProfile = () => apiGet(API_ROUTES.AUTH.ME);
export const updateCurrentProfile = (body) => apiPatch(API_ROUTES.AUTH.ME, body);
export const changePassword = (body) => apiPatch(API_ROUTES.AUTH.CHANGE_PASSWORD, body);
