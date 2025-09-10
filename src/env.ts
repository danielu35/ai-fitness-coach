// src/env.ts

export const ENV = {
  OPENAI_API_KEY: process.env.OPENAI_API_KEY ?? ''
}

if (!ENV.OPENAI_API_KEY) {
  // Not fatal for dev, but warn loudly
  console.warn('[env] OPENAI_API_KEY is not set; LangChain calls will fail.')
}
