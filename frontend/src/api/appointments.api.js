import { apiGet, apiPatch, apiPost } from "../services/api.service.js";
import API_ROUTES from "./apiRoutes.js";

export const listAppointments = (params) => apiGet(API_ROUTES.APPOINTMENTS.LIST, params);
export const createAppointment = (body) => apiPost(API_ROUTES.APPOINTMENTS.CREATE, body);
export const editAppointment = (id, body) => apiPatch(API_ROUTES.APPOINTMENTS.DETAIL(id), body);
export const cancelAppointment = (id) => apiPatch(API_ROUTES.APPOINTMENTS.CANCEL(id), {});
export const reviewAppointment = (id, status) => apiPatch(API_ROUTES.APPOINTMENTS.REVIEW(id), { status });
