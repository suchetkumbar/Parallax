import OpenAI from 'openai';

export const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || '',
  timeout: 60_000,
  maxRetries: 1,
});

/** Model for simulations and merges (structured JSON output). */
export const SIMULATION_MODEL = process.env.OPENAI_SIMULATION_MODEL || 'gpt-4o';

/** Model for Ghost Mode conversations. */
export const CHAT_MODEL = process.env.OPENAI_CHAT_MODEL || 'gpt-4o';
