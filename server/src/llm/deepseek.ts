import { Agent, fetch as undiciFetch } from 'undici';

import { parseJsonFromLlm } from './parseJson.js';

const BASE_URL = 'https://api.deepseek.com';
const DEFAULT_TIMEOUT_MS = 60_000;

const deepSeekAgent = new Agent({
  keepAliveTimeout: 30_000,
  keepAliveMaxTimeout: 60_000,
  connections: 10,
});

export interface ChatCompletionOptions {
  maxTokens?: number;
  timeoutMs?: number;
}

export function getDeepSeekModel(): string {
  return process.env.DEEPSEEK_MODEL ?? 'deepseek-v4-flash';
}

export function getDeepSeekApiKey(): string {
  const key = process.env.DEEPSEEK_API_KEY;
  if (!key) {
    throw new Error('DEEPSEEK_API_KEY 未配置');
  }
  return key;
}

interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface ChatCompletionResponse {
  choices?: Array<{ message?: { content?: string } }>;
  error?: { message?: string; code?: string };
}

export async function chatCompletion(
  messages: ChatMessage[],
  options?: ChatCompletionOptions,
): Promise<string> {
  const apiKey = getDeepSeekApiKey();
  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    options?.timeoutMs ?? DEFAULT_TIMEOUT_MS,
  );

  try {
    const res = await undiciFetch(`${BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: getDeepSeekModel(),
        messages,
        temperature: 0.7,
        max_tokens: options?.maxTokens ?? 4096,
        response_format: { type: 'json_object' },
        // V4 flash/pro 默认可能进入 thinking；Demo 需要低延迟
        thinking: { type: 'disabled' },
      }),
      signal: controller.signal,
      dispatcher: deepSeekAgent,
    });

    const body = (await res.json()) as ChatCompletionResponse;

    if (!res.ok) {
      const msg = body.error?.message ?? `DeepSeek API ${res.status}`;
      throw new Error(msg);
    }

    const content = body.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error('DeepSeek 返回空内容');
    }
    return content;
  } finally {
    clearTimeout(timeout);
  }
}

export async function chatCompletionJson<T>(
  messages: ChatMessage[],
  options?: ChatCompletionOptions,
): Promise<T> {
  const raw = await chatCompletion(messages, options);
  return parseJsonFromLlm(raw) as T;
}

export async function chatWithRetry<T>(
  buildMessages: (retryHint?: string) => ChatMessage[],
  parse: (raw: unknown) => T,
  maxAttempts = 2,
  options?: ChatCompletionOptions,
): Promise<T> {
  let lastError: Error | undefined;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const hint =
        attempt > 0
          ? lastError?.message
            ? `上次输出未通过校验：${lastError.message}。请严格按 JSON schema 修正后重新输出。`
            : '上次输出格式错误或字段不合法，请严格按 JSON schema 输出，不要添加任何额外文字。'
          : undefined;
      const raw = await chatCompletionJson<unknown>(buildMessages(hint), options);
      return parse(raw);
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
    }
  }
  throw lastError ?? new Error('LLM 调用失败');
}

export async function checkModelAvailability(): Promise<{
  ok: boolean;
  model: string;
  message?: string;
}> {
  const model = getDeepSeekModel();
  try {
    getDeepSeekApiKey();
    await chatCompletion(
      [
        { role: 'system', content: 'Reply with JSON: {"status":"ok"}' },
        { role: 'user', content: 'ping' },
      ],
      { maxTokens: 32, timeoutMs: 15_000 },
    );
    return { ok: true, model };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { ok: false, model, message };
  }
}
