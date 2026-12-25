import { apiGet } from "../services/api.service.js";
import API_ROUTES from "./apiRoutes.js";

export const getDashboardAnalytics = () => apiGet(API_ROUTES.ANALYTICS.DASHBOARD);
