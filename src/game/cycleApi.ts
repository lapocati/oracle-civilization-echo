import type {
  EvaluateStateRequest,
  EvaluateStateResponse,
  GeneratedEvent,
  GenerateChronicleRequest,
  GenerateEventRequest,
  GenerateNarrativeRequest,
  GenerateWorldSnapshotRequest,
  Layer2Response,
  Layer3Response,
  OracleSeed,
  RecommendCardsRequest,
  RecommendCardsResponse,
  ResolvePostLayer2Request,
  ResolvePostLayer2Response,
  ChronicleSuffixResponse,
  VillagerSpeech,
  WorldSnapshot,
} from '@shared/types';
import { pickRandomFallback } from '@shared/oracleFallbacks';

const API_BASE =
  (import.meta.env.VITE_API_BASE as string | undefined)?.replace(/\/$/, '') ?? '';

const RETRY_BUDGET_MS = 60_000;
const RETRY_DELAY_MS = 3_000;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryableStatus(status: number) {
  return status === 429 || status === 502 || status === 503 || status === 504;
}

function looksLikeJson(text: string) {
  const trimmed = text.trimStart();
  return trimmed.startsWith('{') || trimmed.startsWith('[');
}

async function postJsonOnce<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (isRetryableStatus(res.status)) {
    throw Object.assign(new Error(`API ${path} failed (${res.status})`), {
      retryable: true,
    });
  }

  const text = await res.text();
  if (!looksLikeJson(text)) {
    throw Object.assign(new Error('服务正在启动，请稍候再试'), {
      retryable: true,
    });
  }

  const json = JSON.parse(text) as { ok: boolean; data?: T; message?: string };
  if (!res.ok || !json.ok || !json.data) {
    throw new Error(json.message ?? `API ${path} failed (${res.status})`);
  }
  return json.data;
}

async function postJson<T>(path: string, body: unknown): Promise<T> {
  const deadline = Date.now() + RETRY_BUDGET_MS;
  let lastError: Error | undefined;

  while (true) {
    try {
      return await postJsonOnce<T>(path, body);
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      const retryable =
        (err as { retryable?: boolean }).retryable === true ||
        lastError.name === 'TypeError';
      if (!retryable || Date.now() + RETRY_DELAY_MS > deadline) {
        throw lastError;
      }
    }
    await sleep(RETRY_DELAY_MS);
  }
}

export async function normalizeOracle(
  playerInput: string,
  semanticOrigin?: 'preset' | 'freeform',
): Promise<OracleSeed> {
  return postJson<OracleSeed>('/api/oracle/normalize', {
    playerInput,
    semanticOrigin,
  });
}

export async function generateEvent(
  body: GenerateEventRequest,
): Promise<Layer2Response> {
  return postJson<Layer2Response>('/api/cycle/generate-event', body);
}

export async function generateWorldSnapshot(
  body: GenerateWorldSnapshotRequest,
): Promise<WorldSnapshot> {
  return postJson<WorldSnapshot>('/api/cycle/generate-world-snapshot', body);
}

export async function evaluateState(
  body: EvaluateStateRequest,
): Promise<EvaluateStateResponse> {
  return postJson<EvaluateStateResponse>('/api/cycle/evaluate-state', body);
}

export async function generateNarrative(
  body: GenerateNarrativeRequest,
): Promise<Layer3Response> {
  return postJson<Layer3Response>('/api/cycle/generate-narrative', body);
}

export async function generateChronicle(
  body: GenerateChronicleRequest,
): Promise<ChronicleSuffixResponse> {
  return postJson<ChronicleSuffixResponse>('/api/cycle/generate-chronicle', body);
}

export async function resolvePostLayer2(
  body: ResolvePostLayer2Request,
): Promise<ResolvePostLayer2Response> {
  return postJson<ResolvePostLayer2Response>('/api/cycle/resolve-post-layer2', body);
}

export async function fetchSilenceStatusVillagers(body: {
  unlockedPerspectives: string[];
  consecutiveSilenceCount: number;
}): Promise<{ speeches: Layer3Response['villagerSpeeches'] }> {
  return postJson('/api/cycle/silence-status-villagers', body);
}

export async function fetchMythicEchoVillager(body: {
  events: [GeneratedEvent, GeneratedEvent];
  perspective: string;
  unlockedPerspectives: string[];
  worldSnapshotText?: string;
}): Promise<{ speech: VillagerSpeech }> {
  return postJson('/api/cycle/mythic-echo-villager', body);
}

export async function recommendCards(
  body: RecommendCardsRequest,
): Promise<RecommendCardsResponse> {
  return postJson<RecommendCardsResponse>('/api/recommend/cards', body);
}

export function pickOracleFallbackSpeech(): string {
  return pickRandomFallback();
}
