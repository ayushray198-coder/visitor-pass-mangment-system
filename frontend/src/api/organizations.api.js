import { apiDelete, apiGet, apiPatch, apiPost } from "../services/api.service.js";
import API_ROUTES from "./apiRoutes.js";

export const listOrganizations = (params) => apiGet(API_ROUTES.ORGANIZATIONS.LIST, params);
export const getCurrentOrganization = () => apiGet(API_ROUTES.ORGANIZATIONS.CURRENT);
export const createOrganization = (body) => apiPost(API_ROUTES.ORGANIZATIONS.CREATE, body);
export const updateCurrentOrganization = (body) => apiPatch(API_ROUTES.ORGANIZATIONS.CURRENT, body);
export const deactivateCurrentOrganization = () => apiDelete(API_ROUTES.ORGANIZATIONS.CURRENT);
