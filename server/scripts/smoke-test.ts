/**
 * Smoke test: Layer 1 → 2 → world snapshot → narrative + evaluate → recommend
 * (requires DEEPSEEK_API_KEY in server/.env)
 * Usage: cd server && npm run smoke
 */

import { config } from 'dotenv';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { FIXED_PERSPECTIVES } from '../../shared/engine/config.js';
import { createInitialWorldMaturity } from '../../shared/engine/maturity.js';

config({
  path: join(dirname(fileURLToPath(import.meta.url)), '../.env'),
  override: true,
});

const BASE = process.env.API_BASE ?? 'http://localhost:3001';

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

  console.log('\n=== Layer 1: normalize (休耕轮作) ===');
  const l1 = await post<{ ok: boolean; data: Record<string, unknown> }>(
    '/api/oracle/normalize',
    { playerInput: '休耕轮作以滋养土地', semanticOrigin: 'freeform' },
  );
  const seed = l1.data;
  console.log('OracleSeed id:', seed.id, '| text:', seed.oracle_text);

  console.log('\n=== Layer 2: generate-event (v8.0 causal_narrative) ===');
  const l2 = await post<{
    ok: boolean;
    data: {
      events: Array<{
        eventSummary: string;
        causal_narrative: string;
        interpretation_drift: string;
        interpretation_outcome: string;
        relatedOracleIds: string[];
      }>;
    };
  }>('/api/cycle/generate-event', {
    activeOracleWindow: [seed],
    oracleLibrary: [],
    causalChain: [],
    lastMythicRound: null,
    roundNumber: 1,
    currentOracleSeed: seed,
    maturityStage: '萌芽',
  });
  const events = l2.data.events;
  console.log('Events count:', events.length);
  for (let i = 0; i < events.length; i++) {
    const e = events[i]!;
    console.log(`  Event ${i + 1} summary:`, e.eventSummary);
    console.log(`  interpretation_outcome:`, e.interpretation_outcome);
    console.log(`  interpretation_drift:`, e.interpretation_drift);
    console.log(`  causal_narrative (${e.causal_narrative.length}字):`, e.causal_narrative);
  }

  if (events[0]!.interpretation_outcome !== 'extension') {
    console.warn(
      'WARN: 萌芽阶段休耕轮作未产出 extension，请检查 Layer2 提示词或归一化逻辑',
    );
  }

  const eventIds = events.map((_, i) => `evt-smoke-${i + 1}`);
  const primaryEvent = events[0]!;
  const layer2EventsForL3 =
    events.length >= 2
      ? [events[0], events[1]]
      : [events[0], events[0]];

  console.log('\n=== World snapshot: generate-world-snapshot ===');
  const snapshotRes = await post<{
    ok: boolean;
    data: { id: string; text: string; round: number };
  }>('/api/cycle/generate-world-snapshot', {
    previousSnapshotText: null,
    activeOracleWindow: [seed],
    events,
    causalChain: [
      {
        id: 'cc-1',
        chainText: primaryEvent.causal_narrative,
        relatedOracleIds: primaryEvent.relatedOracleIds,
        relatedEventIds: [eventIds[0]!],
        createdAtRound: 1,
        interpretation_outcome: primaryEvent.interpretation_outcome,
      },
    ],
    roundNumber: 1,
    eventIds,
  });
  const worldSnapshot = snapshotRes.data;
  console.log('Snapshot:', worldSnapshot.text);

  console.log('\n=== Evaluate state ===');
  const evalRes = await post<{
    ok: boolean;
    data: {
      hiddenState: Record<string, number>;
      worldMaturity: { overall: number; stage: string };
    };
  }>('/api/cycle/evaluate-state', {
    worldSnapshotText: worldSnapshot.text,
    events,
    previousMaturity: createInitialWorldMaturity(0),
    roundNumber: 1,
  });
  console.log(
    'Maturity:',
    evalRes.data.worldMaturity.overall,
    '·',
    evalRes.data.worldMaturity.stage,
  );
  console.log('Hidden 自由:', evalRes.data.hiddenState['自由']);

  const perspectives = FIXED_PERSPECTIVES.slice(0, 2);

  console.log('\n=== Layer 3: generate-narrative (v8.0) ===');
  const l3 = await post<{ ok: boolean; data: Record<string, unknown> }>(
    '/api/cycle/generate-narrative',
    {
      currentOracleSeed: seed,
      events: layer2EventsForL3,
      worldSnapshotText: worldSnapshot.text,
      causalNarrative: primaryEvent.causal_narrative,
      roundNumber: 1,
      unlockedPerspectives: [...FIXED_PERSPECTIVES],
      flags: {
        villagerCount: 2,
        perspectives,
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
  const traits = l3.data.traitDescriptions as string[] | undefined;
  console.log('Traits (should be empty):', traits?.length ?? 0);
  if (traits && traits.length > 0) {
    throw new Error('Layer3 should not return traitDescriptions in v8.0');
  }

  console.log('\n=== Mythic echo villager endpoint ===');
  const echo = await post<{
    ok: boolean;
    data: { speech: { text: string; perspective: string; triggerReason: string } };
  }>('/api/cycle/mythic-echo-villager', {
    events: layer2EventsForL3,
    perspective: '商旅',
    worldSnapshotText: worldSnapshot.text,
    unlockedPerspectives: [...FIXED_PERSPECTIVES],
  });
  console.log('Echo:', echo.data.speech.text, '|', echo.data.speech.triggerReason);

  console.log('\n=== Layer 3: maturity stage change ===');
  const l3Extended = await post<{ ok: boolean; data: Record<string, unknown> }>(
    '/api/cycle/generate-narrative',
    {
      currentOracleSeed: seed,
      events: layer2EventsForL3,
      worldSnapshotText: worldSnapshot.text,
      roundNumber: 2,
      unlockedPerspectives: [...FIXED_PERSPECTIVES],
      flags: {
        villagerCount: 3,
        perspectives: FIXED_PERSPECTIVES.slice(0, 3),
        isMythicRelease: true,
        includeSceneGuide: true,
        maturityStageChanged: true,
        previousMaturityStage: '萌芽',
        newMaturityStage: '成长',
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
      worldSnapshotText: worldSnapshot.text,
      latestCausalNarrative: primaryEvent.causal_narrative,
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
