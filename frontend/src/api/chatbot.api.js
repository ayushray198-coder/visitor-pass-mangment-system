import { apiPost } from "../services/api.service.js";
import API_ROUTES from "./apiRoutes.js";

export const sendChatMessage = ({ message, history = [], isGuest = false }) => apiPost(
  isGuest ? API_ROUTES.CHAT.PUBLIC_MESSAGE : API_ROUTES.CHAT.MESSAGE,
  { message, history },
);
