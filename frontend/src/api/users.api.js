import { apiDelete, apiGet, apiPatch, apiPost } from "../services/api.service.js";
import API_ROUTES from "./apiRoutes.js";

export const listUsers = (params) => apiGet(API_ROUTES.USERS.LIST, params);
export const createStaff = (body) => apiPost(API_ROUTES.USERS.CREATE_STAFF, body);
export const updateUserRole = (id, role) => apiPatch(API_ROUTES.USERS.ROLE(id), { role });
export const updateUserStatus = (id, isActive) => apiPatch(API_ROUTES.USERS.STATUS(id), { isActive });
export const removeUserAccess = (id) => apiDelete(API_ROUTES.USERS.ACCESS(id));
