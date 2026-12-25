import { apiDelete, apiGet, apiPatch, apiPost } from "../services/api.service.js";
import API_ROUTES from "./apiRoutes.js";

export const listVisitors = (params) => apiGet(API_ROUTES.VISITORS.LIST, params);
export const getVisitor = (id) => apiGet(API_ROUTES.VISITORS.DETAIL(id));
export const createVisitor = (body) => apiPost(API_ROUTES.VISITORS.LIST, body);
export const updateVisitor = (id, body) => apiPatch(API_ROUTES.VISITORS.DETAIL(id), body);
export const archiveVisitor = (id) => apiDelete(API_ROUTES.VISITORS.DETAIL(id));
