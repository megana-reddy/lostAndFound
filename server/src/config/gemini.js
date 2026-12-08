import { GoogleGenAI } from '@google/genai';
import env from './env.js';

let geminiClient = null;

/**
 * Checks whether Google Gemini credentials are configured in the environment.
 */
export function isGeminiConfigured() {
  return Boolean(env.gemini.apiKey);
}

/**
 * Returns the configured Gemini model name.
 */
export function getGeminiModelName() {
  return env.gemini.model;
}

/**
 * Lazily initializes and returns the Google Gemini API client.
 * Actual multimodal analysis and matching calls are implemented in Phase 3.
 */
export function getGeminiClient() {
  if (!isGeminiConfigured()) {
    throw new Error('GEMINI_API_KEY is not configured in server environment variables.');
  }

  if (!geminiClient) {
    geminiClient = new GoogleGenAI({ apiKey: env.gemini.apiKey });
  }

  return geminiClient;
}
