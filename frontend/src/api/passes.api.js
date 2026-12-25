import { apiDelete, apiGet, apiPost } from "../services/api.service.js";
import API_ROUTES from "./apiRoutes.js";

export const listPasses = (params) => apiGet(API_ROUTES.PASSES.LIST, params);
export const getPass = (id) => apiGet(API_ROUTES.PASSES.DETAIL(id));
export const generatePass = (appointmentId) => apiPost(API_ROUTES.PASSES.GENERATE, { appointmentId });
export const revokePass = (id) => apiDelete(API_ROUTES.PASSES.DETAIL(id));
