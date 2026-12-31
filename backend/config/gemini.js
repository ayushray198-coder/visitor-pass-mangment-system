import "dotenv/config";
import { GoogleGenAI } from "@google/genai";

export const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.1-flash-lite";
export const GEMINI_REQUEST_TIMEOUT_MS = 15_000;
export const GEMINI_MAX_TRANSIENT_RETRIES = 1;
export const GEMINI_MAX_OUTPUT_TOKENS = 256;

const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
  : null;

export default ai;
