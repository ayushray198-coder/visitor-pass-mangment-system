import { apiPost } from "../services/api.service.js";
import API_ROUTES from "./apiRoutes.js";

export const sendChatMessage = (message) => apiPost(API_ROUTES.CHAT.MESSAGE, { message });
