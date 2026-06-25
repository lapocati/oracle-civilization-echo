const JSON_BLOCK_RE = /```(?:json)?\s*([\s\S]*?)```/;

export function parseJsonFromLlm(text: string): unknown {
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const blockMatch = trimmed.match(JSON_BLOCK_RE);
    if (blockMatch?.[1]) {
      return JSON.parse(blockMatch[1].trim());
    }
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start >= 0 && end > start) {
      return JSON.parse(trimmed.slice(start, end + 1));
    }
    throw new Error('无法从 LLM 响应中提取 JSON');
  }
}
