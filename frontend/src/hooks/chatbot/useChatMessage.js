import { useMutation } from "@tanstack/react-query";
import { sendChatMessage } from "../../api/chatbot.api.js";

export const useChatMessage = () => useMutation({ mutationFn: sendChatMessage });
