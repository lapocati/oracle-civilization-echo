/**
 * Smoke test: Layer 1 → 2 → 3 + recommend (requires DEEPSEEK_API_KEY in server/.env)
 * Usage: cd server && npm run smoke
 */

import { config } from 'dotenv';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

config({
  path: join(dirname(fileURLToPath(import.meta.url)), '../.env'),
  override: true,
});

const BASE = process.env.API_BASE ?? 'http://localhost:3001';

const INITIAL_HIDDEN_STATE = {
  自由: 50,
  秩序: 50,
  信仰: 50,
  生命价值: 50,
  集体主义: 50,
  好奇心: 50,
  战争倾向: 50,
  传统性: 50,
  drift_pressure: 25,
};

async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const json = (await res.json()) as T & { ok?: boolean; message?: string };
  if (!res.ok) {
    throw new Error(`POST ${path} failed (${res.status}): ${JSON.stringify(json)}`);
  }
  return json;
}

async function main() {
  console.log('=== Health check ===');
  const health = await fetch(`${BASE}/api/health`).then((r) => r.json());
  console.log(JSON.stringify(health, null, 2));

  if (!(health as { hasApiKey?: boolean }).hasApiKey) {
    console.error('DEEPSEEK_API_KEY 未配置，跳过 LLM 测试');
    process.exit(1);
  }

  console.log('\n=== Layer 1: normalize ===');
  const l1 = await post<{ ok: boolean; data: Record<string, unknown> }>(
    '/api/oracle/normalize',
    { playerInput: '死亡应该被遗忘', semanticOrigin: 'freeform' },
  );
  const seed = l1.data;
  console.log('OracleSeed id:', seed.id, '| text:', seed.oracle_text);

  console.log('\n=== Layer 2: generate-event ===');
  const l2 = await post<{ ok: boolean; data: { events: unknown[] } }>(
    '/api/cycle/generate-event',
    {
      hiddenState: INITIAL_HIDDEN_STATE,
      activeOracleWindow: [seed],
      currentOracleSeed: seed,
      roundNumber: 1,
    },
  );
  const events = l2.data.events;
  console.log('Events count:', events.length);
  for (let i = 0; i < events.length; i++) {
    const e = events[i] as { eventSummary: string; memoryTreeNodes: unknown[] };
    console.log(`  Event ${i + 1}:`, e.eventSummary);
    console.log(`  Memory tree nodes:`, e.memoryTreeNodes?.length);
  }

  console.log('\n=== Layer 3: generate-narrative ===');
  const l3 = await post<{ ok: boolean; data: Record<string, unknown> }>(
    '/api/cycle/generate-narrative',
    {
      currentOracleSeed: seed,
      events: l2.data.events,
      hiddenState: INITIAL_HIDDEN_STATE,
      roundNumber: 1,
      unlockedPerspectives: ['农夫', '工匠', '游商'],
      flags: {
        villagerCount: 1,
        perspectives: ['农夫'],
        isMythicRelease: false,
        includeSceneGuide: false,
      },
    },
  );
  console.log('Chronicle:', (l3.data.chronicle as { text: string })?.text);
  console.log(
    'Villagers:',
    (l3.data.villagerSpeeches as unknown[])?.length,
  );
  console.log(
    'Traits:',
    (l3.data.traitDescriptions as string[])?.join(' / '),
  );

  console.log('\n=== Mythic echo villager endpoint ===');
  const echo = await post<{ ok: boolean; data: { speech: { text: string; perspective: string; triggerReason: string } } }>(
    '/api/cycle/mythic-echo-villager',
    {
      events: l2.data.events,
      perspective: '游商',
      unlockedPerspectives: ['农夫', '工匠', '游商'],
    },
  );
  console.log('Echo:', echo.data.speech.text, '|', echo.data.speech.triggerReason);

  console.log('\n=== Layer 3: stage change + title rationale ===');
  const l3Extended = await post<{ ok: boolean; data: Record<string, unknown> }>(
    '/api/cycle/generate-narrative',
    {
      currentOracleSeed: seed,
      events: l2.data.events,
      hiddenState: INITIAL_HIDDEN_STATE,
      roundNumber: 2,
      unlockedPerspectives: ['农夫', '工匠', '游商'],
      flags: {
        villagerCount: 1,
        perspectives: ['农夫'],
        isMythicRelease: true,
        includeSceneGuide: true,
        stageChanged: true,
        previousStage: '萌芽时代',
        newStage: '律法时代',
        titleRationale: '他们已经开始称呼你为「秩序之神」。可我知道，你只是太久没有回答。',
      },
    },
  );
  const speeches = l3Extended.data.villagerSpeeches as {
    triggerReason: string;
    perspective: string;
  }[];
  console.log('Villager count:', speeches?.length);
  console.log('Oracle speech length:', (l3Extended.data.oracleSpeech as string)?.length);

  console.log('\n=== Recommend: cards ===');
  const rec = await post<{ ok: boolean; data: Record<string, unknown> }>(
    '/api/recommend/cards',
    {
      activeOracleWindow: [seed],
      traitDescriptions: (l3.data.traitDescriptions as string[]) ?? [],
      latestEventSummary: (events[0] as { eventSummary: string }).eventSummary,
      excludeCategories: [seed.category as string],
    },
  );
  console.log('Card2:', (rec.data.card2 as { recommended_oracle: string })?.recommended_oracle);
  console.log('Card3:', (rec.data.card3 as { recommended_oracle: string })?.recommended_oracle);

  console.log('\n✓ Smoke test passed');
}

main().catch((err) => {
  console.error('Smoke test failed:', err);
  process.exit(1);
});
