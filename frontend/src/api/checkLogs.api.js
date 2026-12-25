import { apiGet, apiPost } from "../services/api.service.js";
import API_ROUTES from "./apiRoutes.js";

export const listCheckLogs = (params) => apiGet(API_ROUTES.CHECK_LOGS.LIST, params);
export const recordCheckAction = ({ action, passCode }) => apiPost(API_ROUTES.CHECK_LOGS.ACTION(action), { passCode });
