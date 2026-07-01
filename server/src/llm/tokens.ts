/** Per-task max_tokens caps (output schema + headroom). */
export const LLM_MAX_TOKENS = {
  layer2: 2048,
  snapshot: 512,
  eval: 512,
  chronicle: 256,
  layer3: 1024,
  recommend: 512,
  oracle: 512,
  silence: 512,
  mythic: 512,
} as const;
